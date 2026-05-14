from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import uuid
import json as _json
import logging
import secrets
from datetime import datetime, timezone, timedelta
from typing import Optional, List

import bcrypt
import httpx
import jwt
import stripe
from bson import ObjectId
from cryptography.fernet import Fernet, InvalidToken
from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, EmailStr, Field

# ---------------------------------------------------------------------------
# Config
# ---------------------------------------------------------------------------
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_MINUTES = 15
REFRESH_TOKEN_DAYS = 7
LOCKOUT_THRESHOLD = 5
LOCKOUT_MINUTES = 15

mongo_url = os.environ["MONGO_URL"]
db_name = os.environ["DB_NAME"]
client = AsyncIOMotorClient(mongo_url)
db = client[db_name]

app = FastAPI(title="Master Chief API", version="0.1.0")
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger("master_chief")


# ---------------------------------------------------------------------------
# Auth helpers
# ---------------------------------------------------------------------------
def get_jwt_secret() -> str:
    return os.environ["JWT_SECRET"]


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_MINUTES),
        "type": "access",
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)


def create_refresh_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(days=REFRESH_TOKEN_DAYS),
        "type": "refresh",
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)


def set_auth_cookies(response: Response, access_token: str, refresh_token: str) -> None:
    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=True,
        samesite="lax",
        max_age=ACCESS_TOKEN_MINUTES * 60,
        path="/",
    )
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        secure=True,
        samesite="lax",
        max_age=REFRESH_TOKEN_DAYS * 24 * 60 * 60,
        path="/",
    )


def clear_auth_cookies(response: Response) -> None:
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")


def serialize_user(doc: dict) -> dict:
    return {
        "id": str(doc.get("_id")),
        "email": doc.get("email"),
        "name": doc.get("name"),
        "role": doc.get("role", "user"),
        "clearance": doc.get("clearance", 0),
        "subscription_tier": doc.get("subscription_tier", "free"),
        "tier_rank": TIER_RANK.get(doc.get("subscription_tier", "free"), 0),
        "created_at": doc.get("created_at").isoformat() if isinstance(doc.get("created_at"), datetime) else doc.get("created_at"),
    }


# ---------------------------------------------------------------------------
# Tier / RBAC
# ---------------------------------------------------------------------------
TIER_RANK = {"free": 0, "solo": 1, "tactical": 2, "command": 3, "strategic": 4}
TIER_CLEARANCE = {"free": 0, "solo": 0, "tactical": 5, "command": 5, "strategic": 10}


def require_tier(tier_name: str):
    """FastAPI dependency factory. Aborts with 403 if user's tier < required."""
    needed = TIER_RANK.get(tier_name, 0)

    async def _dep(user: dict = Depends(get_current_user)) -> dict:
        have = TIER_RANK.get(user.get("subscription_tier", "free"), 0)
        if have < needed:
            raise HTTPException(
                status_code=403,
                detail=f"Upgrade to {tier_name.title()} or higher to access this panel.",
            )
        return user

    return _dep


async def propagate_subscription(user_id: Optional[str], tier: str) -> None:
    """Update user.subscription_tier + clearance after a paid checkout."""
    if not user_id or user_id == "anonymous":
        return
    try:
        oid = ObjectId(user_id)
    except Exception:
        return
    new_clearance = TIER_CLEARANCE.get(tier, 0)
    await db.users.update_one(
        {"_id": oid},
        {"$set": {
            "subscription_tier": tier,
            "clearance": new_clearance,
            "tier_updated_at": datetime.now(timezone.utc).isoformat(),
        }},
    )


# ---------------------------------------------------------------------------
# Vault encryption (BYO API keys)
# ---------------------------------------------------------------------------
def _vault_cipher() -> Fernet:
    key = os.environ.get("VAULT_ENCRYPTION_KEY", "")
    if not key:
        raise HTTPException(status_code=500, detail="Vault encryption key not configured.")
    return Fernet(key.encode("utf-8"))


def vault_encrypt(plain: str) -> str:
    return _vault_cipher().encrypt(plain.encode("utf-8")).decode("utf-8")


def vault_decrypt(ciphertext: str) -> str:
    try:
        return _vault_cipher().decrypt(ciphertext.encode("utf-8")).decode("utf-8")
    except InvalidToken:
        raise HTTPException(status_code=500, detail="Vault entry corrupted.")


def mask_secret(plain: str) -> str:
    s = (plain or "").strip()
    if len(s) <= 6:
        return "•" * len(s)
    return s[:3] + "•" * 10 + s[-4:]


async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


# ---------------------------------------------------------------------------
# Brute force
# ---------------------------------------------------------------------------
async def check_lockout(identifier: str) -> None:
    cutoff = datetime.now(timezone.utc) - timedelta(minutes=LOCKOUT_MINUTES)
    record = await db.login_attempts.find_one({"identifier": identifier})
    if not record:
        return
    last = record.get("last_attempt")
    if isinstance(last, str):
        try:
            last = datetime.fromisoformat(last)
        except Exception:
            last = None
    if record.get("failures", 0) >= LOCKOUT_THRESHOLD and last and last > cutoff:
        raise HTTPException(status_code=429, detail=f"Too many failed attempts. Try again in {LOCKOUT_MINUTES} minutes.")


async def record_failure(identifier: str) -> None:
    await db.login_attempts.update_one(
        {"identifier": identifier},
        {"$inc": {"failures": 1}, "$set": {"last_attempt": datetime.now(timezone.utc).isoformat()}},
        upsert=True,
    )


async def clear_failures(identifier: str) -> None:
    await db.login_attempts.delete_one({"identifier": identifier})


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------
class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    name: str = Field(min_length=1, max_length=80)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class ForgotPasswordIn(BaseModel):
    email: EmailStr


class ResetPasswordIn(BaseModel):
    token: str
    password: str = Field(min_length=8, max_length=128)


# ---------------------------------------------------------------------------
# Auth endpoints
# ---------------------------------------------------------------------------
@api.post("/auth/register")
async def register(payload: RegisterIn, request: Request, response: Response):
    email = payload.email.lower().strip()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=409, detail="An account with that email already exists.")
    user_doc = {
        "email": email,
        "name": payload.name.strip(),
        "password_hash": hash_password(payload.password),
        "role": "user",
        "clearance": 0,
        "created_at": datetime.now(timezone.utc),
    }
    result = await db.users.insert_one(user_doc)
    user_doc["_id"] = result.inserted_id
    access = create_access_token(str(result.inserted_id), email)
    refresh = create_refresh_token(str(result.inserted_id))
    set_auth_cookies(response, access, refresh)
    return {"user": serialize_user(user_doc), "access_token": access}


@api.post("/auth/login")
async def login(payload: LoginIn, request: Request, response: Response):
    email = payload.email.lower().strip()
    ip = request.client.host if request.client else "unknown"
    identifier = f"{ip}:{email}"
    await check_lockout(identifier)

    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user.get("password_hash", "")):
        await record_failure(identifier)
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    await clear_failures(identifier)
    access = create_access_token(str(user["_id"]), email)
    refresh = create_refresh_token(str(user["_id"]))
    set_auth_cookies(response, access, refresh)
    return {"user": serialize_user(user), "access_token": access}


@api.post("/auth/logout")
async def logout(response: Response):
    clear_auth_cookies(response)
    return {"ok": True}


@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return {"user": serialize_user(user)}


@api.post("/auth/refresh")
async def refresh_token(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="No refresh token")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        access = create_access_token(str(user["_id"]), user["email"])
        response.set_cookie(
            "access_token", access, httponly=True, secure=True, samesite="lax",
            max_age=ACCESS_TOKEN_MINUTES * 60, path="/",
        )
        return {"access_token": access}
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Refresh token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid refresh token")


@api.post("/auth/forgot-password")
async def forgot_password(payload: ForgotPasswordIn):
    email = payload.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if user:
        token = secrets.token_urlsafe(32)
        await db.password_reset_tokens.insert_one({
            "token": token,
            "user_id": str(user["_id"]),
            "used": False,
            "expires_at": datetime.now(timezone.utc) + timedelta(hours=1),
            "created_at": datetime.now(timezone.utc),
        })
        # Send email if Resend is configured; otherwise log the token for dev.
        sent = await send_password_reset_email(email, user.get("name") or "Operator", token)
        if not sent:
            logger.info(f"[PASSWORD RESET · DEV] Token for {email}: {token}")
    return {"ok": True, "message": "If an account exists, a reset link has been sent."}


@api.post("/auth/reset-password")
async def reset_password(payload: ResetPasswordIn):
    record = await db.password_reset_tokens.find_one({"token": payload.token, "used": False})
    if not record:
        raise HTTPException(status_code=400, detail="Invalid or expired reset token.")
    expires = record.get("expires_at")
    if isinstance(expires, datetime) and expires.tzinfo is None:
        expires = expires.replace(tzinfo=timezone.utc)
    if not expires or expires < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Reset token expired.")
    await db.users.update_one(
        {"_id": ObjectId(record["user_id"])},
        {"$set": {"password_hash": hash_password(payload.password)}},
    )
    await db.password_reset_tokens.update_one({"_id": record["_id"]}, {"$set": {"used": True}})
    return {"ok": True}


# ---------------------------------------------------------------------------
# Dashboard mock data (shell)
# ---------------------------------------------------------------------------
LLM_PROVIDERS = [
    {"id": "ollama", "name": "Ollama Cloud", "kind": "remote", "status": "ready", "elo": 1850, "models": 14, "cost_per_1k": 0.0, "latency_ms": 220},
    {"id": "lm-studio", "name": "LM Studio (local)", "kind": "local", "status": "ready", "elo": 1755, "models": 8, "cost_per_1k": 0.0, "latency_ms": 67},
    {"id": "openrouter", "name": "OpenRouter", "kind": "remote", "status": "ready", "elo": 1910, "models": 213, "cost_per_1k": 0.62, "latency_ms": 380},
    {"id": "anthropic", "name": "Anthropic", "kind": "remote", "status": "ready", "elo": 1965, "models": 5, "cost_per_1k": 3.0, "latency_ms": 510},
    {"id": "openai", "name": "OpenAI", "kind": "remote", "status": "ready", "elo": 1980, "models": 11, "cost_per_1k": 2.5, "latency_ms": 480},
    {"id": "gemini", "name": "Google Gemini", "kind": "remote", "status": "ready", "elo": 1920, "models": 7, "cost_per_1k": 1.25, "latency_ms": 460},
    {"id": "groq", "name": "Groq", "kind": "remote", "status": "ready", "elo": 1730, "models": 6, "cost_per_1k": 0.27, "latency_ms": 90},
    {"id": "mistral", "name": "Mistral", "kind": "remote", "status": "ready", "elo": 1810, "models": 9, "cost_per_1k": 0.85, "latency_ms": 320},
    {"id": "cohere", "name": "Cohere", "kind": "remote", "status": "offline", "elo": 1690, "models": 4, "cost_per_1k": 1.0, "latency_ms": 0},
    {"id": "together", "name": "Together.ai", "kind": "remote", "status": "ready", "elo": 1780, "models": 27, "cost_per_1k": 0.45, "latency_ms": 240},
    {"id": "custom", "name": "Custom OpenAI-compatible", "kind": "local", "status": "ready", "elo": 1620, "models": 2, "cost_per_1k": 0.0, "latency_ms": 110},
]

AGENTS = [
    {"id": "recon-01", "name": "Recon Agent α", "task": "Subdomain enumeration", "status": "running", "reputation": 0.94, "clearance": 5, "uptime_h": 184},
    {"id": "exploit-02", "name": "Exploit Agent β", "task": "CVE-2024-1709 attempt", "status": "awaiting_approval", "reputation": 0.88, "clearance": 10, "uptime_h": 96},
    {"id": "report-03", "name": "Report Agent γ", "task": "Compiling client deliverable", "status": "idle", "reputation": 0.97, "clearance": 0, "uptime_h": 412},
    {"id": "scanner-04", "name": "Scanner Agent δ", "task": "Nuclei template sweep", "status": "running", "reputation": 0.91, "clearance": 5, "uptime_h": 22},
    {"id": "osint-05", "name": "OSINT Agent ε", "task": "Breach corpus search", "status": "running", "reputation": 0.79, "clearance": 5, "uptime_h": 58},
    {"id": "forensic-06", "name": "Forensic Agent ζ", "task": "Android image triage", "status": "stopped", "reputation": 0.83, "clearance": 10, "uptime_h": 0},
]

INCIDENTS = [
    {"id": "INC-2026-041", "title": "Suspicious admin login from 41.x.x.x", "severity": "high", "status": "open", "owner": "j.cole", "opened": "2026-04-18T07:12:00Z"},
    {"id": "INC-2026-040", "title": "Possible data exfil via DNS tunneling", "severity": "critical", "status": "investigating", "owner": "k.nakamura", "opened": "2026-04-18T03:48:00Z"},
    {"id": "INC-2026-039", "title": "Anomalous LLM spend on OpenRouter", "severity": "medium", "status": "monitoring", "owner": "a.patel", "opened": "2026-04-17T22:30:00Z"},
    {"id": "INC-2026-038", "title": "Failed rotation on encrypted vault key", "severity": "low", "status": "resolved", "owner": "system", "opened": "2026-04-17T19:55:00Z"},
]

VAULT_ITEMS = [
    {"id": "vk-01", "name": "OpenAI Production", "kind": "api_key", "prefix": "sk-proj-***********xQ2", "rotated": "2026-04-10", "spend_cap_aud": 200},
    {"id": "vk-02", "name": "Anthropic Research", "kind": "api_key", "prefix": "sk-ant-***********bX9", "rotated": "2026-03-28", "spend_cap_aud": 100},
    {"id": "vk-03", "name": "OpenRouter Pool", "kind": "api_key", "prefix": "sk-or-***********tF1", "rotated": "2026-04-14", "spend_cap_aud": 500},
    {"id": "vk-04", "name": "Acme Corp — engagement creds", "kind": "credential", "prefix": "DPAPI-sealed", "rotated": "2026-04-02", "spend_cap_aud": None},
    {"id": "vk-05", "name": "GitHub PAT (CI)", "kind": "token", "prefix": "ghp_***********M7v", "rotated": "2026-04-01", "spend_cap_aud": None},
]

WORKSPACES = [
    {"id": "ws-acme", "name": "Acme Corp", "client": "Acme Corp.", "tier": "Strategic", "agents": 12, "isolated": True, "created": "2026-01-04"},
    {"id": "ws-orion", "name": "Orion Holdings", "client": "Orion Holdings Pty Ltd", "tier": "Command", "agents": 6, "isolated": True, "created": "2026-02-19"},
    {"id": "ws-internal", "name": "Internal R&D", "client": "Sovereign Hive", "tier": "—", "agents": 4, "isolated": True, "created": "2025-11-22"},
]

KNOWLEDGE_NODES = [
    {"id": "kn-01", "label": "acme-prod.internal", "type": "host", "edges": 18},
    {"id": "kn-02", "label": "CVE-2024-1709", "type": "vulnerability", "edges": 7},
    {"id": "kn-03", "label": "admin@acme.com", "type": "identity", "edges": 11},
    {"id": "kn-04", "label": "exfil-c2.badnet.io", "type": "ioc", "edges": 4},
    {"id": "kn-05", "label": "Q1 Pentest Report", "type": "document", "edges": 9},
]

PENTEST_PIPELINE = [
    {"id": "pt-01", "phase": "Recon", "status": "complete", "started": "08:02", "tools": ["amass", "subfinder"]},
    {"id": "pt-02", "phase": "Enumeration", "status": "complete", "started": "08:21", "tools": ["nmap", "httpx"]},
    {"id": "pt-03", "phase": "Vulnerability Scan", "status": "running", "started": "08:44", "tools": ["nuclei", "nikto"]},
    {"id": "pt-04", "phase": "Exploitation", "status": "awaiting_approval", "started": "—", "tools": ["metasploit", "sqlmap"]},
    {"id": "pt-05", "phase": "Reporting", "status": "pending", "started": "—", "tools": ["docx-export"]},
]


def _audit_seed() -> List[dict]:
    base = datetime.now(timezone.utc) - timedelta(minutes=30)
    rows = [
        ("admin", 10, "/api/llm/route", 200, 142),
        ("j.cole", 5, "/api/agents/exploit-02/approve", 200, 88),
        ("k.nakamura", 5, "/api/incidents/INC-2026-040", 200, 35),
        ("a.patel", 5, "/api/vault/vk-03/rotate", 200, 210),
        ("anonymous", 0, "/api/auth/login", 401, 18),
        ("admin", 10, "/api/workspaces/ws-acme/snapshot", 200, 502),
        ("scanner-04", 5, "/api/pentest/pt-03/findings", 201, 67),
    ]
    out = []
    for i, (u, c, path, st, ms) in enumerate(rows):
        out.append({
            "ts": (base + timedelta(seconds=i * 47)).isoformat(),
            "user": u,
            "clearance": c,
            "ip": "10.0.0." + str(20 + i),
            "key_prefix": "ak_" + secrets.token_hex(3),
            "path": path,
            "status": st,
            "duration_ms": ms,
        })
    return out


@api.get("/dashboard/overview")
async def dashboard_overview(_: dict = Depends(get_current_user)):
    return {
        "stats": {
            "api_routes": 952,
            "providers": len(LLM_PROVIDERS),
            "active_agents": sum(1 for a in AGENTS if a["status"] == "running"),
            "open_incidents": sum(1 for i in INCIDENTS if i["status"] != "resolved"),
            "data_leaks": 0,
        },
        "recent_incidents": INCIDENTS[:3],
        "active_pipeline": PENTEST_PIPELINE,
    }


def _compute_provider_status(provider_id: str, stats_row: dict, has_key: bool, cat: dict) -> str:
    """Determine provider health status based on 7-day usage and error rate."""
    requests = int(stats_row.get("requests", 0))
    errors = int(stats_row.get("errors", 0))
    err_rate = (errors / requests) if requests else 0.0
    if requests > 0 and err_rate < 0.5:
        return "online"
    if requests > 0 and err_rate >= 0.5:
        return "degraded"
    if has_key:
        return "ready"
    return cat.get("status", "ready")


def _build_provider_row(cat: dict, stats_row: dict, has_key: bool) -> dict:
    """Merge catalogue entry with live operator stats into one row."""
    requests = int(stats_row.get("requests", 0))
    errors = int(stats_row.get("errors", 0))
    err_rate = (errors / requests) if requests else 0.0
    tokens = int(stats_row.get("tokens", 0))
    cost_aud = float(stats_row.get("cost_aud", 0.0))
    latency = int(stats_row.get("avg_latency_ms") or 0) or int(cat.get("latency_ms", 0))
    cost_per_1k = cat.get("cost_per_1k", 0.0)
    if tokens > 0:
        cost_per_1k = round((cost_aud / tokens) * 1000.0, 4)
    return {
        **cat,
        "status": _compute_provider_status(cat["id"], stats_row, has_key, cat),
        "has_key": has_key,
        "requests_7d": requests,
        "tokens_7d": tokens,
        "cost_aud_7d": round(cost_aud, 4),
        "error_rate_7d": round(err_rate, 3),
        "latency_ms": latency,
        "cost_per_1k": cost_per_1k,
        "last_used": stats_row.get("last_ts") or None,
    }


@api.get("/dashboard/llm-providers")
async def llm_providers(user: dict = Depends(get_current_user)):
    """Catalogue overlaid with the operator's REAL 7-day llm_usage stats."""
    user_id = str(user["_id"])
    cutoff = (datetime.now(timezone.utc) - timedelta(days=7)).isoformat()

    stats: dict = {}
    pipeline = [
        {"$match": {"user_id": user_id, "ts": {"$gte": cutoff}}},
        {"$group": {
            "_id": "$provider",
            "requests": {"$sum": 1},
            "tokens": {"$sum": "$tokens_total"},
            "cost_aud": {"$sum": "$cost_aud"},
            "avg_latency_ms": {"$avg": "$duration_ms"},
            "errors": {"$sum": {"$cond": [{"$ne": ["$status", "ok"]}, 1, 0]}},
            "last_ts": {"$max": "$ts"},
        }},
    ]
    async for row in db.llm_usage.aggregate(pipeline):
        stats[row["_id"]] = row

    keys: dict = {}
    async for k in db.vault_keys.find({"user_id": user_id}, {"provider": 1}):
        keys[k["provider"]] = keys.get(k["provider"], 0) + 1

    out = []
    for cat in LLM_PROVIDERS:
        pid = cat["id"]
        out.append(_build_provider_row(cat, stats.get(pid, {}), keys.get(pid, 0) > 0))
    return {"providers": out}


async def _sum_usage_since(user_id: str, ts: str) -> dict:
    """Aggregate LLM usage totals for a user since a given ISO timestamp."""
    agg = db.llm_usage.aggregate([
        {"$match": {"user_id": user_id, "ts": {"$gte": ts}}},
        {"$group": {"_id": None, "requests": {"$sum": 1}, "tokens": {"$sum": "$tokens_total"}, "cost_aud": {"$sum": "$cost_aud"}}},
    ])
    async for row in agg:
        return {"requests": int(row.get("requests", 0)), "tokens": int(row.get("tokens", 0)), "cost_aud": round(float(row.get("cost_aud", 0)), 4)}
    return {"requests": 0, "tokens": 0, "cost_aud": 0.0}


async def _per_provider_spend(user_id: str, since: str) -> list:
    """Get spend breakdown per provider for the given timeframe."""
    results = []
    async for row in db.llm_usage.aggregate([
        {"$match": {"user_id": user_id, "ts": {"$gte": since}}},
        {"$group": {"_id": "$provider", "requests": {"$sum": 1}, "tokens": {"$sum": "$tokens_total"}, "cost_aud": {"$sum": "$cost_aud"}}},
        {"$sort": {"cost_aud": -1}},
    ]):
        results.append({
            "provider": row["_id"],
            "requests": int(row.get("requests", 0)),
            "tokens": int(row.get("tokens", 0)),
            "cost_aud": round(float(row.get("cost_aud", 0)), 4),
        })
    return results


async def _daily_spend(user_id: str, since: str) -> list:
    """Get daily cost breakdown for the given timeframe."""
    results = []
    async for row in db.llm_usage.aggregate([
        {"$match": {"user_id": user_id, "ts": {"$gte": since}}},
        {"$group": {"_id": {"$substr": ["$ts", 0, 10]}, "requests": {"$sum": 1}, "cost_aud": {"$sum": "$cost_aud"}}},
        {"$sort": {"_id": 1}},
    ]):
        results.append({
            "date": row["_id"],
            "requests": int(row.get("requests", 0)),
            "cost_aud": round(float(row.get("cost_aud", 0)), 4),
        })
    return results


async def _top_models_spend(user_id: str, since: str, limit: int = 5) -> list:
    """Get top models by request count for the given timeframe."""
    results = []
    async for row in db.llm_usage.aggregate([
        {"$match": {"user_id": user_id, "ts": {"$gte": since}}},
        {"$group": {"_id": {"provider": "$provider", "model": "$model"}, "requests": {"$sum": 1}, "tokens": {"$sum": "$tokens_total"}, "cost_aud": {"$sum": "$cost_aud"}}},
        {"$sort": {"requests": -1}},
        {"$limit": limit},
    ]):
        results.append({
            "provider": row["_id"]["provider"],
            "model": row["_id"]["model"],
            "requests": int(row.get("requests", 0)),
            "tokens": int(row.get("tokens", 0)),
            "cost_aud": round(float(row.get("cost_aud", 0)), 4),
        })
    return results


@api.get("/dashboard/spend")
async def dashboard_spend(user: dict = Depends(get_current_user)):
    user_id = str(user["_id"])
    now = datetime.now(timezone.utc)
    today_iso = now.replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    d7 = (now - timedelta(days=7)).isoformat()
    d30 = (now - timedelta(days=30)).isoformat()

    return {
        "totals": {
            "today": await _sum_usage_since(user_id, today_iso),
            "d7": await _sum_usage_since(user_id, d7),
            "d30": await _sum_usage_since(user_id, d30),
        },
        "per_provider": await _per_provider_spend(user_id, d30),
        "daily_7d": await _daily_spend(user_id, d7),
        "top_models": await _top_models_spend(user_id, d30),
    }


@api.get("/dashboard/agents")
async def agents(_: dict = Depends(get_current_user)):
    return {"agents": AGENTS}


@api.get("/dashboard/incidents")
async def incidents(_: dict = Depends(require_tier("tactical"))):
    return {"incidents": INCIDENTS}


@api.get("/dashboard/vault")
async def vault(user: dict = Depends(get_current_user)):
    """Return user's BYO encrypted keys + system-managed mock items."""
    cursor = db.vault_keys.find({"user_id": str(user["_id"])}, {"ciphertext": 0})
    user_items = []
    async for doc in cursor:
        user_items.append({
            "id": str(doc.get("_id")),
            "name": doc.get("label"),
            "kind": "api_key",
            "provider": doc.get("provider"),
            "prefix": doc.get("masked"),
            "rotated": (doc.get("rotated_at") or doc.get("created_at") or "")[:10],
            "spend_cap_aud": doc.get("spend_cap_aud"),
            "user_owned": True,
        })
    return {"items": user_items + VAULT_ITEMS}


class VaultKeyIn(BaseModel):
    provider: str = Field(min_length=1, max_length=40)
    label: Optional[str] = Field(default=None, max_length=80)
    api_key: str = Field(min_length=8, max_length=4096)
    spend_cap_aud: Optional[float] = None


@api.post("/vault/keys")
async def vault_add_key(payload: VaultKeyIn, user: dict = Depends(get_current_user)):
    provider = payload.provider.lower().strip()
    label = (payload.label or f"{provider.title()} Key").strip()
    now = datetime.now(timezone.utc).isoformat()
    doc = {
        "user_id": str(user["_id"]),
        "provider": provider,
        "label": label,
        "ciphertext": vault_encrypt(payload.api_key),
        "masked": mask_secret(payload.api_key),
        "spend_cap_aud": payload.spend_cap_aud,
        "created_at": now,
        "rotated_at": now,
    }
    result = await db.vault_keys.insert_one(doc)
    return {
        "id": str(result.inserted_id),
        "provider": provider,
        "label": label,
        "masked": doc["masked"],
        "spend_cap_aud": payload.spend_cap_aud,
        "rotated": now[:10],
    }


@api.get("/vault/keys")
async def vault_list_keys(user: dict = Depends(get_current_user)):
    cursor = db.vault_keys.find({"user_id": str(user["_id"])}, {"ciphertext": 0})
    out = []
    async for doc in cursor:
        out.append({
            "id": str(doc.get("_id")),
            "provider": doc.get("provider"),
            "label": doc.get("label"),
            "masked": doc.get("masked"),
            "spend_cap_aud": doc.get("spend_cap_aud"),
            "rotated": (doc.get("rotated_at") or "")[:10],
        })
    return {"keys": out}


@api.delete("/vault/keys/{key_id}")
async def vault_delete_key(key_id: str, user: dict = Depends(get_current_user)):
    try:
        oid = ObjectId(key_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid key id.")
    result = await db.vault_keys.delete_one({"_id": oid, "user_id": str(user["_id"])})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Key not found.")
    return {"ok": True}


# ---------------------------------------------------------------------------
# Plugins panel (Command tier and above)
# ---------------------------------------------------------------------------
PLUGINS = [
    {"id": "pl-recon-pro", "name": "Recon Pro", "category": "Recon", "version": "1.4.2", "status": "enabled", "downloads": 8421},
    {"id": "pl-zero-day-fuzz", "name": "Zero-Day Fuzz", "category": "Exploit", "version": "0.9.1", "status": "enabled", "downloads": 2010},
    {"id": "pl-android-imager", "name": "Android Imager", "category": "Forensics", "version": "2.0.0", "status": "disabled", "downloads": 3119},
    {"id": "pl-c2-detect", "name": "C2 Beacon Detector", "category": "Detection", "version": "1.1.0", "status": "enabled", "downloads": 5532},
    {"id": "pl-llm-redteam", "name": "LLM Red-Team Suite", "category": "Adversarial", "version": "0.4.6", "status": "disabled", "downloads": 1289},
    {"id": "pl-ebpf-tripwire", "name": "eBPF Tripwire", "category": "Kernel", "version": "1.8.3", "status": "enabled", "downloads": 4477},
    {"id": "pl-grpc-spinal", "name": "gRPC Spinal Cord", "category": "Infra", "version": "0.7.0", "status": "enabled", "downloads": 612},
    {"id": "pl-radix-cache", "name": "RadixAttention Cache", "category": "Performance", "version": "1.0.0", "status": "enabled", "downloads": 1840},
]


@api.get("/dashboard/plugins")
async def dashboard_plugins(_: dict = Depends(require_tier("command"))):
    return {"plugins": PLUGINS}


@api.get("/dashboard/workspaces")
async def workspaces(_: dict = Depends(require_tier("strategic"))):
    return {"workspaces": WORKSPACES}


@api.get("/dashboard/knowledge")
async def knowledge(_: dict = Depends(get_current_user)):
    return {"nodes": KNOWLEDGE_NODES}


@api.get("/dashboard/pentest")
async def pentest(_: dict = Depends(get_current_user)):
    return {"pipeline": PENTEST_PIPELINE}


@api.get("/dashboard/audit")
async def audit(_: dict = Depends(get_current_user)):
    return {"events": _audit_seed()}


# ---------------------------------------------------------------------------
# Email — Resend (graceful no-op until RESEND_API_KEY is set)
# ---------------------------------------------------------------------------
async def send_password_reset_email(to_email: str, name: str, token: str) -> bool:
    api_key = os.environ.get("RESEND_API_KEY", "").strip()
    if not api_key:
        return False
    from_addr = os.environ.get("RESEND_FROM_EMAIL", "noreply@sovereignhive.com.au")
    frontend = os.environ.get("FRONTEND_URL", "").rstrip("/")
    reset_url = f"{frontend}/reset-password?token={token}"
    html = f"""<div style="font-family: 'JetBrains Mono', monospace; background:#050505; color:#e0e0e0; padding:32px; max-width:560px;">
  <p style="color:#39ff14; letter-spacing:0.22em; text-transform:uppercase; font-size:11px; margin:0 0 12px;">// sovereign/hive · master chief</p>
  <h1 style="color:#e0e0e0; font-size:24px; margin:0 0 16px; letter-spacing:-0.02em;">Reset your operator password</h1>
  <p style="color:#9ca3af; line-height:1.7;">Hi {name},</p>
  <p style="color:#9ca3af; line-height:1.7;">A password-reset request was made for your Master Chief account. If this wasn't you, you can safely ignore this email. Otherwise, the link below is valid for <strong>1 hour</strong>:</p>
  <p style="margin:28px 0;">
    <a href="{reset_url}" style="display:inline-block; padding:12px 24px; border:1px solid #39ff14; color:#39ff14; text-decoration:none; font-weight:600; letter-spacing:0.08em; text-transform:uppercase; font-size:13px;">$ reset_password →</a>
  </p>
  <p style="color:#6b7280; font-size:12px; line-height:1.6;">Or paste this URL into your browser:<br/><span style="color:#39ff14;">{reset_url}</span></p>
  <hr style="border:none; border-top:1px solid rgba(57,255,20,0.18); margin:32px 0;"/>
  <p style="color:#6b7280; font-size:10px; letter-spacing:0.18em; text-transform:uppercase;">apex intelligence · local silicon · absolute defense</p>
</div>"""
    try:
        async with httpx.AsyncClient(timeout=10.0) as cx:
            r = await cx.post(
                "https://api.resend.com/emails",
                headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                json={
                    "from": from_addr,
                    "to": [to_email],
                    "subject": "Master Chief — Reset your password",
                    "html": html,
                },
            )
        if r.status_code >= 400:
            logger.error(f"[RESEND] failed {r.status_code}: {r.text[:200]}")
            return False
        return True
    except Exception as e:
        logger.exception(f"[RESEND] exception: {e}")
        return False


# ---------------------------------------------------------------------------
# LLM Router — call provider APIs using user's vault-sealed keys
# ---------------------------------------------------------------------------
PROVIDER_BASE_URL = {
    "openai": "https://api.openai.com/v1",
    "openrouter": "https://openrouter.ai/api/v1",
    "groq": "https://api.groq.com/openai/v1",
    "mistral": "https://api.mistral.ai/v1",
    "together": "https://api.together.xyz/v1",
    "ollama": "https://ollama.com/v1",
}
PROVIDER_DEFAULT_MODEL = {
    "openai": "gpt-4o-mini",
    "openrouter": "openrouter/auto",
    "groq": "llama-3.1-70b-versatile",
    "mistral": "mistral-small-latest",
    "together": "meta-llama/Llama-3.3-70B-Instruct-Turbo",
    "ollama": "gpt-oss:120b",
    "anthropic": "claude-3-5-haiku-latest",
    "gemini": "gemini-2.0-flash",
}
PROVIDER_COST_PER_1K = {
    "openai": 0.0015,
    "openrouter": 0.0010,
    "groq": 0.0002,
    "mistral": 0.0008,
    "together": 0.0006,
    "ollama": 0.0,
    "anthropic": 0.0030,
    "gemini": 0.0010,
}


class LLMRouteIn(BaseModel):
    provider: str = Field(min_length=1, max_length=40)
    prompt: str = Field(min_length=1, max_length=8000)
    model: Optional[str] = None
    system: Optional[str] = Field(default=None, max_length=2000)
    max_tokens: int = Field(default=512, ge=1, le=4096)
    temperature: float = Field(default=0.7, ge=0.0, le=2.0)


async def _get_active_key(user_id: str, provider: str) -> dict:
    doc = await db.vault_keys.find_one(
        {"user_id": user_id, "provider": provider},
        sort=[("rotated_at", -1)],
    )
    if not doc:
        raise HTTPException(
            status_code=412,
            detail=f"No {provider} key in your vault. Add one in Settings → Bring-Your-Own Keys.",
        )
    return doc


async def _check_spend_cap(user_id: str, key_doc: dict) -> float:
    cap = key_doc.get("spend_cap_aud")
    if cap is None:
        return 0.0
    cursor = db.llm_usage.aggregate([
        {"$match": {"user_id": user_id, "key_id": str(key_doc["_id"])}},
        {"$group": {"_id": None, "spend_aud": {"$sum": "$cost_aud"}}},
    ])
    spent = 0.0
    async for row in cursor:
        spent = float(row.get("spend_aud", 0))
    if spent >= float(cap):
        raise HTTPException(
            status_code=402,
            detail=f"Spend cap of A${cap:.2f} reached for this key. Raise it in Settings to continue.",
        )
    return spent


def _build_chat_messages(body: LLMRouteIn) -> list:
    """Build the messages array for OpenAI-compatible /chat/completions."""
    messages = []
    if body.system:
        messages.append({"role": "system", "content": body.system})
    messages.append({"role": "user", "content": body.prompt})
    return messages


def _parse_openai_response(data: dict, model: str) -> dict:
    """Parse a /chat/completions response into a normalised result dict."""
    msg = (data.get("choices") or [{}])[0].get("message", {}) or {}
    text = (msg.get("content") or "").strip()
    reasoning = (msg.get("reasoning") or msg.get("reasoning_content") or "").strip()
    if not text and reasoning:
        text = reasoning
    usage = data.get("usage") or {}
    return {
        "text": text,
        "reasoning": reasoning if reasoning != text else "",
        "model": data.get("model") or model,
        "tokens_in": int(usage.get("prompt_tokens", 0)),
        "tokens_out": int(usage.get("completion_tokens", 0)),
        "tokens_total": int(usage.get("total_tokens", 0)),
    }


async def _call_openai_compat(base_url: str, api_key: str, body: LLMRouteIn, model: str) -> dict:
    """Works for OpenAI, OpenRouter, Groq, Mistral, Together, Ollama Cloud — same /chat/completions shape."""
    messages = _build_chat_messages(body)
    async with httpx.AsyncClient(timeout=60.0) as cx:
        r = await cx.post(
            f"{base_url}/chat/completions",
            headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
            json={
                "model": model,
                "messages": messages,
                "max_tokens": body.max_tokens,
                "temperature": body.temperature,
            },
        )
    if r.status_code >= 400:
        raise HTTPException(status_code=502, detail=f"Provider error {r.status_code}: {r.text[:300]}")
    return _parse_openai_response(r.json(), model)


async def _call_anthropic(api_key: str, body: LLMRouteIn, model: str) -> dict:
    async with httpx.AsyncClient(timeout=60.0) as cx:
        r = await cx.post(
            "https://api.anthropic.com/v1/messages",
            headers={
                "x-api-key": api_key,
                "anthropic-version": "2023-06-01",
                "Content-Type": "application/json",
            },
            json={
                "model": model,
                "max_tokens": body.max_tokens,
                "temperature": body.temperature,
                "system": body.system or "",
                "messages": [{"role": "user", "content": body.prompt}],
            },
        )
    if r.status_code >= 400:
        raise HTTPException(status_code=502, detail=f"Anthropic error {r.status_code}: {r.text[:300]}")
    data = r.json()
    blocks = data.get("content") or []
    text = "".join((b.get("text") or "") for b in blocks if b.get("type") == "text")
    usage = data.get("usage") or {}
    return {
        "text": text,
        "model": data.get("model") or model,
        "tokens_in": int(usage.get("input_tokens", 0)),
        "tokens_out": int(usage.get("output_tokens", 0)),
        "tokens_total": int(usage.get("input_tokens", 0)) + int(usage.get("output_tokens", 0)),
    }


async def _call_gemini(api_key: str, body: LLMRouteIn, model: str) -> dict:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    payload = {
        "contents": [{"role": "user", "parts": [{"text": body.prompt}]}],
        "generationConfig": {
            "maxOutputTokens": body.max_tokens,
            "temperature": body.temperature,
        },
    }
    if body.system:
        payload["systemInstruction"] = {"parts": [{"text": body.system}]}
    async with httpx.AsyncClient(timeout=60.0) as cx:
        r = await cx.post(url, params={"key": api_key}, json=payload)
    if r.status_code >= 400:
        raise HTTPException(status_code=502, detail=f"Gemini error {r.status_code}: {r.text[:300]}")
    data = r.json()
    candidates = data.get("candidates") or []
    text = ""
    if candidates:
        parts = (candidates[0].get("content") or {}).get("parts") or []
        text = "".join((p.get("text") or "") for p in parts)
    usage = data.get("usageMetadata") or {}
    return {
        "text": text,
        "model": model,
        "tokens_in": int(usage.get("promptTokenCount", 0)),
        "tokens_out": int(usage.get("candidatesTokenCount", 0)),
        "tokens_total": int(usage.get("totalTokenCount", 0)),
    }


def _compute_cost_aud(result: dict, provider: str) -> float:
    """Calculate cost in AUD from token count and provider rates."""
    return round(
        (result.get("tokens_total", 0) / 1000.0)
        * PROVIDER_COST_PER_1K.get(provider, 0.001)
        * 1.55,
        6,
    )


async def _log_llm_usage(user_id: str, key_id: str, provider: str, model: str,
                          result: dict, cost_aud: float, duration_ms: int,
                          status_label: str, err_msg: Optional[str], started: datetime) -> None:
    """Persist an LLM usage record for spend tracking and audit."""
    await db.llm_usage.insert_one({
        "user_id": user_id,
        "key_id": key_id,
        "provider": provider,
        "model": result.get("model", model),
        "tokens_in": result.get("tokens_in", 0),
        "tokens_out": result.get("tokens_out", 0),
        "tokens_total": result.get("tokens_total", 0),
        "cost_aud": cost_aud,
        "duration_ms": duration_ms,
        "status": status_label,
        "error": err_msg,
        "ts": started.isoformat(),
    })


def _build_llm_response(provider: str, model: str, result: dict,
                         cost_aud: float, duration_ms: int) -> dict:
    """Format the user-facing LLM route response."""
    return {
        "provider": provider,
        "model": result.get("model", model),
        "text": result.get("text", ""),
        "reasoning": result.get("reasoning", ""),
        "tokens_in": result.get("tokens_in", 0),
        "tokens_out": result.get("tokens_out", 0),
        "tokens_total": result.get("tokens_total", 0),
        "cost_aud": cost_aud,
        "duration_ms": duration_ms,
    }


@api.post("/llm/route")
async def llm_route(payload: LLMRouteIn, user: dict = Depends(get_current_user)):
    provider = payload.provider.lower().strip()
    if provider not in PROVIDER_DEFAULT_MODEL:
        raise HTTPException(status_code=400, detail=f"Unsupported provider '{provider}'.")
    model = (payload.model or PROVIDER_DEFAULT_MODEL[provider]).strip()

    key_doc = await _get_active_key(str(user["_id"]), provider)
    await _check_spend_cap(str(user["_id"]), key_doc)
    plaintext = vault_decrypt(key_doc["ciphertext"])

    result = {"text": "", "model": model, "tokens_in": 0, "tokens_out": 0, "tokens_total": 0}
    status_label = "ok"
    err_msg = None
    started = datetime.now(timezone.utc)
    try:
        if provider in PROVIDER_BASE_URL:
            result = await _call_openai_compat(PROVIDER_BASE_URL[provider], plaintext, payload, model)
        elif provider == "anthropic":
            result = await _call_anthropic(plaintext, payload, model)
        elif provider == "gemini":
            result = await _call_gemini(plaintext, payload, model)
        else:
            raise HTTPException(status_code=400, detail=f"Provider '{provider}' not implemented.")
        status_label = "ok"
        err_msg = None
    except HTTPException:
        raise
    except Exception as e:
        result = {"text": "", "model": model, "tokens_in": 0, "tokens_out": 0, "tokens_total": 0}
        status_label = "error"
        err_msg = str(e)[:500]
    finally:
        duration_ms = int((datetime.now(timezone.utc) - started).total_seconds() * 1000)

    cost_aud = _compute_cost_aud(result, provider)
    await _log_llm_usage(
        str(user["_id"]), str(key_doc["_id"]), provider, model,
        result, cost_aud, duration_ms, status_label, err_msg, started,
    )

    if status_label != "ok":
        raise HTTPException(status_code=502, detail=err_msg or "LLM call failed.")

    return _build_llm_response(provider, model, result, cost_aud, duration_ms)


@api.get("/llm/usage")
async def llm_usage_summary(user: dict = Depends(get_current_user)):
    """Return last 25 routed requests for the operator's recent-activity feed."""
    cursor = db.llm_usage.find(
        {"user_id": str(user["_id"])},
        {"_id": 0},
    ).sort("ts", -1).limit(25)
    items = []
    async for doc in cursor:
        items.append(doc)
    return {"recent": items}


# ---------------------------------------------------------------------------
# Public marketing endpoints
# ---------------------------------------------------------------------------
@api.get("/")
async def root():
    return {"service": "Master Chief API", "status": "online"}


class WaitlistIn(BaseModel):
    email: EmailStr
    cadence: str = "monthly"


@api.post("/waitlist")
async def join_waitlist(payload: WaitlistIn):
    email_lower = payload.email.lower().strip()
    await db.waitlist.update_one(
        {"email": email_lower},
        {"$set": {
            "email": email_lower,
            "cadence": payload.cadence,
            "joined_at": datetime.now(timezone.utc).isoformat(),
        }},
        upsert=True,
    )
    # Best-effort email notification to the site owner
    try:
        await _notify_waitlist_signup(email_lower, payload.cadence)
    except Exception:
        pass  # Don't fail the user-facing response if notification fails
    return {"ok": True}


async def _notify_waitlist_signup(subscriber_email: str, cadence: str):
    """Send a lightweight notification to the site owner about a new waitlist signup."""
    owner_email = "contact@sovereignhive.com.au"
    smtp_host = os.environ.get("SMTP_HOST", "")
    smtp_port = int(os.environ.get("SMTP_PORT", "587"))
    smtp_user = os.environ.get("SMTP_USER", "")
    smtp_pass = os.environ.get("SMTP_PASS", "")
    if not smtp_host or not smtp_user:
        # No SMTP configured — store-only mode, owner checks DB directly
        return
    import smtplib
    from email.mime.text import MIMEText
    msg = MIMEText(
        f"New waitlist signup:\n\nEmail: {subscriber_email}\nCadence: {cadence}\nTime: {datetime.now(timezone.utc).isoformat()}\n\n— Sovereign/Hive Waitlist Bot",
        "plain",
    )
    msg["Subject"] = f"[Waitlist] New signup: {subscriber_email}"
    msg["From"] = smtp_user
    msg["To"] = owner_email
    with smtplib.SMTP(smtp_host, smtp_port) as server:
        server.starttls()
        server.login(smtp_user, smtp_pass)
        server.send_message(msg)


# ---------------------------------------------------------------------------
# Stripe — paid tier checkout (subscription mode)
# ---------------------------------------------------------------------------
stripe.api_key = os.environ.get("STRIPE_API_KEY", "")

TIER_PRODUCTS = {
    "solo": {"product_id": os.environ.get("STRIPE_PRODUCT_SOLO", ""), "name": "Solo", "amount_aud": 49},
    "tactical": {"product_id": os.environ.get("STRIPE_PRODUCT_TACTICAL", ""), "name": "Tactical", "amount_aud": 149},
    "command": {"product_id": os.environ.get("STRIPE_PRODUCT_COMMAND", ""), "name": "Command", "amount_aud": 499},
    "strategic": {"product_id": os.environ.get("STRIPE_PRODUCT_STRATEGIC", ""), "name": "Strategic", "amount_aud": 1999},
}

_PRICE_CACHE: dict = {}


def _resolve_price_id(product_id: str) -> str:
    """Resolve a Stripe product to its recurring price id. Cached in process."""
    if not product_id:
        raise HTTPException(status_code=500, detail="Stripe product not configured for this tier.")
    if product_id in _PRICE_CACHE:
        return _PRICE_CACHE[product_id]
    try:
        price_id = _fetch_price_from_stripe(product_id)
        _PRICE_CACHE[product_id] = price_id
        return price_id
    except stripe.error.StripeError as e:
        logger.exception("Stripe error resolving price")
        raise HTTPException(status_code=502, detail=f"Stripe error: {str(e)}")


def _fetch_price_from_stripe(product_id: str) -> str:
    """Hit the Stripe API to find an active price for the given product."""
    product = stripe.Product.retrieve(product_id)
    default_price = getattr(product, "default_price", None) or product.get("default_price")
    price_id = _extract_price_id(default_price)
    if price_id:
        return price_id
    prices = stripe.Price.list(product=product_id, active=True, limit=10)
    recurring = [p for p in prices.data if (getattr(p, "recurring", None) or (isinstance(p, dict) and p.get("recurring")))]
    chosen = recurring[0] if recurring else (prices.data[0] if prices.data else None)
    if not chosen:
        raise HTTPException(status_code=500, detail=f"No active price for product {product_id}.")
    return chosen.id if hasattr(chosen, "id") else chosen["id"]


def _extract_price_id(default_price) -> Optional[str]:
    """Extract a price ID from a Stripe product's default_price field."""
    if isinstance(default_price, str):
        return default_price
    if isinstance(default_price, dict):
        return default_price.get("id")
    return None


class CheckoutSessionIn(BaseModel):
    tier: str
    origin_url: str


def _extract_user_from_cookie(request: Request) -> tuple:
    """Best-effort extract (user_id, user_email) from the access_token cookie."""
    try:
        token = request.cookies.get("access_token")
        if token:
            data = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
            return data.get("sub"), data.get("email")
    except Exception:
        pass
    return None, None


@api.post("/checkout/session")
async def create_checkout_session(payload: CheckoutSessionIn, request: Request):
    tier = payload.tier.lower().strip()
    if tier not in TIER_PRODUCTS:
        raise HTTPException(status_code=400, detail="Unknown tier.")
    cfg = TIER_PRODUCTS[tier]
    price_id = _resolve_price_id(cfg["product_id"])

    origin = payload.origin_url.rstrip("/")
    success_url = f"{origin}/checkout/success?session_id={{CHECKOUT_SESSION_ID}}&tier={tier}"
    cancel_url = f"{origin}/?checkout=cancelled#pricing"

    user_id, user_email = _extract_user_from_cookie(request)

    sent_metadata = {
        "tier": tier,
        "tier_name": cfg["name"],
        "user_id": user_id or "anonymous",
        "user_email": user_email or "anonymous",
    }
    session = None
    try:
        session = stripe.checkout.Session.create(
            mode="subscription",
            line_items=[{"price": price_id, "quantity": 1}],
            success_url=success_url,
            cancel_url=cancel_url,
            customer_email=user_email if user_email else None,
            allow_promotion_codes=True,
            metadata=sent_metadata,
            subscription_data={"metadata": {"tier": tier, "user_id": user_id or "anonymous"}},
        )
    except stripe.error.StripeError as e:
        logger.exception("Stripe checkout session error")
        raise HTTPException(status_code=502, detail=f"Stripe error: {str(e)}")

    await db.payment_transactions.insert_one({
        "session_id": session.id,
        "tier": tier,
        "tier_name": cfg["name"],
        "amount_aud": cfg["amount_aud"],
        "currency": "aud",
        "user_id": user_id,
        "user_email": user_email,
        "metadata": sent_metadata,
        "payment_status": "initiated",
        "stripe_status": session.status,
        "checkout_url": session.url,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
    })

    return {"url": session.url, "session_id": session.id}


@api.get("/checkout/status/{session_id}")
async def checkout_status(session_id: str):
    record = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
    if not record:
        raise HTTPException(status_code=404, detail="Unknown session.")
    if record.get("payment_status") in ("paid", "expired"):
        return {
            "payment_status": record.get("payment_status"),
            "status": record.get("stripe_status"),
            "tier": record.get("tier"),
            "amount_aud": record.get("amount_aud"),
        }
    try:
        session = stripe.checkout.Session.retrieve(session_id)
    except stripe.error.StripeError as e:
        raise HTTPException(status_code=502, detail=f"Stripe error: {str(e)}")

    payment_status = session.payment_status or "unpaid"
    stripe_status = session.status

    if payment_status == "paid" and record.get("payment_status") != "paid":
        await db.payment_transactions.update_one(
            {"session_id": session_id},
            {"$set": {
                "payment_status": "paid",
                "stripe_status": stripe_status,
                "amount_total": session.amount_total,
                "currency": session.currency,
                "customer": session.customer,
                "subscription": session.subscription,
                "updated_at": datetime.now(timezone.utc).isoformat(),
            }},
        )
        # Propagate subscription tier + clearance to the user.
        await propagate_subscription(record.get("user_id"), record.get("tier", "free"))
    elif stripe_status == "expired":
        await db.payment_transactions.update_one(
            {"session_id": session_id},
            {"$set": {
                "payment_status": "expired",
                "stripe_status": stripe_status,
                "updated_at": datetime.now(timezone.utc).isoformat(),
            }},
        )

    return {
        "payment_status": payment_status,
        "status": stripe_status,
        "tier": record.get("tier"),
        "amount_aud": record.get("amount_aud"),
    }


@api.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    payload_bytes = await request.body()
    sig = request.headers.get("Stripe-Signature", "")
    secret = os.environ.get("STRIPE_WEBHOOK_SECRET", "")
    try:
        if secret:
            event = stripe.Webhook.construct_event(payload_bytes, sig, secret)
        else:
            event = _json.loads(payload_bytes.decode("utf-8"))
    except Exception as e:
        logger.warning(f"[STRIPE WEBHOOK] verification failed: {e}")
        raise HTTPException(status_code=400, detail="Invalid webhook payload")

    etype = event.get("type") if isinstance(event, dict) else getattr(event, "type", None)
    data_obj = (event.get("data", {}) or {}).get("object", {}) if isinstance(event, dict) else event["data"]["object"]
    if etype == "checkout.session.completed":
        sid = data_obj.get("id") if isinstance(data_obj, dict) else getattr(data_obj, "id", None)
        if sid:
            record = await db.payment_transactions.find_one({"session_id": sid}, {"_id": 0})
            await db.payment_transactions.update_one(
                {"session_id": sid},
                {"$set": {
                    "payment_status": "paid",
                    "stripe_status": "complete",
                    "updated_at": datetime.now(timezone.utc).isoformat(),
                }},
            )
            if record:
                await propagate_subscription(record.get("user_id"), record.get("tier", "free"))
    return {"received": True}


# ---------------------------------------------------------------------------
# Startup
# ---------------------------------------------------------------------------
async def seed_admin():
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@example.com").lower().strip()
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.users.find_one({"email": admin_email})
    if existing is None:
        await db.users.insert_one({
            "email": admin_email,
            "name": "Operator",
            "password_hash": hash_password(admin_password),
            "role": "admin",
            "clearance": 10,
            "subscription_tier": "strategic",
            "created_at": datetime.now(timezone.utc),
        })
        logger.info(f"[SEED] Created admin {admin_email}")
    else:
        update = {}
        if not verify_password(admin_password, existing.get("password_hash", "")):
            update["password_hash"] = hash_password(admin_password)
        if existing.get("subscription_tier") != "strategic":
            update["subscription_tier"] = "strategic"
            update["clearance"] = 10
            update["role"] = "admin"
        if update:
            await db.users.update_one({"email": admin_email}, {"$set": update})
            logger.info(f"[SEED] Updated admin {admin_email} ({list(update.keys())})")


@app.on_event("startup")
async def on_startup():
    await db.users.create_index("email", unique=True)
    await db.login_attempts.create_index("identifier")
    await db.password_reset_tokens.create_index("expires_at", expireAfterSeconds=0)
    await db.vault_keys.create_index([("user_id", 1), ("provider", 1)])
    await db.payment_transactions.create_index("session_id", unique=True)
    await db.llm_usage.create_index([("user_id", 1), ("ts", -1)])
    await db.llm_usage.create_index([("key_id", 1)])
    await seed_admin()


@app.on_event("shutdown")
async def on_shutdown():
    client.close()


app.include_router(api)

frontend_url = os.environ.get("FRONTEND_URL", "http://localhost:3000")
extra_origins = [o.strip() for o in os.environ.get("CORS_ORIGINS", "").split(",") if o.strip() and o.strip() != "*"]
allow_origins = list({frontend_url, "http://localhost:3000", *extra_origins})

app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_origin_regex=r"https?://([a-z0-9-]+\.)*preview\.emergentagent\.com",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
