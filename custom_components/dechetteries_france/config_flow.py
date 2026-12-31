"""Select a site using local filters."""

from datetime import datetime

import voluptuous as vol
from homeassistant import config_entries

from .const import DOMAIN
from .data import PARIS, directory, select


class LocalConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def async_step_user(self, user_input=None):
        errors = {}
        if user_input:
            places = await directory(self.hass)
            self.options = await self.hass.async_add_executor_job(
                select,
                places,
                user_input["area"].strip().upper(),
                user_input.get("material", "").strip().lower(),
                user_input.get("open_now", False),
                datetime.now(PARIS),
            )
            if self.options:
                return await self.async_step_location()
            errors["base"] = "empty" if places else "cannot_connect"
        return self.async_show_form(
            step_id="user",
            errors=errors,
            data_schema=vol.Schema(
                {
                    vol.Required("area"): str,
                    vol.Optional("material"): str,
                    vol.Optional("open_now", default=False): bool,
                }
            ),
        )

    async def async_step_location(self, user_input=None):
        if user_input:
            code = user_input["place"]
            await self.async_set_unique_id(code)
            self._abort_if_unique_id_configured()
            return self.async_create_entry(title=self.options[code], data={"place": code})
        return self.async_show_form(
            step_id="location", data_schema=vol.Schema({vol.Required("place"): vol.In(self.options)})
        )
