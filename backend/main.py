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


@app.get("/")
def read_root():
    return {"message": "Welcome to Writing Assistant API"}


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
