"""One shared national directory, queried locally."""

from __future__ import annotations

import asyncio
import json
import logging
from dataclasses import dataclass, field
from datetime import date, datetime, time, timedelta
from functools import lru_cache
from time import monotonic
from typing import Any
from zoneinfo import ZoneInfo

from aiohttp import ClientError
from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.util.hass_dict import HassKey
from opening_hours import OpeningHours, ParserError

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

SOURCE = "https://dechetterie-horaires.fr/donnees/"
OPTIONS = ["open", "closed"]
PARIS = ZoneInfo("Europe/Paris")
MAX_BYTES = 10_000_000
KEPT = 86_400
RETRY = 300
# With an older copy at hand, there is no hurry to ask again.
RETRY_WITH_COPY = 3_600


class DirectoryError(Exception):
    """The directory cannot be read, and no earlier copy is known."""


@dataclass
class Directory:
    """The last directory read, kept when the site does not answer."""

    places: dict[str, dict[str, Any]] = field(default_factory=dict)
    next_read: float = 0
    lock: asyncio.Lock = field(default_factory=asyncio.Lock)


DATA_DIRECTORY: HassKey[Directory] = HassKey(DOMAIN)


def decode(raw: bytes | bytearray) -> dict[str, dict[str, Any]]:
    return {
        str(row["id"]): row
        for row in json.loads(raw)["items"]
        if isinstance(row, dict) and row.get("id") and row.get("title")
    }


async def _download(hass: HomeAssistant) -> dict[str, dict[str, Any]]:
    raw = bytearray()
    try:
        async with asyncio.timeout(25):
            session = async_get_clientsession(hass)
            async with await session.get(f"{SOURCE}decheteries.json", allow_redirects=False) as response:
                if response.status != 200:
                    raise DirectoryError(f"HTTP {response.status}")
                async for part in response.content.iter_chunked(65_536):
                    raw.extend(part)
                    if len(raw) > MAX_BYTES:
                        raise DirectoryError("The directory is too large")
        places = await hass.async_add_executor_job(decode, raw)
    except (ClientError, TimeoutError, KeyError, ValueError, TypeError, RecursionError) as err:
        raise DirectoryError(type(err).__name__) from err
    if not places:
        raise DirectoryError("The directory is empty")
    return places


async def directory(hass: HomeAssistant) -> dict[str, dict[str, Any]]:
    """The places by id: read once a day, and the copy before when the site does not answer."""
    kept = hass.data.setdefault(DATA_DIRECTORY, Directory())
    async with kept.lock:
        if monotonic() >= kept.next_read or not kept.places:
            if not kept.places and monotonic() < kept.next_read:
                raise DirectoryError("The site did not answer")
            try:
                kept.places = await _download(hass)
                kept.next_read = monotonic() + KEPT
            except DirectoryError as err:
                kept.next_read = monotonic() + (RETRY_WITH_COPY if kept.places else RETRY)
                if not kept.places:
                    raise
                _LOGGER.warning("The directory could not be read again (%s): the copy before is kept", err)
        return kept.places


@lru_cache(maxsize=256)
def _schedule(expression: str) -> OpeningHours | None:
    try:
        return OpeningHours(expression, timezone=PARIS, country="FR")
    except (ParserError, ValueError, TypeError, SyntaxError, OverflowError):
        return None


def schedule(row: dict[str, Any]) -> OpeningHours | None:
    """The listed schedule; none overseas, where neither the time nor the holidays are those of Paris."""
    if not row.get("oh") or str(row.get("dep", "")).startswith(("97", "98")):
        return None
    return _schedule(str(row["oh"]))


def status(hours: OpeningHours | None, now: datetime) -> str | None:
    if hours is None or hours.is_unknown(now):
        return None
    return "open" if hours.is_open(now) else "closed"


def week(hours: OpeningHours, first: date) -> list[dict[str, Any]]:
    """Today and the six days after, with the times of each."""
    days = []
    for offset in range(7):
        day = first + timedelta(days=offset)
        start, end = (datetime.combine(d, time(), PARIS) for d in (day, day + timedelta(days=1)))
        times = [
            f"{opens:%H:%M}–{'24:00' if closes is None or closes >= end else f'{closes:%H:%M}'}"
            for opens, closes, state, _ in hours.intervals(start, end)
            if str(state) == "open"
        ]
        days.append({"day": day.isoformat(), "hours": times})
    return days


def materials(row: dict[str, Any]) -> list[str]:
    cats = row.get("cats")
    return [str(cat) for cat in cats] if isinstance(cats, list) else []


def select(places: dict[str, dict[str, Any]], area: str, wanted: list[str]) -> dict[str, str]:
    """The places of a postal code or a department that take every wanted material, by postal code then name."""
    found = {
        key: (str(row["cp"]), str(row["title"]))
        for key, row in places.items()
        if row.get("cp") and area in (row["cp"], row.get("dep")) and set(wanted) <= set(materials(row))
    }
    return {key: f"{title} · {code}" for key, (code, title) in sorted(found.items(), key=lambda item: item[1])}


def describe(row: dict[str, Any], now: datetime) -> dict[str, Any]:
    """What the sensor shows of a place. What the directory does not give stays null."""
    hours = schedule(row)
    change = hours.next_change(now) if hours else None
    address = ", ".join(str(row[key]) for key in ("addr", "ville") if row.get(key))
    return {
        "status": status(hours, now),
        "next_change": change.isoformat() if change else None,
        "week": week(hours, now.date()) if hours else None,
        "hours": row.get("oh_text") or row.get("oh"),
        "address": address or None,
        "materials": materials(row),
        "professional_access": row["pro"] if isinstance(row.get("pro"), bool) else None,
        "phone": row.get("phone"),
        "website": row.get("website"),
    }
