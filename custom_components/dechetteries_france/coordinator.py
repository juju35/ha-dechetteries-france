"""One place, its schedule read again every minute. The directory itself is downloaded once a day for all."""

from __future__ import annotations

import logging
from datetime import datetime, timedelta
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed

from .const import CONF_PLACE, DOMAIN
from .data import PARIS, DirectoryError, describe, directory

_LOGGER = logging.getLogger(__name__)

type PlaceConfigEntry = ConfigEntry[PlaceCoordinator]


class PlaceCoordinator(DataUpdateCoordinator[dict[str, Any]]):
    """What is known of a place now."""

    config_entry: PlaceConfigEntry

    def __init__(self, hass: HomeAssistant, entry: PlaceConfigEntry) -> None:
        super().__init__(
            hass,
            _LOGGER,
            config_entry=entry,
            name=DOMAIN,
            update_interval=timedelta(minutes=1),
            always_update=False,
        )

    async def _async_update_data(self) -> dict[str, Any]:
        try:
            row = (await directory(self.hass)).get(self.config_entry.data[CONF_PLACE])
        except DirectoryError as err:
            raise UpdateFailed(str(err)) from err
        if row is None:
            raise UpdateFailed("This place is no longer in the directory")
        return describe(row, datetime.now(PARIS))
