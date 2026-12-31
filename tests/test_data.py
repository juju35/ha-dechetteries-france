"""Schedule and selection tests."""

from datetime import datetime

import pytest

from custom_components.dechetteries_france.data import PARIS, select, status

NOW = datetime(2026, 1, 5, 10, tzinfo=PARIS)


@pytest.mark.parametrize(
    ("expression", "expected"),
    [
        ("Mo 09:00-11:00", "open"),
        ("Mo 09:00-10:00", "closed"),
        ("Mo 10:00-12:00", "open"),
        (None, None),
        ("INVALID", None),
    ],
)
def test_schedule(expression, expected):
    assert status({"oh": expression}, NOW) == expected


def test_holiday():
    assert status({"oh": "Mo-Su 09:00-11:00; PH off"}, NOW.replace(day=1)) == "closed"


def test_filters():
    row = {"cp": "44000", "title": "Test", "dep": "44", "cats": ["bois"], "oh": "24/7"}
    sites = {"1": row, "2": {**row, "oh": None}}
    assert set(select(sites, "44", "bois", True, NOW)) == {"1"}
    assert len(select(sites, "44000", "", False, NOW)) == 2
    assert not select(sites, "44", "verre", False, NOW)
    assert not select(sites, "29", "", False, NOW)
