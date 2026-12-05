from fastapi import APIRouter
from sqlalchemy import select

from backend.models.models import Lawyer
from backend.routers.auth import Database
from backend.schemas.schemas import LawyerRead

router = APIRouter()


@router.get("", response_model=list[LawyerRead])
async def list_lawyers(db: Database):
    result = await db.scalars(select(Lawyer).order_by(Lawyer.name, Lawyer.id))
    return result.all()
