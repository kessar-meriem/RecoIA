from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


@dataclass(frozen=True)
class Settings:
    data_dir: Path = BASE_DIR / "data"
    models_dir: Path = BASE_DIR / "models"
    w_content: float = 0.45
    w_embedding: float = 0.35
    w_popularity: float = 0.20
    negative_penalty: float = 0.25      # retranche au score pour un livre proche des rejets
    interest_genre_mix: float = 0.25    # part du recouvrement de genres dans la composante contenu
    popularity_percentile: float = 0.85
    internal_token: str = ""

    def __post_init__(self):
        ws = (self.w_content, self.w_embedding, self.w_popularity)
        if any(w < 0 for w in ws) or sum(ws) <= 0:
            raise ValueError("Les poids doivent etre >= 0 avec une somme > 0")

    @property
    def weights(self) -> tuple[float, float, float]:
        s = self.w_content + self.w_embedding + self.w_popularity
        return (self.w_content / s, self.w_embedding / s, self.w_popularity / s)

    @staticmethod
    def from_env() -> "Settings":
        e = os.environ
        return Settings(
            data_dir=Path(e.get("RECOIA_DATA_DIR", BASE_DIR / "data")),
            models_dir=Path(e.get("RECOIA_MODELS_DIR", BASE_DIR / "models")),
            w_content=float(e.get("W_CONTENT", 0.45)),
            w_embedding=float(e.get("W_EMBEDDING", 0.35)),
            w_popularity=float(e.get("W_POPULARITY", 0.20)),
            negative_penalty=float(e.get("NEGATIVE_PENALTY", 0.25)),
            internal_token=e.get("INTERNAL_TOKEN", ""),
        )
