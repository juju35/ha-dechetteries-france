"""Config flow, sensor and diagnostics, with the site mocked."""

import json
from unittest.mock import patch

import pytest
from homeassistant.config_entries import SOURCE_USER, ConfigEntryState
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.helpers import device_registry as dr
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.dechetteries_france.const import DOMAIN
from custom_components.dechetteries_france.data import SOURCE
from custom_components.dechetteries_france.diagnostics import async_get_config_entry_diagnostics

URL = f"{SOURCE}decheteries.json"
ROW = {"id": 7, "title": "Centre", "cp": "01000", "dep": "01", "cats": ["bois"], "oh": "24/7", "ville": "Bourg"}


@pytest.fixture(autouse=True)
def frontend():
    """The card is not served here."""
    with (
        patch(f"custom_components.{DOMAIN}.async_setup_frontend"),
        patch(f"custom_components.{DOMAIN}.async_register_resource"),
        patch(f"custom_components.{DOMAIN}.async_remove_resource"),
    ):
        yield


async def _start(hass):
    return await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})


async def _setup(hass, code="7", state=ConfigEntryState.LOADED) -> MockConfigEntry:
    entry = MockConfigEntry(domain=DOMAIN, title="Centre", data={"place": code}, unique_id=code)
    entry.add_to_hass(hass)
    await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    assert entry.state is state
    return entry


async def test_flow(hass, aioclient_mock) -> None:
    aioclient_mock.get(URL, json={"items": [ROW]})
    flow = (await _start(hass))["flow_id"]
    configure = hass.config_entries.flow.async_configure
    result = await configure(flow, {"area": "Rennes"})
    assert result["errors"] == {"area": "invalid_area"}
    result = await configure(flow, {"area": "35"})
    assert result["errors"] == {"base": "empty"}
    # The number of a department is read without its zero too.
    result = await configure(flow, {"area": "1", "material": ["bois"]})
    assert result["step_id"] == "location"
    result = await configure(flow, {"place": "7"})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert (result["title"], result["data"]) == ("Centre", {"place": "7"})

    flow = (await _start(hass))["flow_id"]
    await configure(flow, {"area": "01000"})
    result = await configure(flow, {"place": "7"})
    assert result["reason"] == "already_configured"


async def test_flow_without_directory(hass, aioclient_mock) -> None:
    aioclient_mock.get(URL, status=500)
    result = await _start(hass)
    assert result["type"] is FlowResultType.ABORT
    assert result["reason"] == "cannot_connect"


async def test_sensor(hass, aioclient_mock) -> None:
    aioclient_mock.get(URL, json={"items": [ROW]})
    entry = await _setup(hass)
    state = hass.states.get("sensor.centre")
    assert state.state == "open"
    assert state.attributes["address"] == "Bourg"
    assert state.attributes["source"] == SOURCE
    devices = dr.async_entries_for_config_entry(dr.async_get(hass), entry.entry_id)
    assert [device.name for device in devices] == ["Centre"]

    diagnostics = await async_get_config_entry_diagnostics(hass, entry)
    assert diagnostics["directory"]["places"] == 1
    assert "Bourg" not in json.dumps(diagnostics)
    assert await hass.config_entries.async_unload(entry.entry_id)
    await hass.config_entries.async_remove(entry.entry_id)


async def test_place_gone_or_site_down(hass, aioclient_mock) -> None:
    aioclient_mock.get(URL, json={"items": [ROW]})
    await _setup(hass, "8", ConfigEntryState.SETUP_RETRY)
