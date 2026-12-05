import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.artifacts import load_artifacts          # noqa: E402
from app.config import Settings                   # noqa: E402
from app.engine import Engine                     # noqa: E402
from app.main import create_app                   # noqa: E402

HUNGER_GAMES, CATCHING_FIRE, MOCKINGJAY = 2767052, 6148028, 7260188


@pytest.fixture(scope="session")
def settings():
    return Settings()


@pytest.fixture(scope="session")
def artifacts(settings):
    return load_artifacts(settings)


@pytest.fixture()
def engine(settings, artifacts):
    # moteur neuf par test : add_books modifie l'etat, les tests ne doivent pas se contaminer
    return Engine(artifacts, settings)


@pytest.fixture(scope="session")
def client(settings):
    with TestClient(create_app(settings)) as c:
        yield c
