from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.responses import JSONResponse

from .artifacts import ArtifactError, load_artifacts
from .config import Settings
from .engine import Engine, Profile, Scored
from .schemas import (Components, RecommendationOut, RecommendResponse, ReloadRequest, RecommendRequest)

log = logging.getLogger("recoia.ai")


def _out(s: Scored) -> RecommendationOut:
    return RecommendationOut(book_id=s.book_id, title=s.title, authors=s.authors, score=s.score,
                             components=Components(content=s.content, embedding=s.embedding,
                                                   popularity=s.popularity, penalty=s.penalty),
                             reason=s.reason)


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings.from_env()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        app.state.engine, app.state.error = None, None
        try:
            app.state.engine = Engine(load_artifacts(settings), settings)
            log.info("Moteur pret : %d livres", app.state.engine.size)
        except ArtifactError as e:           # le service demarre quand meme : /health explique pourquoi
            app.state.error = str(e)
            log.error("Artefacts invalides : %s", e)
        yield

    app = FastAPI(title="RecoIA ai-service", version="0.1.0", lifespan=lifespan,
                  description="Moteur de recommandation hybride (TF-IDF + embeddings Kitabe + popularite).")

    def get_engine(request: Request) -> Engine:
        if request.app.state.engine is None:
            raise HTTPException(503, f"Moteur indisponible : {request.app.state.error}")
        return request.app.state.engine

    @app.get("/health")
    def health(request: Request):
        eng = request.app.state.engine
        if eng is None:
            return JSONResponse(status_code=503, content={"status": "unavailable", "detail": request.app.state.error})
        return {"status": "ok", "books": eng.size, "with_embeddings": eng.with_embeddings}

    @app.post("/recommend", response_model=RecommendResponse)
    def recommend(req: RecommendRequest, eng: Engine = Depends(get_engine)):
        profile = Profile(interests=req.interests, ratings={r.book_id: r.rating for r in req.ratings},
                          favorites=set(req.favorites), consulted=set(req.consulted),
                          rejected=set(req.rejected), accepted=set(req.accepted))
        res = eng.recommend(profile, req.top_n)
        wc, we, wp = settings.weights
        return RecommendResponse(strategy=res.strategy, recommendations=[_out(s) for s in res.items],
                                 ignored_book_ids=res.ignored,
                                 weights={"content": wc, "embedding": we, "popularity": wp})

    @app.get("/similar/{book_id}", response_model=list[RecommendationOut])
    def similar(book_id: int, top_n: int = 10, eng: Engine = Depends(get_engine)):
        if not eng.has_book(book_id):
            raise HTTPException(404, f"Livre {book_id} inconnu du catalogue IA")
        return [_out(s) for s in eng.similar(book_id, max(1, min(top_n, 50)))]

    @app.post("/reload-catalog")
    def reload_catalog(req: ReloadRequest, eng: Engine = Depends(get_engine),
                       x_internal_token: str | None = Header(default=None)):
        if settings.internal_token and x_internal_token != settings.internal_token:
            raise HTTPException(403, "Jeton interne invalide")
        return eng.add_books([b.model_dump() for b in req.books])

    return app


app = create_app()
