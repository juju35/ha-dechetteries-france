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

# Recycling Centres France

Search by French postal code or department. Optionally require a material and filter by scheduled opening now. Select one location per entry. The sensor checks the listed schedule every 15 minutes. Its attributes include materials, the listed professional access flag, phone and the operator website when supplied. Confirm local admission rules and temporary closures directly with the operator. Missing or unsupported schedules give an unknown status. Opening calculations currently cover metropolitan France only.

The integration downloads a shared [national directory](https://dechetterie-horaires.fr/donnees/) at most once per day on successful updates. Search criteria stay local. Opening times are evaluated in Europe/Paris with French holidays where the schedule specifies them.

Data © contributeurs OpenStreetMap ; ADEME – SINOE® ; ADEME – Que faire de mes objets et déchets. [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The data is fetched at runtime and is not included in the repository.

## Installation

After release, add this repository to HACS as a custom integration, install and restart Home Assistant. For manual installation copy the integration folder under `custom_components` and restart. In Settings → Devices & services add **Recycling Centres France** and select a location. Repeat for another location.

## Dashboard

The integration registers the dashboard module automatically. Select the sensor in the visual editor. Override the title or disable the illustration if needed.

```yaml
type: custom:dechetteries-france-card
entity: sensor.centre
```

For the compact view use `custom:dechetteries-france-mini-card`. Press + to show details. Mock data below illustrates the layout only.

| Light | Dark |
| --- | --- |
| ![Full](screenshots/card.png) | ![Full dark](screenshots/card-dark.png) |
| ![Mini](screenshots/mini.png) | ![Mini dark](screenshots/mini-dark.png) |

[Issues](https://github.com/juju35/ha-dechetteries-france/issues) · [Discussions](https://github.com/juju35/homeassistant-projects/discussions) · [Support the project](https://buymeacoffee.com/julienstep9) · [MIT](LICENSE)
