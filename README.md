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

<p align="center">💛 <b>Free and open source.</b> Support my work with a coffee or a <a href="https://github.com/juju35/ha-dechetteries-france">star on GitHub ⭐</a><br>
<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="36"></a></p>

Is the recycling centre open, until when, and does it take what you want to drop off? The French recycling centres in Home Assistant, from the [national directory](https://dechetterie-horaires.fr/donnees/), with Lovelace cards included.

[![Open your Home Assistant instance and open a repository inside the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-dechetteries-france&category=integration)

| Card | Type | What it shows |
|---|---|---|
| [Recycling Centre](#recycling-centre) | `custom:dechetteries-france-card` | Open or closed, the times of the next seven days, the accepted waste and the address |
| [Recycling Centre Mini](#recycling-centre-mini) | `custom:dechetteries-france-mini-card` | The illustrated header, with a zoom to the full card |

| Recycling Centre | Recycling Centre Mini |
|---|---|
| <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juju35/ha-dechetteries-france/main/screenshots/card-dark.png"><img src="https://raw.githubusercontent.com/juju35/ha-dechetteries-france/main/screenshots/card.png" alt="Recycling Centre card" width="400"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juju35/ha-dechetteries-france/main/screenshots/mini-dark.png"><img src="https://raw.githubusercontent.com/juju35/ha-dechetteries-france/main/screenshots/mini.png" alt="Recycling Centre Mini card" width="380"></picture> |

## Features

- **Open or closed now**, checked every minute against the listed schedule, French holidays included, with the time of the next change
- **The times of the next seven days**, in clear
- **Accepted waste**, address, phone, website and access for professionals, when they are listed
- **Search by postal code or department**, and by waste to drop off
- **Several centres**: one device per centre, one download a day for all of them
- **Diagnostics without the place**
- **Full and mini cards**, shipped with the integration and added to the dashboards by themselves, with a visual editor
- French, English, German, Spanish, Italian, Dutch, European Portuguese, Polish, Serbian (Cyrillic and Latin), Romanian, Danish, Swedish, Bulgarian, Russian, Ukrainian, Hungarian, Slovak, Czech, Slovenian, Latvian and Greek

### Recycling Centre

- **A header that follows the state**: the gate, the counter and the sign are open or closed like the centre
- The state and its next change, the week, the accepted waste, then the address, the phone and the website

### Recycling Centre Mini

- The same header, alone
- A button unfolds the full card, and folds it back, as does a click anywhere else

> [!NOTE]
> The schedule is the listed one: exceptional closures and local admission rules are to be checked with the operator. Without a readable schedule, the state is unknown. Overseas, the schedule is not evaluated.

## Prerequisites

- Home Assistant 2025.8.0 or newer
- Outbound access to `dechetterie-horaires.fr`
- A recycling centre in France

<!-- ha-marketplace:exclude-start -->
## Installation

### Via the Marketplace (recommended)

Click the button below to add the repository directly:

[![Add to the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-dechetteries-france&category=integration)

Then click **Install** and restart Home Assistant.

Or manually:

1. Open **Settings → Marketplace → Add from link** (top right; this needs a GitHub account connected)
2. Add `https://github.com/juju35/ha-dechetteries-france` — Type: **Integration**
3. Open **Recycling Centres France** and click **Install**
4. Restart Home Assistant

The cards are part of the integration: refresh the browser after the restart.

### Manual

1. Download `dechetteries_france.zip` from the [latest release](https://github.com/juju35/ha-dechetteries-france/releases/latest)
2. Extract it into `/config/custom_components/dechetteries_france/`
3. Restart Home Assistant
<!-- ha-marketplace:exclude-end -->

## Configuration

Go to **Settings → Devices & services → Add integration** and search for **Recycling Centres France**. Enter a postal code or a department, and the waste to drop off if you wish, then choose the centre. Add the integration again for another one.

### Sensor

One sensor per centre says whether it is open. Its attributes:

| Attribute | Content |
|---|---|
| `next_change` | When it opens or closes next |
| `week` | The times of today and the six days after |
| `hours` | The schedule as listed |
| `materials` | The accepted waste |
| `address`, `phone`, `website`, `professional_access` | When they are listed |

### Cards

Add the card from the card picker and choose the sensor in the visual editor. In YAML:

```yaml
type: custom:dechetteries-france-card
entity: sensor.centre
```

```yaml
type: custom:dechetteries-france-mini-card
entity: sensor.centre
```

### Options reference

| Option | Card | Default | Description |
|---|---|---|---|
| `entity` | both | | The sensor of the centre |
| `title` | both | name of the centre | Card title |
| `illustration` | both | `true` | The illustrated header; `false` for a classic header with a round icon |
| `animations` | both | `true` | The barrier of the header goes up when the centre opens and down when it closes, once. `false` stops everything that moves in this card, as the reduced motion setting of the system does for all of them |
| `illustration_theme` | both | `auto` | `auto` (night with a dark theme, day with a light theme), `day` or `night` |
| `zoom` | mini | `true` | The button that unfolds the full card |

## Screenshots

### Recycling Centre

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-dechetteries-france/main/screenshots/card.png" alt="Recycling Centre" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-dechetteries-france/main/screenshots/card-dark.png" alt="Recycling Centre, dark theme" width="400"> |

### Recycling Centre Mini

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-dechetteries-france/main/screenshots/mini.png" alt="Recycling Centre Mini" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-dechetteries-france/main/screenshots/mini-dark.png" alt="Recycling Centre Mini, dark theme" width="380"> |

### Animations

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-dechetteries-france/main/screenshots/opening.gif" alt="the barrier goes up when the centre opens, light" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-dechetteries-france/main/screenshots/opening-dark.gif" alt="the barrier goes up when the centre opens, dark" width="380"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-dechetteries-france/main/screenshots/closing.gif" alt="the barrier goes down when the centre closes, light" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-dechetteries-france/main/screenshots/closing-dark.gif" alt="the barrier goes down when the centre closes, dark" width="380"> |

## How it works

The whole directory is downloaded once a day, for all your centres, and searched in Home Assistant: your postal code and your centre are sent to nobody. Each centre then evaluates its schedule every minute, in the time of Paris. When the site does not answer, the last copy is kept.

Data © contributeurs OpenStreetMap ; ADEME – SINOE® ; ADEME – Que faire de mes objets et déchets. [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). It is fetched at runtime and is not included in the repository.

To debug:

```yaml
logger:
  default: warning
  logs:
    custom_components.dechetteries_france: debug
```

## Development

```bash
pip install -r requirements_test.txt
uvx ruff check .
uvx ruff format --check .
pytest
node --test test/*.test.mjs
python scripts/screenshots.py   # the captures, with mock data (needs Playwright)
```

The integration is in `custom_components/dechetteries_france/`, its cards in `custom_components/dechetteries_france/frontend/dechetteries-france-card.js`. The CI runs the tests on the latest Home Assistant and on 2025.8.0, the oldest supported. The **Screenshots** workflow renders the captures on the pull requests: do not commit them by hand.

### Releasing

1. Bump `version` in `custom_components/dechetteries_france/manifest.json`, `VERSION` in `custom_components/dechetteries_france/const.py` and `DECHETTERIES_FRANCE_CARD_VERSION` in `custom_components/dechetteries_france/frontend/dechetteries-france-card.js`
2. Add a `## <version> - <date>` section at the top of [CHANGELOG.md](https://github.com/juju35/ha-dechetteries-france/blob/main/CHANGELOG.md)
3. Merge to `main`, then run the **Release** workflow by hand (`gh workflow run release.yml`)

## Translations

The integration and its cards follow the language of Home Assistant; what the directory publishes stays as written. Currently supported:

| Language | Code |
|---|---|
| Français | `fr` |
| English | `en` |
| Deutsch | `de` |
| Español | `es` |
| Српски (Serbian, Cyrillic) | `sr` |
| Srpski (Serbian, Latin) | `sr-Latn` |
| Italiano | `it` |
| Nederlands | `nl` |
| Português (Portugal) | `pt` |
| Polski | `pl` |
| Română | `ro` |
| Dansk | `da` |
| Svenska | `sv` |
| Български | `bg` |
| Русский | `ru` |
| Українська | `uk` |
| Magyar | `hu` |
| Slovenčina | `sk` |
| Čeština | `cs` |
| Slovenščina | `sl` |
| Latviešu | `lv` |
| Ελληνικά | `el` |

Contributions for additional languages are welcome!

## License

[MIT](https://github.com/juju35/ha-dechetteries-france/blob/main/LICENSE)

## Support

If you find this project useful, you can support its development:

<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="50"></a>
