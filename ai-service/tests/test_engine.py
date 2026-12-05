import pytest

from app.engine import Profile
from tests.conftest import CATCHING_FIRE, HUNGER_GAMES, MOCKINGJAY


def ids(res):
    return [i.book_id for i in res.items]


def test_cold_start_returns_popular_books(engine):
    res = engine.recommend(Profile(), 10)
    assert res.strategy == "cold_start" and len(res.items) == 10
    assert all(i.content == 0 and i.embedding is None for i in res.items)
    assert res.items[0].score >= res.items[-1].score


def test_interests_only_matches_genres(engine):
    res = engine.recommend(Profile(interests=["mystery"]), 10)
    assert res.strategy == "interests"
    st = engine._state
    matching = sum("mystery" in st.genre_sets[st.id_to_pos[i.book_id]] for i in res.items)
    assert matching >= 8


def test_history_recommends_same_series(engine):
    res = engine.recommend(Profile(ratings={HUNGER_GAMES: 5}), 5)
    assert res.strategy == "history"
    assert CATCHING_FIRE in ids(res) and MOCKINGJAY in ids(res)
    assert "Hunger Games" in res.items[0].reason


def test_rated_consulted_favorite_books_are_excluded(engine):
    p = Profile(ratings={HUNGER_GAMES: 5}, consulted={CATCHING_FIRE}, favorites={MOCKINGJAY})
    got = ids(engine.recommend(p, 50))
    assert not {HUNGER_GAMES, CATCHING_FIRE, MOCKINGJAY} & set(got)


def test_negative_feedback_demotes_similar_books(engine):
    base = Profile(ratings={HUNGER_GAMES: 5})
    neg = Profile(ratings={HUNGER_GAMES: 5}, rejected={CATCHING_FIRE})
    r0, r1 = engine.recommend(base, 50), engine.recommend(neg, 50)
    assert CATCHING_FIRE not in ids(r1)
    s0 = {i.book_id: i.score for i in r0.items}
    s1 = {i.book_id: i.score for i in r1.items}
    assert s1[MOCKINGJAY] < s0[MOCKINGJAY]          # voisin du livre rejete : penalise
    assert any(i.penalty > 0 for i in r1.items)


def test_low_rating_counts_as_negative(engine):
    res = engine.recommend(Profile(ratings={HUNGER_GAMES: 5, CATCHING_FIRE: 1}), 50)
    assert any(i.penalty > 0 for i in res.items)


def test_unknown_ids_are_reported_not_fatal(engine):
    res = engine.recommend(Profile(ratings={999999999: 5}, interests=["fantasy"]), 5)
    assert res.ignored == [999999999] and res.strategy == "interests"


def test_deterministic(engine):
    p = Profile(interests=["fantasy"], ratings={HUNGER_GAMES: 5}, favorites={MOCKINGJAY})
    a = [(i.book_id, i.score) for i in engine.recommend(p, 20).items]
    b = [(i.book_id, i.score) for i in engine.recommend(p, 20).items]
    assert a == b


def test_imported_book_without_embedding_is_recommendable(engine):
    engine.add_books([{"book_id": 10_000_001, "title": "Les Sables de Tamanrasset",
                       "authors": "Auteur Test", "genres": ["fantasy", "adventure"],
                       "description": "A young heir discovers a hidden kingdom of magic in the dunes.",
                       "average_rating": 4.5, "ratings_count": 200}])
    assert engine.has_book(10_000_001) and engine.size == 9275
    res = engine.recommend(Profile(interests=["fantasy", "adventure"]), 50)
    item = next((i for i in res.items if i.book_id == 10_000_001), None)
    assert item is not None, "le livre importe doit pouvoir etre recommande"
    assert item.embedding is None                      # pas d'embedding : composante retiree, pas un 0 injuste


def test_add_books_updates_existing_and_keeps_embedding(engine):
    before = engine.with_embeddings
    out = engine.add_books([{"book_id": HUNGER_GAMES, "title": "The Hunger Games", "genres": ["dystopia"]}])
    assert out["updated"] == 1 and engine.size == 9274 and engine.with_embeddings == before


def test_similar_excludes_itself_and_finds_series(engine):
    sims = engine.similar(HUNGER_GAMES, 5)
    assert HUNGER_GAMES not in [s.book_id for s in sims]
    assert CATCHING_FIRE in [s.book_id for s in sims]


def test_weights_are_normalised_and_validated():
    from app.config import Settings
    assert sum(Settings(w_content=9, w_embedding=7, w_popularity=4).weights) == pytest.approx(1.0)
    with pytest.raises(ValueError):
        Settings(w_content=0, w_embedding=0, w_popularity=0)
    with pytest.raises(ValueError):
        Settings(w_content=-1)
