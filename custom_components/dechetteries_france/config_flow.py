"""Choose a recycling centre by area and accepted waste."""

from __future__ import annotations

import re
from typing import Any

import voluptuous as vol
from homeassistant.config_entries import ConfigFlow, ConfigFlowResult
from homeassistant.helpers.selector import (
    SelectOptionDict,
    SelectSelector,
    SelectSelectorConfig,
    SelectSelectorMode,
)

from .const import CONF_PLACE, DOMAIN
from .data import DirectoryError, directory, materials, select

CONF_AREA = "area"
CONF_MATERIAL = "material"
AREA = re.compile(r"\d{5}|\d{2,3}|2[AB]")


class PlaceConfigFlow(ConfigFlow, domain=DOMAIN):
    VERSION = 1

    _found: dict[str, str]

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        try:
            places = await directory(self.hass)
        except DirectoryError:
            return self.async_abort(reason="cannot_connect")
        errors = {}
        if user_input is not None:
            area = user_input[CONF_AREA].replace(" ", "").upper().zfill(2)
            if not AREA.fullmatch(area):
                errors[CONF_AREA] = "invalid_area"
            else:
                self._found = select(places, area, user_input.get(CONF_MATERIAL, []))
                if self._found:
                    return await self.async_step_location()
                errors["base"] = "empty"
        known = sorted({material for row in places.values() for material in materials(row)})
        schema = vol.Schema(
            {
                vol.Required(CONF_AREA): str,
                vol.Optional(CONF_MATERIAL): SelectSelector(
                    SelectSelectorConfig(
                        options=known, multiple=True, mode=SelectSelectorMode.DROPDOWN, translation_key="material"
                    )
                ),
            }
        )
        return self.async_show_form(
            step_id="user", errors=errors, data_schema=self.add_suggested_values_to_schema(schema, user_input)
        )

    async def async_step_location(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            code = user_input[CONF_PLACE]
            await self.async_set_unique_id(code)
            self._abort_if_unique_id_configured()
            title = self._found[code].rsplit(" · ", 1)[0]
            return self.async_create_entry(title=title, data={CONF_PLACE: code})
        options = [SelectOptionDict(value=key, label=label) for key, label in self._found.items()]
        return self.async_show_form(
            step_id="location",
            data_schema=vol.Schema(
                {
                    vol.Required(CONF_PLACE): SelectSelector(
                        SelectSelectorConfig(options=options, mode=SelectSelectorMode.DROPDOWN)
                    )
                }
            ),
        )
