import hashlib
import hmac
import os
import secrets
from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status
from fastapi.concurrency import run_in_threadpool
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from backend.database import get_db
from backend.models.models import User
from backend.schemas.schemas import AccessToken, UserCreate, UserLogin, UserRead

router = APIRouter()
bearer = HTTPBearer(auto_error=False)
Database = Annotated[AsyncSession, Depends(get_db)]
TOKEN_ISSUER = "nyay-saathi"
TOKEN_ALGORITHM = "HS256"


def hash_password(password: str, salt: str) -> str:
    digest = hashlib.scrypt(
        password.encode(),
        salt=bytes.fromhex(salt),
        n=2**15,
        r=8,
        p=3,
        maxmem=64 * 1024 * 1024,
    )
    return f"scrypt${salt}${digest.hex()}"


def verify_password(password: str, stored_hash: str | None) -> bool:
    # Run the same password derivation for unknown accounts.
    parts = stored_hash.split("$") if stored_hash else []
    if len(parts) != 3 or parts[0] != "scrypt":
        hash_password(password, "0" * 32)
        return False
    return hmac.compare_digest(hash_password(password, parts[1]), stored_hash)


def signing_key() -> str:
    key = os.getenv("SECRET_KEY", "")
    if len(key.encode()) < 32:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Authentication is unavailable.")
    return key


def unauthorized() -> HTTPException:
    return HTTPException(
        status.HTTP_401_UNAUTHORIZED,
        "Invalid credentials.",
        headers={"WWW-Authenticate": "Bearer"},
    )


@router.post("/register", response_model=UserRead, status_code=status.HTTP_201_CREATED)
async def register(payload: UserCreate, db: Database) -> User:
    email = payload.email.lower()
    existing_id = await db.scalar(select(User.id).where(func.lower(User.email) == email).limit(1))
    if existing_id is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "An account already uses that email.")

    password_hash = await run_in_threadpool(hash_password, payload.password, secrets.token_hex(16))
    statement = (
        insert(User)
        .values(name=payload.name, email=email, password_hash=password_hash, language_pref=payload.language_pref)
        .on_conflict_do_nothing(index_elements=[User.email])
        .returning(User)
    )
    user = await db.scalar(statement)
    if user is None:
        raise HTTPException(status.HTTP_409_CONFLICT, "An account already uses that email.")

    await db.commit()
    return user


@router.post("/login", response_model=AccessToken)
async def login(payload: UserLogin, db: Database, response: Response) -> AccessToken:
    user = await db.scalar(
        select(User).where(func.lower(User.email) == payload.email.lower()).order_by(User.id).limit(1)
    )
    if not await run_in_threadpool(verify_password, payload.password, user.password_hash if user else None):
        raise unauthorized()

    expires_at = datetime.now(timezone.utc) + timedelta(minutes=30)
    token = jwt.encode(
        {"sub": str(user.id), "exp": expires_at, "iss": TOKEN_ISSUER},
        signing_key(),
        algorithm=TOKEN_ALGORITHM,
    )
    response.headers["Cache-Control"] = "no-store"
    return AccessToken(access_token=token)


async def current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
    db: Database,
) -> User:
    if credentials is None:
        raise unauthorized()

    try:
        claims = jwt.decode(
            credentials.credentials,
            signing_key(),
            algorithms=[TOKEN_ALGORITHM],
            issuer=TOKEN_ISSUER,
            options={"require_exp": True, "require_iss": True, "require_sub": True},
        )
        user_id = int(claims["sub"])
    except (JWTError, ValueError):
        raise unauthorized() from None

    if not 1 <= user_id <= 2**31 - 1:
        raise unauthorized()
    user = await db.get(User, user_id)
    if user is None:
        raise unauthorized()
    return user


@router.get("/me", response_model=UserRead)
async def get_me(user: Annotated[User, Depends(current_user)]) -> User:
    return user
