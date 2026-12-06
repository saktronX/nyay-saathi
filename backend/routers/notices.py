"""Analysis endpoint for the notice drafting workflow."""

import logging
import re
from functools import cache
from threading import Lock
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Response
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, Field, StringConstraints

from backend.models.models import User
from backend.notice_generation import DraftingProvider, NoticeGenerationError, drafting_provider, generate_wording
from backend.routers.auth import current_user
from backend.schemas.schemas import NoticeWording

router = APIRouter()
logger = logging.getLogger(__name__)
classifier_lock = Lock()

Category = Literal["rental_deposit", "consumer_refund", "unpaid_salary"]
Language = Literal["en", "hi"]
NoticeType = Literal["consumer", "cheque", "employer", "landlord", "rti", "harassment"]

NOTICE_CATEGORIES = {
    "landlord": "rental_deposit",
    "consumer": "consumer_refund",
    "employer": "unpaid_salary",
}
CONTEXT_HINTS = {
    "landlord": ("Landlord deposit dispute", r"\b(?:deposit|security|securty|jamanat)\b|सिक्योरिटी|जमानत|जमा राशि|डिपॉजिट"),
    "consumer": ("Consumer refund", r"\b(?:seller|store|product|order|shop|dukaan)\b|दुकानदार|विक्रेता|सामान|ऑर्डर"),
    "employer": ("Unpaid salary", r"\b(?:salary|salry|wages?|vetan|mazdoori)\b|वेतन|मजदूरी"),
}
PRODUCT_DELIVERY_PROBLEM = re.compile(
    r"(?:(?:wrong|damaged|defective|faulty) (?:product|item|order) (?:received|recieved|delivered)|"
    r"(?:i )?(?:received|recieved|got) (?:the |a |an )?(?:wrong|damaged|defective|faulty) (?:product|item|order)|"
    r"(?:galat|kharab) (?:product|item|samaan) mila|(?:गलत|खराब) (?:उत्पाद|सामान|ऑर्डर) मिला)"
)
REFUND_PATTERN = re.compile(r"\b(?:refund|money back|paise wapas|paisa wapas|advance)\b|पैसे वापस|राशि वापस|अग्रिम")
FOLLOW_UPS = {
    "deposit": {
        "en": "What was the security deposit for: a rented home or room, a booking, or something else?",
        "hi": "सुरक्षा जमा किसके लिए दी थी: किराये का घर या कमरा, कोई बुकिंग, या कुछ और?",
    },
    "wages": {
        "en": "Who was expected to pay you, and which pay period or work remains unpaid?",
        "hi": "आपको भुगतान किससे मिलना था और किस अवधि या काम का भुगतान बाकी है?",
    },
    "refund": {
        "en": "What did you pay for, and who are you asking to return the money?",
        "hi": "आपने किस चीज़ के लिए भुगतान किया था और किससे पैसे वापस मांग रहे हैं?",
    },
    "conflict": {
        "en": "Your description and selected notice type suggest different issues. What happened, and who are you sending the notice to?",
        "hi": "आपका विवरण और चुना गया नोटिस प्रकार अलग-अलग मुद्दे बताते हैं। क्या हुआ और आप किसे नोटिस भेजना चाहते हैं?",
    },
    "general": {
        "en": "What happened, who is involved, and what do you want them to do?",
        "hi": "क्या हुआ, इसमें कौन शामिल है और आप उनसे क्या चाहते हैं?",
    },
}


class NoticeAnalysisRequest(BaseModel):
    description: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=4000)]
    clarification: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1000)] | None = None
    notice_type: NoticeType | None = None
    language: Language = "en"


class NoticeAnalysisResponse(BaseModel):
    category: Category | None
    needs_clarification: bool
    follow_up: str | None
    provider: DraftingProvider = Field(default_factory=drafting_provider)


@cache
def load_classifier():
    from backend.ml.dispute_classifier import DisputeClassifier, load_examples

    splits = load_examples()
    return DisputeClassifier.train(splits["train"], splits["validation"])


def follow_up(topic: str, language: Language) -> NoticeAnalysisResponse:
    return NoticeAnalysisResponse(category=None, needs_clarification=True, follow_up=FOLLOW_UPS[topic][language])


@router.post("/analyze", response_model=NoticeAnalysisResponse)
def analyze_notice(payload: NoticeAnalysisRequest, response: Response) -> NoticeAnalysisResponse:
    response.headers["Cache-Control"] = "no-store"
    try:
        with classifier_lock:
            classifier = load_classifier()
    except ImportError:
        logger.exception("Notice analysis dependencies could not be loaded.")
        raise HTTPException(status_code=503, detail="Notice analysis is unavailable.") from None

    description = payload.description
    if payload.clarification:
        description = f"{description}. {payload.clarification}"
    normalized = description.casefold()
    prediction = classifier.predict(description)
    selected_category = NOTICE_CATEGORIES.get(payload.notice_type)

    if prediction.category:
        if payload.notice_type and prediction.category != selected_category:
            return follow_up("conflict", payload.language)
        return NoticeAnalysisResponse(category=prediction.category, needs_clarification=False, follow_up=None)

    # Recognize short delivery reports without requiring seller or refund details.
    primary_issue = " ".join(payload.description.casefold().split()).rstrip(".!")
    if payload.notice_type == "consumer" and PRODUCT_DELIVERY_PROBLEM.fullmatch(primary_issue):
        return NoticeAnalysisResponse(category="consumer_refund", needs_clarification=False, follow_up=None)

    # Use the form selection as context only when the free-text input includes a relevant cue.
    hint = CONTEXT_HINTS.get(payload.notice_type)
    if hint and re.search(hint[1], normalized) and not payload.clarification:
        contextual_prediction = classifier.predict(f"{hint[0]}: {description}")
        if contextual_prediction.category == selected_category:
            return NoticeAnalysisResponse(category=contextual_prediction.category, needs_clarification=False, follow_up=None)

    if payload.clarification:
        return follow_up("general", payload.language)
    if re.search(CONTEXT_HINTS["landlord"][1], normalized):
        return follow_up("deposit", payload.language)
    if re.search(CONTEXT_HINTS["employer"][1], normalized):
        return follow_up("wages", payload.language)
    if REFUND_PATTERN.search(normalized):
        return follow_up("refund", payload.language)
    return follow_up("general", payload.language)


class NoticeGenerationRequest(BaseModel):
    model_config = {"extra": "forbid", "str_strip_whitespace": True}

    category: Category
    description: Annotated[str, StringConstraints(min_length=1, max_length=4000)]
    clarification: Annotated[str, StringConstraints(max_length=1000)] = ""
    demand: Annotated[str, StringConstraints(max_length=2000)] = ""
    amount: Annotated[str, StringConstraints(max_length=60)] = ""
    language: Language = "en"
    confirmed: Literal[True]
    provider: DraftingProvider = "ollama"


@router.post("/generate", response_model=NoticeWording)
async def generate_notice(
    payload: NoticeGenerationRequest,
    response: Response,
    user: Annotated[User, Depends(current_user)],
) -> NoticeWording:
    response.headers["Cache-Control"] = "no-store"
    if payload.provider != drafting_provider():
        raise HTTPException(status_code=409, detail="The drafting provider changed. Analyze the issue again before generating.")
    try:
        facts = payload.model_dump(exclude={"confirmed", "provider"})
        return await run_in_threadpool(generate_wording, facts, payload.provider)
    except NoticeGenerationError as error:
        raise HTTPException(status_code=503, detail=str(error)) from None
