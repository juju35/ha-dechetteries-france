(() => {
const DECHETTERIES_FRANCE_CARD_VERSION = '1.1.0';
// `animations: false` stops everything that moves in one card: what the system's reduced motion setting does, for that card
// alone. Its style sheet stays on the card's shadow root whatever the card draws in it.
const PL_STILL = `
  :host, *, *::before, *::after { animation: none !important; transition: none !important; }`;
let plStillSheet = null;
const plStill = (card) => {
  const root = card.shadowRoot;
  if (!root?.adoptedStyleSheets || !!card._plStill === root.adoptedStyleSheets.includes(plStillSheet)) return;
  if (!plStillSheet) {
    plStillSheet = new CSSStyleSheet();
    plStillSheet.replaceSync(PL_STILL);
  }
  const others = root.adoptedStyleSheets.filter((sheet) => sheet !== plStillSheet);
  root.adoptedStyleSheets = card._plStill ? [...others, plStillSheet] : others;
};

// ── Card picker: light previews ──────────────────────────────────────────────
// Home Assistant's card picker builds a live preview of every card registered with `preview: true`, all at once and
// with no lazy loading. A preview here is drawn only once it scrolls into view: the picker calls getStubConfig() right
// before it creates the preview, which marks the next instance of that card; once connected under <hui-card-picker>,
// that instance holds Home Assistant's state (no render, no history, no animation) until it is visible. Anywhere else
// (a dashboard, the card editor) the card behaves as before. Editors and other elements are defined unchanged.
function pickerDefine(tag, Card, options) {
  const isCard = !tag.endsWith("-editor") && (typeof Card.getStubConfig === "function" || typeof Card.getConfigElement === "function");
  if (!isCard || typeof IntersectionObserver !== "function") return customElements.define(tag, Card, options);
  let marks = [];
  const lazy = class extends Card {
    static getStubConfig(...args) {
      marks.push(Date.now());
      return Card.getStubConfig ? Card.getStubConfig(...args) : {};
    }

    constructor() {
      super();
      const now = Date.now();
      marks = marks.filter((t) => now - t < 5000);
      if (marks.length) {
        marks.shift();
        this._plHold = true;
      }
    }

    setConfig(config) {
      this._plStill = config?.animations === false;
      super.setConfig(config);
      plStill(this);
    }

    // For a card that only makes its shadow root on its first drawing.
    attachShadow(init) {
      const root = super.attachShadow(init);
      plStill(this);
      return root;
    }

    set hass(hass) {
      if (this._plHold) this._plHass = hass;
      else super.hass = hass;
    }

    get hass() {
      return this._plHold ? this._plHass : super.hass;
    }

    connectedCallback() {
      if (!this._plHold) return super.connectedCallback?.();
      if (this.getRootNode()?.host?.localName !== "hui-card-picker") return this._plRelease();
      if (this._plIo) return;
      // A custom element is inline until its styles arrive: a block of a card's height keeps the cells apart, so
      // that only the previews actually on screen intersect.
      this.style.display = "block";
      this.style.minHeight = "120px";
      this._plIo = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && this._plRelease(), {
        rootMargin: "200px",
      });
      this._plIo.observe(this);
    }

    disconnectedCallback() {
      if (this._plHold) return;
      super.disconnectedCallback?.();
    }

    _plRelease() {
      this._plIo?.disconnect();
      this._plIo = null;
      this._plHold = false;
      this.style.display = "";
      this.style.minHeight = "";
      if (this._plHass !== undefined) super.hass = this._plHass;
      this._plHass = undefined;
      if (this.isConnected) super.connectedCallback?.();
    }
  };
  return customElements.define(tag, lazy, options);
}

const MAIN = "status";
const PARIS = "Europe/Paris";
const DEFAULTS = { illustration: true, animations: true, illustration_theme: "auto", zoom: true };
const link = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(text)} ↗</a>`;
const EXPAND = "M10,21V19H6.41L10.91,14.5L9.5,13.09L5,17.59V14H3V21H10M14.5,10.91L19,6.41V10H21V3H14V5H17.59L13.09,9.5L14.5,10.91Z";
const COLLAPSE = "M19.5,3.09L15,7.59V4H13V11H20V9H16.41L20.91,4.5L19.5,3.09M4,13V15H7.59L3.09,19.5L4.5,20.91L9,16.41V20H11V13H4Z";
// mdi:recycle, in the colour of the state.
const BADGE = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.82,15.42L19.32,19.75C18.83,20.61 17.92,21.06 17,21H15V23L12.5,18.5L15,14V16H17.82L15.6,12.15L19.93,9.65L21.73,12.77C22.25,13.54 22.32,14.57 21.82,15.42M9.21,3.06H14.21C15.19,3.06 16.04,3.63 16.45,4.45L17.45,6.19L19.18,5.19L16.54,9.6L11.39,9.69L13.12,8.69L11.71,6.24L9.5,10.09L5.16,7.59L6.96,4.47C7.37,3.64 8.22,3.06 9.21,3.06M5.05,19.76L2.55,15.43C2.06,14.58 2.13,13.56 2.64,12.79L3.64,11.06L1.91,10.06L7.05,10.14L9.7,14.56L7.97,13.56L6.56,16H11V21H7.4C6.47,21.07 5.55,20.61 5.05,19.76Z"/></svg>`;

const STRINGS = {
  en: {"ed_title": "Title", "ed_illustration": "Show illustration", "ed_animations": "Animations", "ed_illustration_theme": "Illustration theme", "ed_zoom": "Detail button", "theme_auto": "Automatic (follows the theme)", "theme_day": "Day", "theme_night": "Night", "zoom_in": "Show the full card", "zoom_out": "Back to the compact view", "ed_entity": "Entity", "until": "until {time}"},
  fr: {"ed_title": "Titre", "ed_illustration": "Afficher l'illustration", "ed_animations": "Animations", "ed_illustration_theme": "Thème de l'illustration", "ed_zoom": "Bouton de détails", "theme_auto": "Automatique (suit le thème)", "theme_day": "Jour", "theme_night": "Nuit", "zoom_in": "Afficher la carte complète", "zoom_out": "Revenir à la vue compacte", "ed_entity": "Entité", "until": "jusqu'à {time}"},
  de: {"ed_title": "Titel", "ed_illustration": "Illustration anzeigen", "ed_animations": "Animationen", "ed_illustration_theme": "Illustrationsmotiv", "ed_zoom": "Detail-Schaltfläche", "theme_auto": "Automatisch (folgt dem Design)", "theme_day": "Tag", "theme_night": "Nacht", "zoom_in": "Vollständige Karte anzeigen", "zoom_out": "Zurück zur kompakten Ansicht", "ed_entity": "Entität", "until": "bis {time}"},
  es: {"ed_title": "Título", "ed_illustration": "Mostrar ilustración", "ed_animations": "Animaciones", "ed_illustration_theme": "Tema de la ilustración", "ed_zoom": "Botón de detalle", "theme_auto": "Automático (sigue el tema)", "theme_day": "Día", "theme_night": "Noche", "zoom_in": "Mostrar la tarjeta completa", "zoom_out": "Volver a la vista compacta", "ed_entity": "Entidad", "until": "hasta {time}"},
  it: {"ed_title": "Titolo", "ed_illustration": "Mostra illustrazione", "ed_animations": "Animazioni", "ed_illustration_theme": "Tema dell'illustrazione", "ed_zoom": "Pulsante dettagli", "theme_auto": "Automatico (segue il tema)", "theme_day": "Giorno", "theme_night": "Notte", "zoom_in": "Mostra la scheda completa", "zoom_out": "Torna alla vista compatta", "ed_entity": "Entità", "until": "fino a {time}"},
  nl: {"ed_title": "Titel", "ed_illustration": "Illustratie tonen", "ed_animations": "Animaties", "ed_illustration_theme": "Illustratiethema", "ed_zoom": "Detailknop", "theme_auto": "Automatisch (volgt het thema)", "theme_day": "Dag", "theme_night": "Nacht", "zoom_in": "Volledige kaart tonen", "zoom_out": "Terug naar compacte weergave", "ed_entity": "Entiteit", "until": "tot {time}"},
  pt: {"ed_title": "Título", "ed_illustration": "Mostrar ilustração", "ed_animations": "Animações", "ed_illustration_theme": "Tema da ilustração", "ed_zoom": "Botão de detalhes", "theme_auto": "Automático (segue o tema)", "theme_day": "Dia", "theme_night": "Noite", "zoom_in": "Mostrar cartão completo", "zoom_out": "Voltar à vista compacta", "ed_entity": "Entidade", "until": "até {time}"},
  pl: {"ed_title": "Tytuł", "ed_illustration": "Pokaż ilustrację", "ed_animations": "Animacje", "ed_illustration_theme": "Motyw ilustracji", "ed_zoom": "Przycisk szczegółów", "theme_auto": "Automatyczny (zgodny z motywem)", "theme_day": "Dzień", "theme_night": "Noc", "zoom_in": "Pokaż pełną kartę", "zoom_out": "Wróć do widoku kompaktowego", "ed_entity": "Encja", "until": "do {time}"},
  ro: {"ed_title": "Titlu", "ed_illustration": "Afișează ilustrația", "ed_animations": "Animații", "ed_illustration_theme": "Tema ilustrației", "ed_zoom": "Buton de detalii", "theme_auto": "Automat (urmează tema)", "theme_day": "Zi", "theme_night": "Noapte", "zoom_in": "Afișează cardul complet", "zoom_out": "Înapoi la vizualizarea compactă", "ed_entity": "Entitate", "until": "până {time}"},
  da: {"ed_title": "Titel", "ed_illustration": "Vis illustration", "ed_animations": "Animationer", "ed_illustration_theme": "Illustrationstema", "ed_zoom": "Detaljeknap", "theme_auto": "Automatisk (følger temaet)", "theme_day": "Dag", "theme_night": "Nat", "zoom_in": "Vis fuldt kort", "zoom_out": "Tilbage til kompakt visning", "ed_entity": "Entitet", "until": "indtil {time}"},
  sv: {"ed_title": "Titel", "ed_illustration": "Visa illustration", "ed_animations": "Animationer", "ed_illustration_theme": "Illustrationstema", "ed_zoom": "Detaljknapp", "theme_auto": "Automatisk (följer temat)", "theme_day": "Dag", "theme_night": "Natt", "zoom_in": "Visa fullständigt kort", "zoom_out": "Tillbaka till kompakt vy", "ed_entity": "Entitet", "until": "till {time}"},
  bg: {"ed_title": "Заглавие", "ed_illustration": "Покажи илюстрация", "ed_animations": "Анимации", "ed_illustration_theme": "Тема на илюстрацията", "ed_zoom": "Бутон за подробности", "theme_auto": "Автоматично (следва темата)", "theme_day": "Ден", "theme_night": "Нощ", "zoom_in": "Покажи пълната карта", "zoom_out": "Назад към компактния изглед", "ed_entity": "Обект", "until": "до {time}"},
  ru: {"ed_title": "Заголовок", "ed_illustration": "Показать иллюстрацию", "ed_animations": "Анимации", "ed_illustration_theme": "Тема иллюстрации", "ed_zoom": "Кнопка подробностей", "theme_auto": "Автоматически (следует теме)", "theme_day": "День", "theme_night": "Ночь", "zoom_in": "Показать полную карточку", "zoom_out": "Вернуться к компактному виду", "ed_entity": "Объект", "until": "до {time}"},
  uk: {"ed_title": "Заголовок", "ed_illustration": "Показати ілюстрацію", "ed_animations": "Анімації", "ed_illustration_theme": "Тема ілюстрації", "ed_zoom": "Кнопка деталей", "theme_auto": "Автоматично (за темою)", "theme_day": "День", "theme_night": "Ніч", "zoom_in": "Показати повну картку", "zoom_out": "Повернутися до компактного вигляду", "ed_entity": "Сутність", "until": "до {time}"},
  hu: {"ed_title": "Cím", "ed_illustration": "Illusztráció megjelenítése", "ed_animations": "Animációk", "ed_illustration_theme": "Illusztráció témája", "ed_zoom": "Részletek gomb", "theme_auto": "Automatikus (követi a témát)", "theme_day": "Nappal", "theme_night": "Éjszaka", "zoom_in": "Teljes kártya megjelenítése", "zoom_out": "Vissza a kompakt nézethez", "ed_entity": "Entitás", "until": "eddig: {time}"},
  sk: {"ed_title": "Názov", "ed_illustration": "Zobraziť ilustráciu", "ed_animations": "Animácie", "ed_illustration_theme": "Téma ilustrácie", "ed_zoom": "Tlačidlo podrobností", "theme_auto": "Automaticky (podľa témy)", "theme_day": "Deň", "theme_night": "Noc", "zoom_in": "Zobraziť celú kartu", "zoom_out": "Späť na kompaktné zobrazenie", "ed_entity": "Entita", "until": "do {time}"},
  cs: {"ed_title": "Název", "ed_illustration": "Zobrazit ilustraci", "ed_animations": "Animace", "ed_illustration_theme": "Motiv ilustrace", "ed_zoom": "Tlačítko podrobností", "theme_auto": "Automaticky (podle motivu)", "theme_day": "Den", "theme_night": "Noc", "zoom_in": "Zobrazit celou kartu", "zoom_out": "Zpět na kompaktní zobrazení", "ed_entity": "Entita", "until": "do {time}"},
  sl: {"ed_title": "Naslov", "ed_illustration": "Prikaži ilustracijo", "ed_animations": "Animacije", "ed_illustration_theme": "Tema ilustracije", "ed_zoom": "Gumb za podrobnosti", "theme_auto": "Samodejno (sledi temi)", "theme_day": "Dan", "theme_night": "Noč", "zoom_in": "Prikaži celotno kartico", "zoom_out": "Nazaj na kompaktni pogled", "ed_entity": "Entiteta", "until": "do {time}"},
  lv: {"ed_title": "Nosaukums", "ed_illustration": "Rādīt ilustrāciju", "ed_animations": "Animācijas", "ed_illustration_theme": "Ilustrācijas tēma", "ed_zoom": "Detalizācijas poga", "theme_auto": "Automātiski (seko tēmai)", "theme_day": "Diena", "theme_night": "Nakts", "zoom_in": "Rādīt pilnu kartīti", "zoom_out": "Atpakaļ uz kompakto skatu", "ed_entity": "Vienība", "until": "līdz {time}"},
  el: {"ed_title": "Τίτλος", "ed_illustration": "Εμφάνιση εικονογράφησης", "ed_animations": "Κινούμενα σχέδια", "ed_illustration_theme": "Θέμα εικονογράφησης", "ed_zoom": "Κουμπί λεπτομερειών", "theme_auto": "Αυτόματα (ακολουθεί το θέμα)", "theme_day": "Ημέρα", "theme_night": "Νύχτα", "zoom_in": "Εμφάνιση πλήρους κάρτας", "zoom_out": "Επιστροφή στη συμπαγή προβολή", "ed_entity": "Οντότητα", "until": "έως {time}"},
  sr: {"ed_title": "Наслов", "ed_illustration": "Прикажи илустрацију", "ed_animations": "Анимације", "ed_illustration_theme": "Тема илустрације", "ed_zoom": "Дугме за детаље", "theme_auto": "Аутоматски (прати тему)", "theme_day": "Дан", "theme_night": "Ноћ", "zoom_in": "Прикажи целу картицу", "zoom_out": "Назад на сажети приказ", "ed_entity": "Ентитет", "until": "до {time}"},
  "sr-Latn": {"ed_title": "Naslov", "ed_illustration": "Prikaži ilustraciju", "ed_animations": "Animacije", "ed_illustration_theme": "Tema ilustracije", "ed_zoom": "Dugme za detalje", "theme_auto": "Automatski (prati temu)", "theme_day": "Dan", "theme_night": "Noć", "zoom_in": "Prikaži celu karticu", "zoom_out": "Nazad na sažeti prikaz", "ed_entity": "Entitet", "until": "do {time}"},
};

const CSS = `
:host {
  display: block;
  --accent: #14805f;
  --ink: var(--primary-text-color, #1c222b);
  --muted: var(--secondary-text-color, #5a6577);
  --ok: var(--success-color, #1b8a4b);
  --amber: #c26d05;
  --red: #c9332b;
  font: 14px system-ui, -apple-system, sans-serif;
  color: var(--ink);
}
ha-card { display: block; overflow: hidden; position: relative; container: dfcard / inline-size; }
:host::before { content: ""; display: grid; grid-template-columns: minmax(0, 400px); height: 0; }
.dark { --accent: #5fd1a8; --ok: #3fbf74; --amber: #f59e0b; --red: #f26b63; }
.tone-ok { --c: var(--ok); }
.tone-amber { --c: var(--amber); }
.tone-alert { --c: var(--red); }
.tone-idle { --c: #6b7280; }
.dark .tone-idle, .dark.tone-idle { --c: #9aa4b2; }

.banner { position: relative; height: 90px; overflow: hidden; display: flex; align-items: center; padding: 0 12px; gap: 10px; }
.banner .scene { position: absolute; inset: 0 0 auto auto; width: max(100%, 520px); height: 90px; display: block; pointer-events: none; }
/* On a narrow card, what stands at the left of the scene would pass under the title. */
@container dfcard (max-width: 499px) {
  .scene .wide { display: none; }
}
@container dfcard (max-width: 460px) {
  .scene .near { transform: translateX(58px); }
}
@container dfcard (max-width: 380px) {
  .scene .near { transform: translateX(76px); }
}
/* It stops above the ground bar, which keeps one plain colour. */
.banner .scrim {
  position: absolute; inset: 0 0 8px; pointer-events: none;
  background: linear-gradient(90deg, rgba(255,255,255,.95) 0%, rgba(255,255,255,.8) 38%, rgba(255,255,255,0) 62%);
}
.banner.night .scrim {
  background: linear-gradient(90deg, rgba(28,33,40,.95) 0%, rgba(28,33,40,.8) 38%, rgba(28,33,40,0) 62%);
}
.banner.plain { height: auto; padding: 12px; }
.banner.plain .scrim { display: none; }
.head { position: relative; z-index: 1; display: flex; align-items: center; gap: 10px; min-width: 0; max-width: 62%; padding-bottom: 6px; }
.banner.plain .head { max-width: 100%; padding-bottom: 0; flex: 1; }
.badge {
  width: 40px; height: 40px; border-radius: 50%; flex: none; display: grid; place-items: center;
  color: var(--c, var(--accent)); background: color-mix(in srgb, var(--c, var(--accent)) 16%, transparent);
}
.badge .icon { width: 22px; height: 22px; }
.titles { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.trow { display: flex; align-items: center; gap: 7px; min-width: 0; }
.name { font-size: 16px; font-weight: 700; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
.sub { font-size: 12px; line-height: 1.3; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pill {
  display: inline-flex; align-items: center; gap: 5px; padding: 1px 8px; border-radius: 12px; font-size: 11px; font-weight: 600;
  line-height: 16px; white-space: nowrap; flex: none;
  background: color-mix(in srgb, var(--c, var(--accent)) 18%, rgba(255,255,255,.78));
  color: color-mix(in srgb, var(--c, var(--accent)) 72%, #0d2a45);
}
.night .pill {
  background: color-mix(in srgb, var(--c, var(--accent)) 28%, rgba(8,18,38,.55));
  color: color-mix(in srgb, var(--c, var(--accent)) 45%, #ffffff);
}
.dot { width: 6px; height: 6px; border-radius: 50%; background: var(--c, var(--accent)); flex: none; }

.zoom {
  all: unset; position: absolute; z-index: 2; top: 5px; right: 5px; width: 24px; height: 24px; border-radius: 50%;
  display: grid; place-items: center; cursor: pointer; color: #33506b; background: rgba(255,255,255,.55);
  box-shadow: inset 0 0 0 1px rgba(255,255,255,.7); -webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px);
}
.night .zoom { color: #ffffff; background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1px rgba(255,255,255,.2); }
.zoom:hover { background: rgba(255,255,255,.75); }
.night .zoom:hover { background: rgba(255,255,255,.22); }
.zoom:focus-visible, button:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 2px; }

.body { padding: 12px 14px 14px; display: flex; flex-direction: column; gap: 10px; }
.grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.tile {
  background: color-mix(in srgb, var(--ink) 4%, transparent);
  border: 1px solid color-mix(in srgb, var(--ink) 9%, transparent);
  border-radius: 10px; padding: 9px 10px; min-width: 0;
}
button {
  color: inherit; background: transparent; border: 1px solid color-mix(in srgb, var(--ink) 18%, transparent);
  border-radius: 10px; padding: 5px 10px; font: inherit; font-size: 12px; font-weight: 500; cursor: pointer;
}
button:hover { background: color-mix(in srgb, var(--accent) 8%, transparent); }

/* The barrier moves once, when the centre opens or closes. */
@media (prefers-reduced-motion: no-preference) {
  .moving .up { animation: df-up 1.8s ease-in-out; }
  .moving .down { animation: df-down 1.8s ease-in-out; }
  .moving .lamp { animation: df-lamp .45s linear 5; }
}
@keyframes df-up { 0%, 10% { transform: rotate(-104deg); } 85% { transform: rotate(5deg); } 100% { transform: none; } }
@keyframes df-down { 0%, 10% { transform: rotate(104deg); } 85% { transform: rotate(-4deg); } 100% { transform: none; } }
@keyframes df-lamp { 50% { opacity: .15; } }

@container dfcard (max-width: 340px) {
  .head { max-width: 100%; }
  .banner .scene, .banner .scrim { display: none; }
  .grid { grid-template-columns: 1fr; }
}
.week { display: grid; grid-template-columns: auto 1fr; gap: 3px 14px; font-size: 13px; margin: 6px 0 0; }
.week dt { color: var(--muted); }
.week dt::first-letter { text-transform: uppercase; }
.week dd { margin: 0; text-align: right; font-variant-numeric: tabular-nums; }
.week .today { color: var(--ink); font-weight: 700; }
.chips { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 7px; }
.chips span { font-size: 12px; padding: 2px 8px; border-radius: 999px; background: color-mix(in srgb, var(--accent) 12%, transparent); }
.label { font-size: 12px; color: var(--muted); }
.rows { display: grid; grid-template-columns: auto 1fr; gap: 5px 14px; font-size: 13px; }
.rows span:nth-child(even) { text-align: right; overflow-wrap: anywhere; }
a { color: var(--accent); }
.links { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 14px; font-size: 12px; }
`;

// The illustrated header, 90 px, by day and by night.
// Small drawing kit of the header's scene: shapes, trees, clouds, grounds, and the night.
let seed = 1;
const srand = (value) => {
  seed = value;
};
// A colour by night: the sky, the wall and the distance (`back`) go deep blue, the objects are only dimmed.
const nightColour = (hex, back) => {
  const rgb = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  const light = (rgb[0] + rgb[1] + rgb[2]) / 3;
  const sky = rgb[2] - rgb[0] > 22 && light > 172;
  const [keep, to, mix] = back || sky ? [0.3, [22, 36, 70], 0.42] : [light > 205 ? 0.62 : 0.7, [26, 36, 62], 0.13];
  return `#${rgb.map((v, i) => Math.round(v * keep * (1 - mix) + to[i] * mix).toString(16).padStart(2, "0")).join("")}`;
};
const tone = (svg, night, back) => (night ? svg.replace(/#[0-9a-f]{6}\b/gi, (hex) => nightColour(hex, back)) : svg);
const rnd = (a = 0, b = 1) => {
  seed = (seed * 16807) % 2147483647;
  return a + (b - a) * (seed / 2147483647);
};
const round = (v) => +v.toFixed(1);
const shape = (d, fill, extra = "") => `<path d="${d}" fill="${fill}" ${extra}/>`;
const line = (d, stroke, w = 1, extra = "") => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const rect = (x, y, w, h, fill, rx = 0, extra = "") => `<rect x="${round(x)}" y="${round(y)}" width="${round(w)}" height="${round(h)}" fill="${fill}"${rx ? ` rx="${rx}"` : ""} ${extra}/>`;
const disc = (x, y, r, fill, extra = "") => `<circle cx="${round(x)}" cy="${round(y)}" r="${round(r)}" fill="${fill}" ${extra}/>`;
const oval = (x, y, rx, ry, fill, extra = "") => `<ellipse cx="${round(x)}" cy="${round(y)}" rx="${round(rx)}" ry="${round(ry)}" fill="${fill}" ${extra}/>`;
const text = (x, y, size, fill, value, extra = "") => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-family="Roboto,Arial,sans-serif" font-weight="700" text-anchor="middle" ${extra}>${value}</text>`;
const place = (x, y, body, s = 1, rot = 0) => `<g transform="translate(${round(x)} ${round(y)})${s !== 1 ? ` scale(${s})` : ""}${rot ? ` rotate(${rot})` : ""}">${body}</g>`;
const shadow = (x, y, rx, o = 0.22) => oval(x, y, rx, 1.7, "#1b2430", `opacity="${o}"`);
const times = (k, f) => Array.from({ length: k }, (_, i) => f(i)).join("");
const blob = (x, y, r, c, k = 9) => {
  const p = Array.from({ length: k }, (_, i) => { const a = (i / k) * 6.283; const q = r * rnd(0.86, 1.08); return [x +
    Math.cos(a) * q, y + Math.sin(a) * q * 0.84]; });
  return shape(`M${p.map((a, i) => { const b = p[(i + 1) % k]; const m = [(a[0] + b[0]) / 2 + (a[0] + b[0] - 2 * x) * 0.16, (a[1] + b[1]) / 2 + (a[1] + b[1] - 2 * y) * 0.16]; return `${i ? "" : `${round(a[0])} ${round(a[1])}`}Q${round(m[0])} ${round(m[1])} ${round(b[0])} ${round(b[1])}`; }).join("")}Z`, c);
};
const leaves = (x, y, r, [d, m, l, hl]) =>
  blob(x, y + r * 0.1, r, d, 11) + blob(x - r * 0.38, y + r * 0.1, r * 0.6, m) + blob(x + r * 0.36, y - r * 0.05, r * 0.58, m) +
    blob(x - r * 0.12, y - r * 0.38, r * 0.56, l) +
  times(Math.round(r * 1.3), () => { const a = rnd(0, 6.28), q = rnd(0, 0.84) * r; const X = x + Math.cos(a) * q, Y = y +
    Math.sin(a) * q * 0.8; return shape(`M${round(X)} ${round(Y)}q1.1-1.3 2.2 0q-1.1 1.1-2.2 0`, Y < y ? hl : m); });
const GREEN = ["#3c6b35", "#4f8741", "#6da352", "#93c26c"];
const tree = (x, base, h, pal = GREEN) => {
  const r = h * 0.33, top = base - h + r, w = h * 0.055;
  return shadow(x, base, r * 0.8) + shape(`M${round(x - w * 1.5)} ${base}Q${round(x - w * 0.6)} ${round(base - h * 0.15)} ${round(x - w * 0.7)} ${round(top)}H${round(x + w * 0.7)}Q${round(x + w * 0.5)} ${round(base - h * 0.15)} ${round(x + w * 1.6)} ${base}Z`, "#7a5638") +
    line(`M${x} ${round(base - h * 0.3)}L${round(x - r * 0.6)} ${round(top + r * 0.2)}M${x} ${round(base - h * 0.34)}L${round(x + r * 0.6)} ${round(top + r * 0.05)}`, "#7a5638", w * 0.7) +
      line(`M${round(x - w * 0.3)} ${round(base - 2)}V${round(top + r)}`, "#9b7450", w * 0.35) +
    leaves(x - r * 0.55, top + r * 0.25, r * 0.66, pal) + leaves(x + r * 0.58, top + r * 0.16, r * 0.66, pal) +
      leaves(x, top - r * 0.12, r * 0.85, pal);
};
const cloud = (x, y, s = 1) => place(x, y, shape("M-22 6Q-27 5-25 0Q-22-5-16-3Q-13-11-4-9Q3-15 11-8Q19-9 19-2Q26-1 24 4Q22 7 17 6Z", "#ffffff") +
  shape("M-23 4.6Q-14 2-6 4Q4 1 12 3.6Q19 2 24.4 3.4Q22 7 17 6H-22Q-23.5 5.8-23 4.6Z", "#cfdbe6") + line("M-15-2Q-11-6-6-4M2-7Q7-9 11-5", "#e6eef5", 1), s);
const paving = (a = "#a9aeb3", l = "#7d848b") => rect(0, 82, 520, 8, a) + rect(0, 82, 520, 1.6, "#d3d7da") + line(`M0 86.4H520${times(33, (i) => `M${i * 16} 83.6v2.8M${i * 16 + 8} 86.4v3.6`)}`, l, 0.6);
const stars = (k = 26) => { srand(5); return times(k, () => disc(rnd(180, 515), rnd(3, 34), rnd(0.35, 0.9), "#f4efd0")); };
const moon = (x, y) => disc(x, y, 6.5, "#f3ecc8") + disc(x - 2, y - 1.5, 1.3, "#ddd3a6") + disc(x + 2, y + 2, 0.9, "#ddd3a6") + disc(x + 2.4, y - 2.4, 0.6, "#ddd3a6");
const lg = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

// The scene is never enlarged: on a card wider than 520 px, its wall and its ground go on to the left.
// It is drawn once per state and per lighting: « @ » stands for the id of the card, so that several share a page.
const drawn = new Map();
function sceneSvg(draw, { night, uid, ...state }) {
  const key = JSON.stringify([night, state]);
  if (!drawn.has(key)) {
    if (drawn.size > 40) drawn.clear();
    const { sky, back, front, ground, light, moon: at } = draw(state);
    drawn.set(
      key,
      `<svg class="scene" viewBox="0 0 520 90" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
    ${tone(`<defs>${lg("@sky", ...sky)}</defs><g id="@wall"><rect width="520" height="90" fill="url(#@sky)"/>${back}</g>`, night, true)}<g id="@ground">${tone(ground, night)}</g>
    ${[1, 2, 3].map((i) => `<use href="#@wall" x="${-519.5 * i}"/><use href="#@ground" x="${-519.5 * i}"/>`).join("")}
    ${night ? stars() + moon(...at) : ""}${tone(front, night)}${light?.(night) ?? ""}
  </svg>`,
    );
  }
  return drawn.get(key).replaceAll("@", uid);
}

// The gate of the centre. `open`: true, false, or null when nobody knows; `label` and `hour` are written on the sign.
function drawGate({ open, label, hour }) {
  srand(511);
  const igloo = (x, c, d, hi, m) => place(x, 82, shadow(0, 0, 16, 0.3) + shape("M-15 0Q-17-24-8-31Q0-36 8-31Q17-24 15 0Z", c) + shape("M6-32.4Q17-25 15 0H7Q11-20 6-32.4Z", d) + shape("M-11-5Q-12-22-6-28.6L-3.6-29Q-9-20-8-5Z", hi, 'opacity=".7"') + disc(0, -23, 4.4, "#22303a") + disc(0, -23, 4.4, "none", `stroke="${hi}" stroke-width="1"`) + rect(-6, -15, 12, 9, "#ffffff", 1) + m + line("M-2-33.6q2-4 4 0", "#5a6771", 1.4));
  const lodge = (open) => place(392, 82, shadow(0, 0, 36, 0.3) + rect(-32, -46, 64, 46, "#f1e6d2") + times(8, (i) => line(`M-32 ${-40 + i * 5.6}H32`, "#ddcfb4", 0.5)) + shape("M-38-46L-30-56H32L40-46Z", "#3f7f6b") + shape("M-38-46H40V-43.4H-38Z", "#2c5f50") + rect(-26, -37, 28, 18, "#5a6771", 1) + rect(-24.6, -35.6, 25.2, 15.2, "#bfe3f2") + (open ? disc(-12, -27.4, 3.4, "#e8b48c") + shape("M-19-20.4Q-18-25-12-25T-5-20.4Z", "#e0862a") + shape("M-15.6-28.6Q-12-33-8.4-28.6Z", "#4b3a2c") : rect(-24.6, -35.6, 25.2, 15.2, "#aab5bd") + times(5, (i) => rect(-24.6, -33 + i * 2.8, 25.2, 0.7, "#7f8b94"))) + rect(-28, -19, 32, 2.4, "#c9a873") + rect(9, -33, 17, 33, "#3f7f6b", 0.6) + rect(11, -30, 13, 12, "#bfe3f2", 0.6) + disc(12.4, -14, 1, "#f2b632") + times(3, (i) => rect(-24 + i * 9, -15.6, 7, 4, ["#e78ab0", "#f2b632", "#e78ab0"][i], 1)) + rect(-25, -12, 26, 4, "#a8713f", 0.6));
  const arm = (open) => place(350, 82, rect(-5, -26, 10, 26, "#f2f4f5", 1.4) + rect(-5, -26, 10, 2.6, "#39424b", 1) + place(0, -21, `<g class="${open ? "up" : "down"}">` + rect(-3, -2.4, 40, 4.8, "#ffffff", 1.6) + times(3, (i) => rect(7 + i * 11, -2.4, 5.5, 4.8, "#d23b2e")) + rect(-10, -3, 8, 6, "#39424b", 1) + "</g>", 1, open ? -76 : 180) + disc(0, -21, 2.6, "#39424b"));
  // A text that would not be readable on the sign is left out.
  const fit = (y, most, fill, value) => {
    const size = Math.min(most, 62 / Math.max(1, value.length));
    return value && size >= 4.4 ? text(290, y, round(size), fill, esc(value)) : "";
  };
  const board = place(290, 82, line("M-16 0V-20M16 0V-20", "#6c7d89", 2) + rect(-22, -58, 44, 39, "#1f5f4c", 2) + rect(-20.4, -56.4, 40.8, 35.8, "none", 1.4, 'stroke="#cfe6da" stroke-width=".7"') + shape("M0-54L4-47.6H-4ZM-5.6-46L-9-40H-2.4ZM5.6-46L2.4-40H9Z", "#8fd09c"));
  const lamp = open ? "#3bd06f" : open === false ? "#ff5a4a" : "#9aa4ae";
  return {
    sky: ["#c9e3f0", "#f8eedb"],
    back: cloud(330, 9, 0.5) + shape("M0 62Q140 44 260 54T520 62V84H0Z", "#b5d2a2"),
    front: `<g class="wide">${board}</g><g class="near">` + tree(466, 70, 44) + tree(508, 72, 36) +
      line(times(20, (i) => `M${424 + i * 5.4} 82V58`), "#7f8b94", 0.8) + line("M424 59H520M424 78H520", "#7f8b94", 1.4) + lodge(open) + arm(open) +
      igloo(447, "#3f8f5b", "#2c6b42", "#8fd0a5", shape("M-1.4-14h2.8v2l1.4 1.6v3.6h-5.6v-3.6l1.4-1.6Z", "#3f8f5b")) +
      igloo(478, "#e0a72e", "#b57f17", "#fbe3a0", rect(-3, -13, 6, 5, "#e0a72e") + line("M-3-10.5h6", "#ffffff", 0.7)) +
      igloo(508, "#3a7ab0", "#285a85", "#9cc6e6", rect(-3, -13.4, 6, 6, "#3a7ab0") + line("M-1.6-11.6h3.2M-1.6-9.6h3.2", "#ffffff", 0.7)) + "</g>",
    ground: paving("#9aa1a6", "#737b81"),
    light: (night) => `<g class="near">${disc(350, 52.6, 2.6, lamp, 'class="lamp"') + (night ? disc(401, 42, 2, "#ffe7a8") + shape("M401 42L388 82H420Z", "#ffe7a8", 'opacity=".16"') : "")}</g><g class="wide">${fit(52.6, 7, open ? "#9be8b6" : open === false ? "#ff9a8c" : "#cfd8dd", label) + fit(60, 5.6, "#eaf5ef", hour && `→ ${hour}`)}</g>`,
    moon: [262, 13],
  };
}

const drawScene = (state) => sceneSvg(drawGate, state);

const esc = (v) => String(v ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const words = (h) => STRINGS[h?.language] || STRINGS[h?.language?.split("-")[0]] || STRINGS.en;
let uidSeq = 0;

// The element just clicked stays under the pointer when a card above it folds: the page is moved by as much.
// Safari has no scroll anchoring, and Chromium's own correction is off for the time of the fold, or both would add up.
function keepInPlace(card, target, draw) {
  const at = target?.getBoundingClientRect?.().top;
  let scroller = card;
  while (scroller && !(scroller.scrollHeight > scroller.clientHeight && /auto|scroll/.test(getComputedStyle(scroller).overflowY)))
    scroller = scroller.assignedSlot || scroller.parentElement || scroller.getRootNode().host;
  scroller ||= document.scrollingElement;
  const { overflowAnchor } = scroller.style;
  scroller.style.overflowAnchor = "none";
  draw();
  if (at != null && target.isConnected) scroller.scrollTop += target.getBoundingClientRect().top - at;
  requestAnimationFrame(() => {
    scroller.style.overflowAnchor = overflowAnchor;
  });
}

class Editor extends HTMLElement {
  set hass(h) {
    this._hass = h;
    this._draw();
  }

  setConfig(config) {
    this._config = config;
    this._draw();
  }

  _draw() {
    if (!this._hass || !this._config) return;
    const t = words(this._hass);
    if (!this.form) {
      this.form = document.createElement("ha-form");
      this.append(this.form);
      this.form.addEventListener("value-changed", (e) => {
        e.stopPropagation();
        this._changed(e.detail.value);
      });
    }
    this.form.computeLabel = (field) => t[`ed_${field.name}`] || field.name;
    this.form.schema = [
      { name: "entity", required: true, selector: { entity: { filter: { integration: "dechetteries_france", domain: "sensor" } } } },
      { name: "title", selector: { text: {} } },
      { name: "illustration", selector: { boolean: {} } },
      { name: "animations", selector: { boolean: {} } },
      { name: "illustration_theme", selector: { select: { options: ["auto", "day", "night"].map((value) => ({ value, label: t[`theme_${value}`] })) } } },
      ...(this.mini ? [{ name: "zoom", selector: { boolean: {} } }] : []),
    ];
    this.form.hass = this._hass;
    this.form.data = { ...DEFAULTS, ...this._config };
  }

  // Only what differs from the defaults is written in the card's YAML.
  _changed(value) {
    const config = { ...this._config, ...value };
    for (const [key, v] of Object.entries(config)) {
      if (!(key in this._config) && (v === "" || v == null || v === DEFAULTS[key])) delete config[key];
    }
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
  }
}

class CardBase extends HTMLElement {
  static getConfigElement() {
    return document.createElement("dechetteries-france-card-editor");
  }

  static getStubConfig(hass) {
    const mine = Object.values(hass?.entities || {}).find((e) => e.platform === "dechetteries_france" && e.translation_key === MAIN);
    return { entity: mine?.entity_id || "" };
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._uid = `dech${++uidSeq}`;
    this._shown = {};
    this.open = false;
    this._onOutside = (ev) => {
      const path = ev.composedPath();
      if (!this.open || path.includes(this)) return;
      keepInPlace(this, path[0], () => {
        this.open = false;
        this._render();
      });
    };
  }

  setConfig(config) {
    if (config?.entity !== this._config?.entity) this._wasOpen = null;
    this._config = { ...DEFAULTS, ...config };
    if (this._config.zoom === false) this.open = false;
    this._sig = null;
    this._render();
  }

  // A change of any other entity draws nothing.
  set hass(hass) {
    this._hass = hass;
    if (!this._config) return;
    const sig = [hass?.language, Boolean(hass?.themes?.darkMode), hass?.localize, hass?.entities, ...this._watched().map((id) => hass?.states?.[id])];
    if (this._sig && sig.every((v, i) => v === this._sig[i])) return;
    this._sig = sig;
    this._render();
  }

  get hass() {
    return this._hass;
  }

  getCardSize() {
    return this.mini && !this.open ? 2 : 5;
  }

  getGridOptions() {
    return this.mini && !this.open ? { columns: 6, min_columns: 6 } : { columns: 12, min_columns: 6 };
  }

  connectedCallback() {
    // Captured: the buttons of the other cards keep their clicks to themselves.
    document.addEventListener("click", this._onOutside, true);
    this._render();
  }

  // Back on the page, the card is folded again.
  disconnectedCallback() {
    document.removeEventListener("click", this._onOutside, true);
    this.open = false;
  }

  // A text of the integration: the name of an attribute, or one of its values.
  _name(entityId, path, fallback) {
    const key = this._hass.entities?.[entityId]?.translation_key;
    return (key && this._hass.localize?.(`component.dechetteries_france.entity.sensor.${key}.${path}`)) || fallback;
  }

  // The header and the body are four parts, each written again only when it changes: the scene stays when a figure moves.
  _render() {
    if (!this._config || !this._hass) return;
    const cfg = this._config;
    const t = words(this._hass);
    const dark = Boolean(this._hass.themes?.darkMode);
    const night = cfg.illustration_theme === "auto" ? dark : cfg.illustration_theme === "night";
    const { tone, title, pill, sub, scene, body } = this._view(t);
    const label = t[this.open ? "zoom_out" : "zoom_in"];
    const zoom = this.mini && cfg.zoom ? `<button class="zoom" type="button" title="${label}" aria-label="${label}" aria-expanded="${this.open}"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="${this.open ? COLLAPSE : EXPAND}"/></svg></button>` : "";
    this._fill({
      card: `tone-${tone}${dark ? " dark" : ""}`,
      look: `banner${night ? " night" : ""}${cfg.illustration ? "" : " plain"}`,
      art: cfg.illustration ? `${drawScene({ night, uid: this._uid, ...scene })}<div class="scrim"></div>` : "",
      head: `<div class="head"><div class="badge">${BADGE}</div><div class="titles"><div class="name">${esc(title)}</div><div class="trow"><span class="pill"><span class="dot"></span>${esc(pill)}</span>${sub ? `<span class="sub">${esc(sub)}</span>` : ""}</div></div></div>${zoom}`,
      body: this.mini && !this.open ? "" : `<div class="body">${body()}</div>`,
    });
    // Not known, for the time of a restart: the last state known stays the one to compare with.
    if (scene.open == null) return;
    if (this._wasOpen != null && this._wasOpen !== scene.open) this._play("moving");
    this._wasOpen = scene.open;
  }

  // Plays an animation once: its class goes away with it, so that nothing replays it when the card is drawn again.
  _play(name) {
    const scene = this.shadowRoot.querySelector(".scene");
    if (!scene?.getAnimations) return;
    scene.classList.add(name);
    Promise.allSettled(scene.getAnimations({ subtree: true }).map((a) => a.finished)).then(() => scene.classList.remove(name));
  }

  _fill(parts) {
    const before = this._shown;
    if (Object.keys(parts).every((k) => parts[k] === before[k])) return;
    this._shown = parts;
    let card = this.shadowRoot.querySelector("ha-card");
    if (!card) {
      const part = (name) => `<div class="part" data-part="${name}"></div>`;
      this.shadowRoot.innerHTML = `<style>.part { display: contents; }${CSS}</style><ha-card><header>${part("art")}${part("head")}</header>${part("body")}</ha-card>`;
      card = this.shadowRoot.querySelector("ha-card");
      card.addEventListener("click", (ev) => {
        if (!ev.target.closest(".zoom")) return;
        this.open = !this.open;
        this._render();
      });
    }
    const focused = this.shadowRoot.activeElement?.className;
    if (parts.card !== before.card) card.className = parts.card;
    if (parts.look !== before.look) card.querySelector("header").className = parts.look;
    for (const name of ["art", "head", "body"]) {
      if (parts[name] !== before[name]) card.querySelector(`[data-part="${name}"]`).innerHTML = parts[name];
    }
    // The button written again keeps the focus.
    if (focused === "zoom" && !this.shadowRoot.activeElement) card.querySelector(".zoom")?.focus({ preventScroll: true });
  }
}

class FullCard extends CardBase {
  _watched() {
    return [this._config.entity];
  }

  // The times are those of the place, whatever the time zone of the screen.
  _when(iso) {
    const at = new Date(iso);
    const day = (d) => d.toLocaleDateString("en-CA", { timeZone: PARIS });
    const near = day(at) === day(new Date()) ? {} : { weekday: "short" };
    return at.toLocaleString(this._hass.language, { ...near, hour: "2-digit", minute: "2-digit", timeZone: PARIS });
  }

  _view(t) {
    const id = this._config.entity;
    const entity = this._hass.states?.[id];
    const a = entity?.attributes || {};
    const state = entity?.state;
    const known = Boolean(state) && !["unknown", "unavailable"].includes(state);
    return {
      tone: state === "open" ? "ok" : "idle",
      title: this._config.title || a.friendly_name || id || "—",
      pill: entity ? this._hass.formatEntityState?.(entity) ?? state : "—",
      sub: a.next_change ? t.until.replace("{time}", this._when(a.next_change)) : a.address,
      // Open, closed, or not known.
      scene: {
        open: known ? state === "open" : null,
        label: known ? this._hass.formatEntityState?.(entity) ?? state : "",
        hour: a.next_change ? this._when(a.next_change) : "",
      },
      body: () => this._details(id, a),
    };
  }

  _details(id, a) {
    const name = (attr) => this._name(id, `state_attributes.${attr}.name`, attr);
    const value = (attr, v) => this._name(id, `state_attributes.${attr}.state.${v}`, v);
    const first = a.week?.[0]?.day;
    const week = (a.week || []).map(({ day, hours }) => {
      const label = new Date(`${day}T12:00:00`).toLocaleDateString(this._hass.language, { weekday: "long" });
      return `<dt class="${day === first ? "today" : ""}">${esc(label)}</dt><dd class="${day === first ? "today" : ""}">${hours.length ? esc(hours.join("  ·  ")) : "—"}</dd>`;
    });
    const hours = week.length ? `<dl class="week">${week.join("")}</dl>` : esc(a.hours || "—");
    const waste = a.materials?.length ? `<div class="tile"><div class="label">${esc(name("materials"))}</div><div class="chips">${a.materials.map((m) => `<span>${esc(value("materials", m))}</span>`).join("")}</div></div>` : "";
    const phone = a.phone && `<a href="tel:${esc(String(a.phone).replace(/[^\d+]/g, ""))}">${esc(a.phone)}</a>`;
    const rows = [
      ["address", esc(a.address)],
      ["phone", phone],
      ["professional_access", a.professional_access == null ? "" : esc(value("professional_access", a.professional_access))],
    ].filter(([, v]) => v).map(([attr, v]) => `<span class="label">${esc(name(attr))}</span><span>${v}</span>`);
    const site = typeof a.website === "string" && /^https?:\/\//i.test(a.website) ? link(a.website, a.website.split("/")[2]) : "";
    return `<div class="tile"><div class="label">${esc(name("hours"))}</div>${hours}</div>${waste}${rows.length ? `<div class="tile rows">${rows.join("")}</div>` : ""}<div class="links">${site}${link("https://dechetterie-horaires.fr/donnees/", "Déchèterie Ouverte · OpenStreetMap · ADEME")}</div>`;
  }
}

class MiniCard extends FullCard {
  mini = true;

  static getConfigElement() {
    const editor = CardBase.getConfigElement();
    editor.mini = true;
    return editor;
  }
}

pickerDefine("dechetteries-france-card-editor", Editor);
for (const [type, Card, name] of [
  ["dechetteries-france-card", FullCard, "Recycling Centres France"],
  ["dechetteries-france-mini-card", MiniCard, "Recycling Centres France Mini"],
]) {
  if (customElements.get(type)) continue;
  pickerDefine(type, Card);
  (window.customCards ??= []).push({
    type,
    name,
    description: "Opening hours, accepted waste and contact of a recycling centre",
    preview: true,
    version: DECHETTERIES_FRANCE_CARD_VERSION,
    documentationURL: "https://github.com/juju35/ha-dechetteries-france",
  });
}
})();
