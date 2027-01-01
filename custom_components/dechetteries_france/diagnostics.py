"""Diagnostics: the schedule and the state of the directory, never the place."""

from __future__ import annotations

from time import monotonic
from typing import Any

from homeassistant.core import HomeAssistant

from .const import VERSION
from .coordinator import PlaceConfigEntry
from .data import DATA_DIRECTORY

SHOWN = ("status", "next_change", "week", "hours", "materials", "professional_access")


async def async_get_config_entry_diagnostics(hass: HomeAssistant, entry: PlaceConfigEntry) -> dict[str, Any]:
    coordinator = entry.runtime_data
    kept = hass.data[DATA_DIRECTORY]
    error = coordinator.last_exception
    return {
        "version": VERSION,
        "last_update_success": coordinator.last_update_success,
        "last_error": type(error).__name__ if error else None,
        "directory": {"places": len(kept.places), "next_read_in": round(kept.next_read - monotonic())},
        "data": {key: coordinator.data[key] for key in SHOWN},
    }
