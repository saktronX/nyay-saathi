from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import select

from backend.models.models import Case, Document, User
from backend.routers.auth import Database, current_user
from backend.schemas.schemas import CaseRead, DashboardCaseRead, NoticeDraft

router = APIRouter()
SignedInUser = Annotated[User, Depends(current_user)]
NOTICE_DRAFT_TYPE = "notice_draft"
NOTICE_LABELS = {
    "consumer": "Consumer Complaint",
    "cheque": "Cheque Bounce",
    "employer": "Against Employer",
    "landlord": "Landlord Deposit Dispute",
    "rti": "RTI Application",
    "harassment": "Harassment Notice",
}


@router.get("", response_model=list[DashboardCaseRead])
async def list_cases(db: Database, user: SignedInUser, response: Response):
    response.headers["Cache-Control"] = "no-store"
    has_notice_draft = (
        select(Document.id)
        .where(Document.case_id == Case.id, Document.doc_type == NOTICE_DRAFT_TYPE)
        .exists()
    )
    result = await db.execute(
        select(Case, has_notice_draft)
        .where(Case.user_id == user.id)
        .order_by(Case.created_at.desc(), Case.id.desc())
    )
    return [
        DashboardCaseRead(**CaseRead.model_validate(case).model_dump(), has_notice_draft=has_draft)
        for case, has_draft in result.all()
    ]


@router.post("/notice-drafts", status_code=201)
async def create_notice_draft(draft: NoticeDraft, db: Database, user: SignedInUser) -> dict[str, int]:
    case = Case(
        user_id=user.id,
        problem_text=draft.grievanceDetails.strip() or "Legal notice draft",
        legal_category=NOTICE_LABELS[draft.noticeType],
        status="Draft",
        documents=[Document(doc_type=NOTICE_DRAFT_TYPE, content=draft.model_dump_json())],
    )
    db.add(case)
    await db.commit()
    return {"case_id": case.id}


async def find_notice_draft(case_id: int, user_id: int, db: Database) -> tuple[Case, Document]:
    result = await db.execute(
        select(Case, Document)
        .join(Document)
        .where(Case.id == case_id, Case.user_id == user_id, Document.doc_type == NOTICE_DRAFT_TYPE)
    )
    row = result.one_or_none()
    if row is None:
        raise HTTPException(status_code=404, detail="Notice draft not found.")
    return row[0], row[1]


@router.get("/{case_id}/notice-draft", response_model=NoticeDraft)
async def read_notice_draft(case_id: int, db: Database, user: SignedInUser, response: Response):
    _, document = await find_notice_draft(case_id, user.id, db)
    response.headers["Cache-Control"] = "no-store"
    return NoticeDraft.model_validate_json(document.content)


@router.put("/{case_id}/notice-draft")
async def update_notice_draft(
    case_id: int, draft: NoticeDraft, db: Database, user: SignedInUser
) -> dict[str, int]:
    case, document = await find_notice_draft(case_id, user.id, db)
    case.problem_text = draft.grievanceDetails.strip() or "Legal notice draft"
    case.legal_category = NOTICE_LABELS[draft.noticeType]
    document.content = draft.model_dump_json()
    await db.commit()
    return {"case_id": case.id}
