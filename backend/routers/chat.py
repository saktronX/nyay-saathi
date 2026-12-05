import json
import re
import unicodedata
from pathlib import Path
from typing import Annotated, Literal

from fastapi import APIRouter, Response
from pydantic import BaseModel, HttpUrl, StringConstraints

router = APIRouter()


class ChatQuestion(BaseModel):
    question: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1000)]
    language: Literal["en", "hi"] = "en"


class Source(BaseModel):
    title: str
    url: HttpUrl


class ChatAnswer(BaseModel):
    text: str
    sources: list[Source]
    matched: bool


def normalize(text: str) -> str:
    normalized = unicodedata.normalize("NFKC", text).casefold()
    return " ".join(normalized.split())


class Guidance(BaseModel):
    terms: list[str]
    en: str
    hi: str
    source: Source


guide_path = Path(__file__).resolve().parents[1] / "data" / "legal_guidance.json"
guides = [Guidance.model_validate(record) for record in json.loads(guide_path.read_text(encoding="utf-8"))]


def compile_terms(terms: list[str]) -> re.Pattern[str]:
    alternatives = "|".join(re.escape(normalize(term)) for term in terms)
    return re.compile(rf"(?<![a-z0-9])(?:{alternatives})(?![a-z0-9])")


index = [(guide, compile_terms(guide.terms)) for guide in guides]

FALLBACK = {
    "en": "I couldn't find enough information in my sources to answer this question. Try asking about one topic at a time. I cover consumer grievances, RTI filing, free legal aid, and online financial fraud reporting.",
    "hi": "मेरे स्रोतों में इस सवाल का जवाब देने के लिए पर्याप्त जानकारी नहीं मिली। एक बार में एक विषय पूछें। मैं उपभोक्ता शिकायत, आरटीआई आवेदन, मुफ्त कानूनी सहायता और ऑनलाइन वित्तीय धोखाधड़ी की रिपोर्टिंग पर जानकारी दे सकता हूँ।",
}


@router.post("", response_model=ChatAnswer)
async def answer_question(payload: ChatQuestion, response: Response) -> ChatAnswer:
    response.headers["Cache-Control"] = "no-store"
    question = normalize(payload.question)
    matches = [guide for guide, pattern in index if pattern.search(question)]
    if len(matches) != 1:
        return ChatAnswer(text=FALLBACK[payload.language], sources=[], matched=False)

    guide = matches[0]
    return ChatAnswer(
        text=guide.hi if payload.language == "hi" else guide.en,
        sources=[guide.source],
        matched=True,
    )
