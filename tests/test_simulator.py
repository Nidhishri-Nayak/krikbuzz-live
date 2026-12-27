"""
Unit tests for cricket simulator logic.
No database or network required.
"""
import pytest
from app.services.simulator import (
    InningsState,
    _random_delivery,
    _deterministic_delivery,
    _fallback_commentary,
    BATSMEN_POOL,
    BOWLING_2,
    MAX_WICKETS,
    OVERS,
)
from app.services.predictions import _runs_to_bucket, _adjacent


# ─── Delivery generation ──────────────────────────────────────────────────────
def test_random_delivery_valid_structure():
    for _ in range(100):
        d = _random_delivery()
        assert "runs_off_bat" in d
        assert "is_legal" in d
        assert "is_wicket" in d
        assert d["runs_off_bat"] in range(0, 7)


def test_deterministic_deliveries():
    wide = _deterministic_delivery("wide")
    assert wide["extra_type"] == "wide"
    assert wide["is_legal"] is False

    noball = _deterministic_delivery("noball")
    assert noball["extra_type"] == "noball"
    assert noball["is_legal"] is False

    wicket = _deterministic_delivery("wicket")
    assert wicket["is_wicket"] is True
    assert wicket["is_legal"] is True

    four = _deterministic_delivery("four")
    assert four["runs_off_bat"] == 4


# ─── Innings state ────────────────────────────────────────────────────────────
def test_innings_state_initial():
    state = InningsState(1, BATSMEN_POOL, BOWLING_2)
    assert state.total_runs == 0
    assert state.total_wickets == 0
    assert state.legal_balls == 0
    assert state.over == 0


def test_innings_legal_ball_counts():
    state = InningsState(1, BATSMEN_POOL, BOWLING_2)
    for _ in range(6):
        d = _deterministic_delivery("dot")
        state.apply_delivery(d)
    assert state.legal_balls == 6
    assert state.over == 1
    assert state.ball_in_over == 0


def test_wide_does_not_count_as_legal():
    state = InningsState(1, BATSMEN_POOL, BOWLING_2)
    wide = _deterministic_delivery("wide")
    state.apply_delivery(wide)
    assert state.legal_balls == 0
    assert state.extras == 1
    assert state.total_runs == 1


def test_noball_does_not_count_as_legal():
    state = InningsState(1, BATSMEN_POOL, BOWLING_2)
    nb = _deterministic_delivery("noball")
    state.apply_delivery(nb)
    assert state.legal_balls == 0
    assert state.extras == 1


def test_wicket_advances_batsman():
    state = InningsState(1, BATSMEN_POOL, BOWLING_2)
    initial_striker = state.on_strike
    d = _deterministic_delivery("wicket")
    result = state.apply_delivery(d)
    assert state.total_wickets == 1
    assert state.on_strike != initial_striker
    assert result["is_wicket"] is True


def test_innings_complete_after_10_wickets():
    state = InningsState(1, BATSMEN_POOL + ["P11", "P12"], BOWLING_2)
    for i in range(MAX_WICKETS):
        d = _deterministic_delivery("wicket")
        state.apply_delivery(d)
        if state.is_complete:
            break
    assert state.is_complete


def test_innings_complete_after_20_overs():
    state = InningsState(1, BATSMEN_POOL, BOWLING_2)
    for _ in range(OVERS * 6):
        d = _deterministic_delivery("dot")
        state.apply_delivery(d)
        if state.is_complete:
            break
    assert state.is_complete


def test_score_accumulates():
    state = InningsState(1, BATSMEN_POOL, BOWLING_2)
    state.apply_delivery(_deterministic_delivery("four"))
    state.apply_delivery(_deterministic_delivery("six"))
    assert state.total_runs == 10


def test_run_rate_calculation():
    state = InningsState(1, BATSMEN_POOL, BOWLING_2)
    for _ in range(6):
        state.apply_delivery({"runs_off_bat": 2, "extras": 0, "extra_type": None,
                               "is_wicket": False, "is_legal": True})
    assert state.over == 1
    assert state.run_rate == pytest.approx(12.0, rel=0.01)


# ─── Commentary fallback ──────────────────────────────────────────────────────
def test_fallback_commentary_wicket():
    d = {"is_wicket": True, "wicket_type": "bowled", "dismissed_batsman": "Rohit Sharma"}
    text = _fallback_commentary(d)
    assert "OUT" in text or "bowled" in text.lower()


def test_fallback_commentary_six():
    d = {"runs_off_bat": 6, "extras": 0, "extra_type": None, "is_wicket": False}
    text = _fallback_commentary(d)
    assert "SIX" in text or "6" in text


def test_fallback_commentary_wide():
    d = {"runs_off_bat": 0, "extras": 1, "extra_type": "wide", "is_wicket": False}
    text = _fallback_commentary(d)
    assert "wide" in text.lower() or "Wide" in text


# ─── Prediction scoring ───────────────────────────────────────────────────────
def test_bucket_classification():
    assert _runs_to_bucket(0) == "0-5"
    assert _runs_to_bucket(5) == "0-5"
    assert _runs_to_bucket(6) == "6-10"
    assert _runs_to_bucket(10) == "6-10"
    assert _runs_to_bucket(11) == "11+"
    assert _runs_to_bucket(25) == "11+"


def test_adjacent_buckets():
    assert _adjacent("0-5", "6-10") is True
    assert _adjacent("6-10", "11+") is True
    assert _adjacent("0-5", "11+") is False
    assert _adjacent("6-10", "6-10") is False
