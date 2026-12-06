import datetime
from typing import Annotated, Literal, Optional

from pydantic import BaseModel, EmailStr, Field, StringConstraints


# ══════════════════════════════════════════════════════════════════════════════
# User schemas
# ══════════════════════════════════════════════════════════════════════════════

class UserBase(BaseModel):
    name: str
    email: EmailStr
    language_pref: str = "en"


class UserCreate(UserBase):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=255)]
    email: EmailStr = Field(max_length=255)
    language_pref: Literal["en", "hi"] = "en"
    password: str = Field(min_length=8, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr = Field(max_length=255)
    password: str = Field(min_length=1, max_length=128)


class AccessToken(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"


class UserRead(UserBase):
    id: int
    created_at: datetime.datetime

    model_config = {"from_attributes": True}


# ══════════════════════════════════════════════════════════════════════════════
# Case schemas
# ══════════════════════════════════════════════════════════════════════════════

class CaseBase(BaseModel):
    problem_text: str
    legal_category: Optional[str] = None
    status: str = "Pending"


class CaseCreate(CaseBase):
    user_id: int


class CaseRead(CaseBase):
    id: int
    user_id: int
    created_at: datetime.datetime

    model_config = {"from_attributes": True}


# ══════════════════════════════════════════════════════════════════════════════
# Document schemas
# ══════════════════════════════════════════════════════════════════════════════

class DocumentBase(BaseModel):
    doc_type: str
    content: Optional[str] = None
    pdf_url: Optional[str] = None


class DocumentCreate(DocumentBase):
    case_id: int


class DocumentRead(DocumentBase):
    id: int
    case_id: int
    created_at: datetime.datetime

    model_config = {"from_attributes": True}


# ══════════════════════════════════════════════════════════════════════════════
# Lawyer schemas
# ══════════════════════════════════════════════════════════════════════════════

class LawyerBase(BaseModel):
    name: str
    city: str
    specialization: Optional[str] = None
    contact: Optional[str] = None
    verified: bool = False
    languages: list[str] = Field(default_factory=list)
    free_consultation: bool = False


class LawyerCreate(LawyerBase):
    pass


class LawyerRead(LawyerBase):
    id: int

    model_config = {"from_attributes": True}


class DashboardCaseRead(CaseRead):
    has_notice_draft: bool


class NoticeWording(BaseModel):
    model_config = {"extra": "forbid", "str_strip_whitespace": True}

    subject: str = Field(min_length=1, max_length=250)
    background: str = Field(max_length=5002)
    request: str = Field(min_length=1, max_length=3000)


class NoticeDraft(BaseModel):
    model_config = {"extra": "forbid"}

    step: int = Field(ge=1, le=5)
    noticeType: Literal["consumer", "cheque", "employer", "landlord", "rti", "harassment"]
    senderName: str = Field(max_length=255)
    senderPhone: str = Field(max_length=60)
    senderEmail: str = Field(max_length=255)
    senderAddress: str = Field(max_length=2000)
    senderCity: str = Field(max_length=255)
    senderState: str = Field(max_length=255)
    respondentName: str = Field(max_length=255)
    respondentAddress: str = Field(max_length=2000)
    respondentDesignation: str = Field(max_length=255)
    grievanceDetails: str = Field(max_length=20000)
    demand: str = Field(max_length=2000)
    amount: str = Field(max_length=60)
    clarification: str = Field(default="", max_length=1000)
    wording: NoticeWording | None = None
