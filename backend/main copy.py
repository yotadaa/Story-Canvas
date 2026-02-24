from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.routers import (
    users,
    projects,
    nodes,
    edges,
    characters,
    locations,
    ai,
    chapters,
)

app = FastAPI(title="Writing Assistant API")

# Setup CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Update this in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, HTMLResponse

app.mount("/outputs", StaticFiles(directory="outputs"), name="outputs")
app.mount("/api/outputs", StaticFiles(directory="outputs"), name="api_outputs")
app.mount("/static", StaticFiles(directory="web/algen-ui/build/static"), name="static")


@app.get("/", response_class=HTMLResponse)
async def read_root():
    return FileResponse("frontend/dist/index.html")


# Catch-all route to serve the React index.html for client-side routing
@app.get("/{full_path:path}", response_class=HTMLResponse)
async def catch_all(full_path: str):
    # If the path looks like a file (has an extension), but wasn't caught by static mounts, return 404
    if "." in full_path and not full_path.endswith(".html"):
        raise HTTPException(status_code=404, detail="File not found")

    # Don't serve index.html for unknown /api/ endpoints - properly 404 them
    if full_path.startswith("api"):
        raise HTTPException(status_code=404, detail="API endpoint not found")

    return FileResponse("frontend/dist/index.html")


@app.get("/health")
def health_check():
    return {"status": "ok"}


app.include_router(users.router)
app.include_router(projects.router)
app.include_router(nodes.router)
app.include_router(edges.router)
app.include_router(characters.router)
app.include_router(locations.router)
app.include_router(ai.router)
app.include_router(chapters.router)
