(() => {
const DECHETTERIES_FRANCE_CARD_VERSION = '1.0.0';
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
const DEFAULTS = { illustration: true, illustration_theme: "auto", zoom: true };
const link = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(text)} ↗</a>`;
const EXPAND = "M10,21V19H6.41L10.91,14.5L9.5,13.09L5,17.59V14H3V21H10M14.5,10.91L19,6.41V10H21V3H14V5H17.59L13.09,9.5L14.5,10.91Z";
const COLLAPSE = "M19.5,3.09L15,7.59V4H13V11H20V9H16.41L20.91,4.5L19.5,3.09M4,13V15H7.59L3.09,19.5L4.5,20.91L9,16.41V20H11V13H4Z";
const BADGE = `<svg width="40" height="40" aria-hidden="true" viewBox="0 0 40 40"><rect width="40" height="40" rx="20" fill="#14675c"/><path stroke="#d4ffa8" stroke-width="4" fill="none" d="M11 21 20 7l7 11m6 5-5 9H13m-4-3-3-5 3-5"/><path fill="#d4ffa8" d="m22 18 9 4-1-10M15 27l-8 5 8 5M3 19l10-6 1 11"/></svg>`;

const STRINGS = {
  en: {"ed_title": "Title", "ed_illustration": "Show illustration", "ed_illustration_theme": "Illustration theme", "ed_zoom": "Detail button", "theme_auto": "Automatic (follows the theme)", "theme_day": "Day", "theme_night": "Night", "zoom_in": "Show the full card", "zoom_out": "Back to the compact view", "ed_entity": "Entity", "until": "until {time}"},
  fr: {"ed_title": "Titre", "ed_illustration": "Afficher l'illustration", "ed_illustration_theme": "Thème de l'illustration", "ed_zoom": "Bouton de détails", "theme_auto": "Automatique (suit le thème)", "theme_day": "Jour", "theme_night": "Nuit", "zoom_in": "Afficher la carte complète", "zoom_out": "Revenir à la vue compacte", "ed_entity": "Entité", "until": "jusqu'à {time}"},
  de: {"ed_title": "Titel", "ed_illustration": "Illustration anzeigen", "ed_illustration_theme": "Illustrationsmotiv", "ed_zoom": "Detail-Schaltfläche", "theme_auto": "Automatisch (folgt dem Design)", "theme_day": "Tag", "theme_night": "Nacht", "zoom_in": "Vollständige Karte anzeigen", "zoom_out": "Zurück zur kompakten Ansicht", "ed_entity": "Entität", "until": "bis {time}"},
  es: {"ed_title": "Título", "ed_illustration": "Mostrar ilustración", "ed_illustration_theme": "Tema de la ilustración", "ed_zoom": "Botón de detalle", "theme_auto": "Automático (sigue el tema)", "theme_day": "Día", "theme_night": "Noche", "zoom_in": "Mostrar la tarjeta completa", "zoom_out": "Volver a la vista compacta", "ed_entity": "Entidad", "until": "hasta {time}"},
  it: {"ed_title": "Titolo", "ed_illustration": "Mostra illustrazione", "ed_illustration_theme": "Tema dell'illustrazione", "ed_zoom": "Pulsante dettagli", "theme_auto": "Automatico (segue il tema)", "theme_day": "Giorno", "theme_night": "Notte", "zoom_in": "Mostra la scheda completa", "zoom_out": "Torna alla vista compatta", "ed_entity": "Entità", "until": "fino a {time}"},
  nl: {"ed_title": "Titel", "ed_illustration": "Illustratie tonen", "ed_illustration_theme": "Illustratiethema", "ed_zoom": "Detailknop", "theme_auto": "Automatisch (volgt het thema)", "theme_day": "Dag", "theme_night": "Nacht", "zoom_in": "Volledige kaart tonen", "zoom_out": "Terug naar compacte weergave", "ed_entity": "Entiteit", "until": "tot {time}"},
  pt: {"ed_title": "Título", "ed_illustration": "Mostrar ilustração", "ed_illustration_theme": "Tema da ilustração", "ed_zoom": "Botão de detalhes", "theme_auto": "Automático (segue o tema)", "theme_day": "Dia", "theme_night": "Noite", "zoom_in": "Mostrar cartão completo", "zoom_out": "Voltar à vista compacta", "ed_entity": "Entidade", "until": "até {time}"},
  pl: {"ed_title": "Tytuł", "ed_illustration": "Pokaż ilustrację", "ed_illustration_theme": "Motyw ilustracji", "ed_zoom": "Przycisk szczegółów", "theme_auto": "Automatyczny (zgodny z motywem)", "theme_day": "Dzień", "theme_night": "Noc", "zoom_in": "Pokaż pełną kartę", "zoom_out": "Wróć do widoku kompaktowego", "ed_entity": "Encja", "until": "do {time}"},
  ro: {"ed_title": "Titlu", "ed_illustration": "Afișează ilustrația", "ed_illustration_theme": "Tema ilustrației", "ed_zoom": "Buton de detalii", "theme_auto": "Automat (urmează tema)", "theme_day": "Zi", "theme_night": "Noapte", "zoom_in": "Afișează cardul complet", "zoom_out": "Înapoi la vizualizarea compactă", "ed_entity": "Entitate", "until": "până {time}"},
  da: {"ed_title": "Titel", "ed_illustration": "Vis illustration", "ed_illustration_theme": "Illustrationstema", "ed_zoom": "Detaljeknap", "theme_auto": "Automatisk (følger temaet)", "theme_day": "Dag", "theme_night": "Nat", "zoom_in": "Vis fuldt kort", "zoom_out": "Tilbage til kompakt visning", "ed_entity": "Entitet", "until": "indtil {time}"},
  sv: {"ed_title": "Titel", "ed_illustration": "Visa illustration", "ed_illustration_theme": "Illustrationstema", "ed_zoom": "Detaljknapp", "theme_auto": "Automatisk (följer temat)", "theme_day": "Dag", "theme_night": "Natt", "zoom_in": "Visa fullständigt kort", "zoom_out": "Tillbaka till kompakt vy", "ed_entity": "Entitet", "until": "till {time}"},
  bg: {"ed_title": "Заглавие", "ed_illustration": "Покажи илюстрация", "ed_illustration_theme": "Тема на илюстрацията", "ed_zoom": "Бутон за подробности", "theme_auto": "Автоматично (следва темата)", "theme_day": "Ден", "theme_night": "Нощ", "zoom_in": "Покажи пълната карта", "zoom_out": "Назад към компактния изглед", "ed_entity": "Обект", "until": "до {time}"},
  ru: {"ed_title": "Заголовок", "ed_illustration": "Показать иллюстрацию", "ed_illustration_theme": "Тема иллюстрации", "ed_zoom": "Кнопка подробностей", "theme_auto": "Автоматически (следует теме)", "theme_day": "День", "theme_night": "Ночь", "zoom_in": "Показать полную карточку", "zoom_out": "Вернуться к компактному виду", "ed_entity": "Объект", "until": "до {time}"},
  uk: {"ed_title": "Заголовок", "ed_illustration": "Показати ілюстрацію", "ed_illustration_theme": "Тема ілюстрації", "ed_zoom": "Кнопка деталей", "theme_auto": "Автоматично (за темою)", "theme_day": "День", "theme_night": "Ніч", "zoom_in": "Показати повну картку", "zoom_out": "Повернутися до компактного вигляду", "ed_entity": "Сутність", "until": "до {time}"},
  hu: {"ed_title": "Cím", "ed_illustration": "Illusztráció megjelenítése", "ed_illustration_theme": "Illusztráció témája", "ed_zoom": "Részletek gomb", "theme_auto": "Automatikus (követi a témát)", "theme_day": "Nappal", "theme_night": "Éjszaka", "zoom_in": "Teljes kártya megjelenítése", "zoom_out": "Vissza a kompakt nézethez", "ed_entity": "Entitás", "until": "eddig: {time}"},
  sk: {"ed_title": "Názov", "ed_illustration": "Zobraziť ilustráciu", "ed_illustration_theme": "Téma ilustrácie", "ed_zoom": "Tlačidlo podrobností", "theme_auto": "Automaticky (podľa témy)", "theme_day": "Deň", "theme_night": "Noc", "zoom_in": "Zobraziť celú kartu", "zoom_out": "Späť na kompaktné zobrazenie", "ed_entity": "Entita", "until": "do {time}"},
  cs: {"ed_title": "Název", "ed_illustration": "Zobrazit ilustraci", "ed_illustration_theme": "Motiv ilustrace", "ed_zoom": "Tlačítko podrobností", "theme_auto": "Automaticky (podle motivu)", "theme_day": "Den", "theme_night": "Noc", "zoom_in": "Zobrazit celou kartu", "zoom_out": "Zpět na kompaktní zobrazení", "ed_entity": "Entita", "until": "do {time}"},
  sl: {"ed_title": "Naslov", "ed_illustration": "Prikaži ilustracijo", "ed_illustration_theme": "Tema ilustracije", "ed_zoom": "Gumb za podrobnosti", "theme_auto": "Samodejno (sledi temi)", "theme_day": "Dan", "theme_night": "Noč", "zoom_in": "Prikaži celotno kartico", "zoom_out": "Nazaj na kompaktni pogled", "ed_entity": "Entiteta", "until": "do {time}"},
  lv: {"ed_title": "Nosaukums", "ed_illustration": "Rādīt ilustrāciju", "ed_illustration_theme": "Ilustrācijas tēma", "ed_zoom": "Detalizācijas poga", "theme_auto": "Automātiski (seko tēmai)", "theme_day": "Diena", "theme_night": "Nakts", "zoom_in": "Rādīt pilnu kartīti", "zoom_out": "Atpakaļ uz kompakto skatu", "ed_entity": "Vienība", "until": "līdz {time}"},
  el: {"ed_title": "Τίτλος", "ed_illustration": "Εμφάνιση εικονογράφησης", "ed_illustration_theme": "Θέμα εικονογράφησης", "ed_zoom": "Κουμπί λεπτομερειών", "theme_auto": "Αυτόματα (ακολουθεί το θέμα)", "theme_day": "Ημέρα", "theme_night": "Νύχτα", "zoom_in": "Εμφάνιση πλήρους κάρτας", "zoom_out": "Επιστροφή στη συμπαγή προβολή", "ed_entity": "Οντότητα", "until": "έως {time}"},
  sr: {"ed_title": "Наслов", "ed_illustration": "Прикажи илустрацију", "ed_illustration_theme": "Тема илустрације", "ed_zoom": "Дугме за детаље", "theme_auto": "Аутоматски (прати тему)", "theme_day": "Дан", "theme_night": "Ноћ", "zoom_in": "Прикажи целу картицу", "zoom_out": "Назад на сажети приказ", "ed_entity": "Ентитет", "until": "до {time}"},
  "sr-Latn": {"ed_title": "Naslov", "ed_illustration": "Prikaži ilustraciju", "ed_illustration_theme": "Tema ilustracije", "ed_zoom": "Dugme za detalje", "theme_auto": "Automatski (prati temu)", "theme_day": "Dan", "theme_night": "Noć", "zoom_in": "Prikaži celu karticu", "zoom_out": "Nazad na sažeti prikaz", "ed_entity": "Entitet", "until": "do {time}"},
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
.banner .scene { position: absolute; inset: 0 0 auto auto; width: max(100%, 420px); height: 90px; display: block; pointer-events: none; }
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

@container dfcard (max-width: 340px) {
  .head { max-width: 100%; }
  .banner .scene, .banner .scrim { display: none; }
  .grid { grid-template-columns: 1fr; }
}
.week { display: grid; grid-template-columns: auto 1fr; gap: 3px 14px; font-size: 13px; margin: 0; }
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
function drawScene({ night, uid }) {
const bin=(x,color,mark)=>`<g transform="translate(${x} 55)"><path fill="${color}" d="M0 0h44l-5 25H5Z"/><path d="M2 3h40M8 7l2 15m26-15-2 15" stroke="#1b3544" stroke-width="3" opacity=".35"/><path d="M1 0h42" stroke="#224555" stroke-width="3"/><rect x="14" y="6" width="16" height="14" rx="3" fill="#fff"/><path fill="none" stroke="#314854" stroke-width="1.6" d="${mark}"/></g>`;
const van=`<g transform="translate(230 51)"><path fill="#f3f5e8" d="M0 24V2h34v6h12l9 10v6Z"/><path fill="#486579" d="M37 10h8l6 7H37Z"/><path stroke="#208572" stroke-width="3" d="M1 17h30"/><circle cx="11" cy="24" r="6" fill="#1e3341"/><circle cx="43" cy="24" r="6" fill="#1e3341"/><path stroke="#c3d6da" stroke-width="4" d="M9 24h4m28 0h4"/></g>`;
return `<svg xmlns="http://www.w3.org/2000/svg" class="scene" viewBox="0 0 420 90" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
<defs><linearGradient id="${uid}"><stop stop-color="${night?'#192a38':'#effaf5'}"/><stop offset="1" stop-color="${night?'#28466e':'#8ad6ec'}"/></linearGradient></defs>
<path fill="${night ? '#192a38' : '#effaf5'}" d="M-1600 0H1V90H-1600z"/>
<path fill="url(#${uid})" d="M0 0h420v90H0z"/>
<circle cx="266" cy="22" r="13" fill="${night?'#fdf6cf':'#ffce68'}"/>
<path stroke="${night?'#8aa5ba':'#f2ffff'}" stroke-linecap="round" stroke-width="3" d="M197 27h39m-20-4h11m82-11h29"/>
<path d="M130 82Q246 23 420 41v43Z" fill="${night?'#265559':'#7bbb8b'}"/>
<path fill="${night?'#36526b':'#ebf3ee'}" d="M292 19h119v50H292z"/>
<path fill="#284555" d="M284 18h136v6H284zM301 34h35v34h-35zm39 0h35v34h-35zm39 0h25v34h-25z"/>
<path stroke="${night?'#ffd88d':'#529490'}" stroke-width="4" d="M303 29h32m6 0h32m7 0h23"/>
<path d="M152 83L271 62h149v23Z" fill="${night?'#384352':'#91a3a9'}"/>
<path d="M184 81l77-13" stroke="white" stroke-dasharray="9 6"/>
${van}
${bin(288,'#feb43b','M17 11l5-3 5 3-5 3Z M17 11v5l5 2 5-2v-5m-5 3v4')+bin(332,'#2cb69f','M21 8h2v3l2 2v5h-6v-5l2-2Z')+bin(376,'#5e93dd','M18 9h8v8h-8zM20 12h4m-4 2h4')}
<path d="M-1600 84H420v6H-1600z" fill="#234a52"/></svg>`;
}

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
    return {
      tone: state === "open" ? "ok" : "idle",
      title: this._config.title || a.friendly_name || id || "—",
      pill: entity ? this._hass.formatEntityState?.(entity) ?? state : "—",
      sub: a.next_change ? t.until.replace("{time}", this._when(a.next_change)) : a.address,
      scene: {},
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
