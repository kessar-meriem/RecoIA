from __future__ import annotations

import json
from dataclasses import dataclass

import numpy as np
import pandas as pd

from .config import Settings

REQUIRED_COLUMNS = ["r_index", "book_id", "authors", "original_title", "image_url",
                    "average_rating", "ratings_count", "genre", "desc"]


class ArtifactError(RuntimeError):
    """Fichier absent ou incoherent : le service demarre mais repond 503 avec ce message."""


@dataclass
class Artifacts:
    books: pd.DataFrame
    embeddings: np.ndarray
    raw_to_inner: dict[int, int]
    inner_to_raw: dict[int, int]


def _load_mapping(path) -> dict[int, int]:
    return {int(k): int(v) for k, v in json.loads(path.read_text(encoding="utf-8")).items()}


def load_artifacts(settings: Settings) -> Artifacts:
    files = {
        "books.csv": settings.data_dir / "books.csv",
        "book_embedding.npy": settings.models_dir / "book_embedding.npy",
        "book_raw_to_inner_id.json": settings.models_dir / "book_raw_to_inner_id.json",
        "book_inner_id_to_raw.json": settings.models_dir / "book_inner_id_to_raw.json",
    }
    missing = [n for n, p in files.items() if not p.is_file()]
    if missing:
        raise ArtifactError(f"Fichiers manquants : {', '.join(missing)} "
                            f"(data_dir={settings.data_dir}, models_dir={settings.models_dir})")

    books = pd.read_csv(files["books.csv"])
    absent = [c for c in REQUIRED_COLUMNS if c not in books.columns]
    if absent:
        raise ArtifactError(f"books.csv : colonnes manquantes {absent}")
    if not books["book_id"].is_unique:
        raise ArtifactError("books.csv : book_id non unique")

    emb = np.load(files["book_embedding.npy"])
    if emb.ndim != 2 or not np.isfinite(emb).all():
        raise ArtifactError("book_embedding.npy : matrice 2D finie attendue (NaN/inf detectes ou mauvaise forme)")

    r2i = _load_mapping(files["book_raw_to_inner_id.json"])
    i2r = _load_mapping(files["book_inner_id_to_raw.json"])
    if any(i2r.get(i) != r for r, i in r2i.items()) or len(r2i) != len(i2r):
        raise ArtifactError("Mappings non bijectifs")
    if max(r2i.values()) >= emb.shape[0]:
        raise ArtifactError("Un identifiant interne depasse le nombre de lignes de la matrice d'embeddings")
    unmapped = set(books["r_index"].astype(int)) - set(r2i)
    if unmapped:
        raise ArtifactError(f"{len(unmapped)} r_index de books.csv absents du mapping")
    return Artifacts(books, emb, r2i, i2r)
