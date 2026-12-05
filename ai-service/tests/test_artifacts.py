import json
import shutil

import numpy as np
import pytest

from app.artifacts import ArtifactError, load_artifacts
from app.config import Settings


def test_embedding_shape_and_no_nan(artifacts):
    assert artifacts.embeddings.shape == (9274, 300)
    assert not np.isnan(artifacts.embeddings).any()


def test_catalog_size_and_unique_ids(artifacts):
    assert len(artifacts.books) == 9274
    assert artifacts.books["book_id"].is_unique


def test_mappings_are_bijective(artifacts):
    r2i, i2r = artifacts.raw_to_inner, artifacts.inner_to_raw
    assert len(r2i) == len(i2r) == 9274
    assert all(i2r[i] == r for r, i in r2i.items())
    assert sorted(r2i.values()) == list(range(9274))


def test_every_r_index_maps_to_an_embedding_row(artifacts):
    rows = artifacts.books["r_index"].astype(int).map(artifacts.raw_to_inner)
    assert rows.notna().all() and rows.between(0, 9273).all()


def test_missing_files_raise_clear_error(tmp_path):
    with pytest.raises(ArtifactError, match="Fichiers manquants"):
        load_artifacts(Settings(data_dir=tmp_path, models_dir=tmp_path))


def test_corrupted_mapping_is_detected(tmp_path, settings):
    shutil.copytree(settings.models_dir, tmp_path / "m")
    f = tmp_path / "m" / "book_inner_id_to_raw.json"
    d = json.loads(f.read_text())
    d["0"], d["1"] = d["1"], d["0"]                 # casse la bijection
    f.write_text(json.dumps(d))
    with pytest.raises(ArtifactError, match="bijectifs"):
        load_artifacts(Settings(data_dir=settings.data_dir, models_dir=tmp_path / "m"))
