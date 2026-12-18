from __future__ import annotations
import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from engine import AutocompleteEngine
from generate_dataset import generate_and_save

DATASET_PATH = Path(__file__).resolve().parent / "data" / "dataset.json"
engine = AutocompleteEngine(dataset_path=DATASET_PATH, cache_capacity=8)


@asynccontextmanager
async def lifespan(_: FastAPI):
    if not DATASET_PATH.exists():
        generate_and_save(path=DATASET_PATH)
    loaded = engine.load_dataset()
    print(f"[AutocompleteEngine] Ready with {loaded:,} terms | {engine.trie.node_count:,} Trie nodes")
    yield


app = FastAPI(
    title="Sub-Millisecond Autocomplete & Query Cache Engine",
    version="1.0.0",
    lifespan=lifespan,
)
default_origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "https://autocomplete-engine-snowy.vercel.app",
]
extra_origins = [
    o.strip() for o in os.getenv("ALLOWED_ORIGINS", "").split(",") if o.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=default_origins + extra_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class SelectTermRequest(BaseModel):
    term: str = Field(..., min_length=1, max_length=120)


class InsertTermRequest(BaseModel):
    term: str = Field(..., min_length=1, max_length=120)
    frequency: int = Field(default=50, ge=1, le=1_000_000)


class CapacityRequest(BaseModel):
    capacity: int = Field(..., ge=2, le=32)


@app.get("/api/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "stats": engine.stats(),
    }


@app.get("/api/search")
def search(
    q: str = Query(default="", max_length=120),
    k: int = Query(default=5, ge=1, le=20),
    compare: bool = Query(default=False),
) -> dict[str, Any]:
    return engine.search(raw_prefix=q, k=k, compare=compare)


@app.post("/api/select")
def select_term(payload: SelectTermRequest) -> dict[str, Any]:
    try:
        return engine.select_term(payload.term)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/insert")
def insert_term(payload: InsertTermRequest) -> dict[str, Any]:
    try:
        return engine.insert_term(payload.term, frequency=payload.frequency)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/cache/clear")
def clear_cache() -> dict[str, Any]:
    return engine.clear_cache()


@app.patch("/api/cache/capacity")
def resize_cache(payload: CapacityRequest) -> dict[str, Any]:
    return engine.resize_cache(payload.capacity)


@app.get("/api/inspect")
def inspect() -> dict[str, Any]:
    return engine.inspect()


@app.get("/api/benchmark")
def benchmark(k: int = Query(default=5, ge=1, le=20)) -> dict[str, Any]:
    return engine.run_benchmark(k=k)
