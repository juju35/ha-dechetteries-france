"""One shared national directory, queried locally."""

import asyncio
import json
from datetime import datetime
from time import monotonic
from zoneinfo import ZoneInfo

from aiohttp import ClientError
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from opening_hours import OpeningHours, ParserError

from .const import DOMAIN

SOURCE = "https://dechetterie-horaires.fr/donnees/"
OPTIONS = ["open", "closed"]
PARIS = ZoneInfo("Europe/Paris")


def decode(raw):
    payload = json.loads(raw)
    return {
        str(row["id"]): row for row in payload["items"] if isinstance(row, dict) and row.get("id") and row.get("title")
    }


async def directory(hass):
    cache = hass.data.setdefault(DOMAIN, {"lock": asyncio.Lock()})
    async with cache["lock"]:
        if cache.get("until", 0) > monotonic():
            return cache.get("places", {})
        cache.update(until=monotonic() + 300, places={})
        try:
            async with (
                asyncio.timeout(25),
                async_get_clientsession(hass).get(SOURCE + "decheteries.json", allow_redirects=False) as response,
            ):
                if response.status != 200:
                    return {}
                raw = bytearray()
                async for part in response.content.iter_chunked(65536):
                    raw.extend(part)
                    if len(raw) > 10000000:
                        return {}
                places = await hass.async_add_executor_job(decode, raw)
        except (ClientError, TimeoutError, KeyError, ValueError, TypeError, RecursionError):
            return {}
        if places:
            cache.update(places=places, until=monotonic() + 86400)
        return places


def status(row, now):
    if not row.get("oh") or str(row.get("dep", "")).startswith(("97", "98")):
        return None
    try:
        hours = OpeningHours(row["oh"], timezone=PARIS, country="FR")
        if not hours.is_unknown(now):
            return "open" if hours.is_open(now) else "closed"
    except (ParserError, ValueError, TypeError, SyntaxError, OverflowError):
        return None
    return None


def select(places, area, material, opened, now):
    return {
        key: row["title"] + " · " + row["cp"]
        for key, row in places.items()
        if area in (row.get("cp"), row.get("dep"))
        and row.get("cp")
        and (not material or material in (row.get("cats") or []))
        and (not opened or status(row, now) == "open")
    }


async def read(hass, code):
    row = (await directory(hass)).get(code, {})
    return status(row, datetime.now(PARIS)), {
        "source": SOURCE,
        "address": ", ".join(filter(None, [row.get("addr"), row.get("ville")])),
        "materials": " · ".join(row.get("cats") or []),
        "hours": row.get("oh") or row.get("oh_text"),
        "professional_access": row.get("pro"),
        "access": row.get("phone"),
        "website": row.get("website"),
    }
