from pathlib import Path

from fastapi import FastAPI, HTTPException, APIRouter
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles

from backend.routers import (
    users,
    projects,
    nodes,
    edges,
    characters,
    locations,
    ai,
    chapters,
    uploads,
    files,
)

BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIST = BASE_DIR / "frontend" / "dist"
OUTPUTS_DIR = BASE_DIR / "outputs"

app = FastAPI(title="Writing Assistant API")

# Allowed origins for dev + local build
allowed_origins = [
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:8000",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:5174",
    "http://127.0.0.1:8000",
    "http://127.0.0.1:8001",
    "https://write-beta.mukhtada.site",
]

# Setup CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=r"^http://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ensure the outputs directory exists so exports and attachments can be served
OUTPUTS_DIR.mkdir(parents=True, exist_ok=True)

app.mount("/outputs", StaticFiles(directory=str(OUTPUTS_DIR)), name="outputs")
app.mount("/api/outputs", StaticFiles(directory=str(OUTPUTS_DIR)), name="api_outputs")

assets_dir = FRONTEND_DIST / "assets"
if assets_dir.exists():
    app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="frontend-assets")


@app.get("/", response_class=HTMLResponse)
async def read_root():
    return FileResponse(str(FRONTEND_DIST / "index.html"))


@app.get("/health")
def health_check():
    return {"status": "ok"}


api_router = APIRouter(prefix="/api")

api_router.include_router(users.router)
api_router.include_router(projects.router)
api_router.include_router(nodes.router)
api_router.include_router(edges.router)
api_router.include_router(characters.router)
api_router.include_router(locations.router)
api_router.include_router(ai.router)
api_router.include_router(chapters.router)
api_router.include_router(uploads.router)
api_router.include_router(files.router)

app.include_router(api_router)


# Catch-all route to serve the React index.html for client-side routing or direct assets
@app.get("/{full_path:path}", response_class=HTMLResponse)
async def catch_all(full_path: str):
    if full_path.startswith("api"):
        raise HTTPException(status_code=404, detail="API endpoint not found")

    candidate = FRONTEND_DIST / full_path
    if candidate.exists() and candidate.is_file():
        resolved = candidate.resolve()
        try:
            is_within_frontend = resolved.is_relative_to(FRONTEND_DIST)
        except AttributeError:
            is_within_frontend = str(resolved).startswith(str(FRONTEND_DIST))
        if is_within_frontend:
            return FileResponse(str(resolved))

    if "." in full_path and not full_path.endswith(".html"):
        raise HTTPException(status_code=404, detail="File not found")

    return FileResponse(str(FRONTEND_DIST / "index.html"))
