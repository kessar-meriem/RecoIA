from __future__ import annotations

from pydantic import BaseModel, Field


class RatingIn(BaseModel):
    book_id: int
    rating: int = Field(ge=1, le=5)


class RecommendRequest(BaseModel):
    interests: list[str] = Field(default_factory=list, max_length=50)
    ratings: list[RatingIn] = Field(default_factory=list, max_length=5000)
    favorites: list[int] = Field(default_factory=list, max_length=5000)
    consulted: list[int] = Field(default_factory=list, max_length=5000)
    rejected: list[int] = Field(default_factory=list, max_length=5000)
    accepted: list[int] = Field(default_factory=list, max_length=5000)
    top_n: int = Field(10, ge=1, le=50)


class Components(BaseModel):
    content: float
    embedding: float | None
    popularity: float
    penalty: float


class RecommendationOut(BaseModel):
    book_id: int
    title: str
    authors: str
    score: float
    components: Components
    reason: str


class RecommendResponse(BaseModel):
    strategy: str
    recommendations: list[RecommendationOut]
    ignored_book_ids: list[int]
    weights: dict[str, float]


class CatalogBook(BaseModel):
    book_id: int
    title: str = Field(min_length=1, max_length=300)
    authors: str = Field("", max_length=500)
    genres: list[str] = Field(default_factory=list, max_length=20)
    description: str = Field("", max_length=10000)
    image_url: str = Field("", max_length=500)
    average_rating: float = Field(0, ge=0, le=5)
    ratings_count: int = Field(0, ge=0)


class ReloadRequest(BaseModel):
    books: list[CatalogBook] = Field(max_length=20000)
