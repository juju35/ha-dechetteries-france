"""The schedule, the search and the copy of the directory kept in memory."""

from datetime import date, datetime

import pytest

from custom_components.dechetteries_france import data
from custom_components.dechetteries_france.data import PARIS, describe, directory, schedule, select, status, week

NOW = datetime(2026, 1, 5, 10, tzinfo=PARIS)
URL = f"{data.SOURCE}decheteries.json"
ROW = {"id": 1, "title": "Centre", "cp": "35000", "dep": "35", "cats": ["bois", "verre"], "oh": "Mo-Sa 09:00-12:00"}


@pytest.mark.parametrize(
    ("expression", "expected"),
    [
        ("Mo 09:00-11:00", "open"),
        ("Mo 09:00-10:00", "closed"),
        ("Mo 10:00-12:00", "open"),
        ("24/7", "open"),
        (None, None),
        ("INVALID", None),
    ],
)
def test_schedule(expression, expected) -> None:
    assert status(schedule({"oh": expression}), NOW) == expected


def test_holiday() -> None:
    assert status(schedule({"oh": "Mo-Su 09:00-11:00; PH off"}), NOW.replace(day=1)) == "closed"


def test_overseas_is_unknown() -> None:
    assert schedule({"oh": "24/7", "dep": "974"}) is None


def test_week() -> None:
    days = week(schedule({"oh": "Mo 09:00-12:00,14:00-18:00; Tu 00:00-24:00"}), date(2026, 1, 5))
    assert [day["hours"] for day in days[:3]] == [["09:00–12:00", "14:00–18:00"], ["00:00–24:00"], []]
    assert [days[0]["day"], days[-1]["day"]] == ["2026-01-05", "2026-01-11"]


def test_search() -> None:
    places = {"1": ROW, "2": {**ROW, "title": "Autre", "cats": ["bois"]}, "3": {**ROW, "cp": None}}
    assert list(select(places, "35", [])) == ["2", "1"]
    assert select(places, "35000", ["bois", "verre"]) == {"1": "Centre · 35000"}
    assert not select(places, "29", [])


def test_describe() -> None:
    shown = describe({**ROW, "addr": 12, "ville": "Rennes", "phone": "02", "pro": "x"}, NOW)
    assert shown["status"] == "open"
    assert shown["next_change"] == "2026-01-05T12:00:00+01:00"
    assert shown["address"] == "12, Rennes"
    assert shown["professional_access"] is None
    bare = describe({"title": "Centre"}, NOW)
    assert bare["status"] is None
    assert bare["week"] is None
    assert bare["materials"] == []


async def test_the_copy_before_is_kept(hass, aioclient_mock) -> None:
    """A site that does not answer once the day is over erases nothing, and is not asked at every update."""
    aioclient_mock.get(URL, json={"items": [ROW, None, {"id": 2}]})
    assert list(await directory(hass)) == ["1"]
    await directory(hass)
    assert aioclient_mock.call_count == 1

    hass.data[data.DATA_DIRECTORY].next_read = 0
    aioclient_mock.clear_requests()
    aioclient_mock.get(URL, status=503)
    assert list(await directory(hass)) == ["1"]
    assert list(await directory(hass)) == ["1"]
    assert aioclient_mock.call_count == 1


@pytest.mark.parametrize("answer", [{"status": 503}, {"text": "<html>"}, {"json": {"items": []}}, {"json": []}])
async def test_no_copy(hass, aioclient_mock, answer) -> None:
    aioclient_mock.get(URL, **answer)
    for _ in range(2):
        with pytest.raises(data.DirectoryError):
            await directory(hass)
    assert aioclient_mock.call_count == 1


async def test_too_large(hass, aioclient_mock, monkeypatch) -> None:
    monkeypatch.setattr(data, "MAX_BYTES", 10)
    aioclient_mock.get(URL, json={"items": [ROW]})
    with pytest.raises(data.DirectoryError):
        await directory(hass)
