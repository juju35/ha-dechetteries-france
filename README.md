# ha-dechetteries-france

<!-- ha-marketplace:exclude-start -->
[![Marketplace](https://img.shields.io/badge/Marketplace-Custom-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![HACS Validation](https://github.com/juju35/ha-dechetteries-france/actions/workflows/hacs.yml/badge.svg)](https://github.com/juju35/ha-dechetteries-france/actions/workflows/hacs.yml)
[![Validate](https://github.com/juju35/ha-dechetteries-france/actions/workflows/validate.yml/badge.svg)](https://github.com/juju35/ha-dechetteries-france/actions/workflows/validate.yml)
[![Lint](https://github.com/juju35/ha-dechetteries-france/actions/workflows/lint.yml/badge.svg)](https://github.com/juju35/ha-dechetteries-france/actions/workflows/lint.yml)
[![Release](https://img.shields.io/github/v/release/juju35/ha-dechetteries-france)](https://github.com/juju35/ha-dechetteries-france/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/juju35/ha-dechetteries-france/blob/main/LICENSE)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/julienstep9)
<!-- ha-marketplace:exclude-end -->

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-dechetteries-france/main/custom_components/dechetteries_france/brand/icon.png" alt="Recycling Centres France" width="120"></p>

<p align="center"><a href="https://buymeacoffee.com/julienstep9">Buy me a coffee</a> · <a href="https://github.com/juju35/ha-dechetteries-france">Star on GitHub</a></p>

Search by French postal code or department. Optionally require a material and filter by scheduled opening now. Select one location per entry. The sensor checks the listed schedule every 15 minutes. Its attributes include materials, the listed professional access flag, phone and the operator website when supplied. Confirm local admission rules and temporary closures directly with the operator. Missing or unsupported schedules give an unknown status. Opening calculations currently cover metropolitan France only.

The integration downloads a shared [national directory](https://dechetterie-horaires.fr/donnees/) at most once per day on successful updates. Search criteria stay local. Opening times are evaluated in Europe/Paris with French holidays where the schedule specifies them.

Data © contributeurs OpenStreetMap ; ADEME – SINOE® ; ADEME – Que faire de mes objets et déchets. [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The data is fetched at runtime and is not included in the repository.

<!-- ha-marketplace:exclude-start -->
## Installation

[![Add to the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-dechetteries-france&category=integration)

After the first release, open **Settings → Marketplace → Custom repositories** and add `https://github.com/juju35/ha-dechetteries-france` as **integration**. Install **Recycling Centres France** and restart Home Assistant.

### Manual installation

Copy the integration folder under `custom_components` and restart.

<!-- ha-marketplace:exclude-end -->

## Configuration

In Settings → Devices & services add **Recycling Centres France** and select a location. Repeat for another location.

## Dashboard

The integration registers the dashboard module automatically. Select the sensor in the visual editor. Override the title or disable the illustration if needed.

```yaml
type: custom:dechetteries-france-card
entity: sensor.centre
```

For the compact view use `custom:dechetteries-france-mini-card`. Press + to show details. Mock data below illustrates the layout only.

| Light | Dark |
| --- | --- |
| ![Full](https://raw.githubusercontent.com/juju35/ha-dechetteries-france/main/screenshots/card.png) | ![Full dark](https://raw.githubusercontent.com/juju35/ha-dechetteries-france/main/screenshots/card-dark.png) |
| ![Mini](https://raw.githubusercontent.com/juju35/ha-dechetteries-france/main/screenshots/mini.png) | ![Mini dark](https://raw.githubusercontent.com/juju35/ha-dechetteries-france/main/screenshots/mini-dark.png) |

## Development

Enable debug logging temporarily in configuration.yaml and remove it after troubleshooting.

```yaml
logger:
  logs:
    custom_components.dechetteries_france: debug
```

Install `requirements_test.txt`, run `pytest` and `node --test test/*.test.mjs`. Generate mock captures with `python scripts/screenshots.py`.

[Report a problem](https://github.com/juju35/ha-dechetteries-france/issues) · [Discussions](https://github.com/juju35/homeassistant-projects/discussions)

## Translations

Home Assistant loads translations for setup and sensor states in 22 languages. Published names and source data retain their original wording.

| Language | Code |
|---|---|
| Français | `fr` |
| English | `en` |
| Deutsch | `de` |
| Español | `es` |
| Italiano | `it` |
| Nederlands | `nl` |
| Português (Portugal) | `pt` |
| Polski | `pl` |
| Serbian (Cyrillic) | `sr` |
| Serbian (Latin) | `sr-Latn` |
| Romanian | `ro` |
| Danish | `da` |
| Swedish | `sv` |
| Bulgarian | `bg` |
| Russian | `ru` |
| Ukrainian | `uk` |
| Hungarian | `hu` |
| Slovak | `sk` |
| Czech | `cs` |
| Slovenian | `sl` |
| Latvian | `lv` |
| Greek | `el` |

Contributions for additional languages are welcome!

## License

[MIT](https://github.com/juju35/ha-dechetteries-france/blob/main/LICENSE)

## Support

If you find this project useful, you can support its development:

<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="50"></a>
