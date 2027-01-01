import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const FILE = "custom_components/dechetteries_france/frontend/dechetteries-france-card.js";
const LANGUAGES = ["bg", "cs", "da", "de", "el", "en", "es", "fr", "hu", "it", "lv", "nl", "pl", "pt", "ro", "ru", "sk", "sl", "sr", "sr-Latn", "sv", "uk"];
const code = readFileSync(FILE, "utf8");

// Enough of a page for the card: its parts keep what is written in them.
function load() {
  const registry = new Map();
  const window = {};
  let writes = 0;
  const part = () => ({
    set innerHTML(html) {
      this.html = html;
      writes++;
    },
  });
  class Element {
    attachShadow() {
      let parts = null;
      const header = {};
      const card = { addEventListener() {}, querySelector: (q) => (q === "header" ? header : parts[q.match(/"(\w+)"/)?.[1]]) };
      this.shadowRoot = {
        activeElement: null,
        querySelector: () => (parts ? card : null),
        set innerHTML(html) {
          this.html = html;
          parts = { art: part(), head: part(), body: part() };
        },
      };
      this.parts = () => parts;
      this.card = card;
      return this.shadowRoot;
    }
  }
  runInNewContext(code.replace(/\}\)\(\);\s*$/, "window.exposed = { STRINGS, CSS, drawScene };\n})();"), {
    window,
    HTMLElement: Element,
    customElements: { get: (k) => registry.get(k), define: (k, v) => registry.set(k, v) },
    document: { addEventListener() {}, removeEventListener() {} },
  });
  return { registry, window, writes: () => writes };
}

const hass = (states, extra = {}) => ({ language: "en", themes: {}, states, entities: {}, formatEntityState: (e) => e.state, ...extra });

test("both cards and their editor are registered", () => {
  const { registry, window } = load();
  assert.deepEqual([...registry.keys()], ["dechetteries-france-card-editor", "dechetteries-france-card", "dechetteries-france-mini-card"]);
  assert.equal(window.customCards.length, 2);
});

test("the strings exist in the 22 languages", () => {
  const { STRINGS } = load().window.exposed;
  assert.deepEqual(Object.keys(STRINGS).sort(), [...LANGUAGES].sort());
  for (const language of LANGUAGES) assert.deepEqual(Object.keys(STRINGS[language]).sort(), Object.keys(STRINGS.en).sort(), language);
});

test("charter: 90 px header never enlarged, 40 px badge, 10 px tiles, no round halo", () => {
  const { CSS, drawScene } = load().window.exposed;
  assert.match(CSS, /\.banner \{[^}]*height: 90px/);
  assert.match(CSS, /\.banner \.scene \{[^}]*width: max\(100%, \d+px\)/);
  assert.match(CSS, /\.badge \{[^}]*width: 40px; height: 40px/);
  assert.match(code, /const BADGE = `<svg class="icon" viewBox="0 0 24 24"[^`]*fill="currentColor"/);
  assert.match(CSS, /\.tile \{[^}]*border-radius: 10px/s);
  for (const night of [false, true]) {
    for (const open of [true, false, null]) {
      const svg = drawScene({ night, uid: "t1", open, label: "<Open>", hour: "18:00" });
      assert.doesNotMatch(svg, /radialGradient|undefined|NaN|<Open>|@/);
      assert.doesNotMatch(drawScene({ night, uid: "t2", open, label: "", hour: "" }), /t1/);
    }
  }
});

test("the gate is open only when the centre is known to be open", () => {
  const { registry } = load();
  const art = (state) => {
    const el = new (registry.get("dechetteries-france-card"))();
    el.setConfig({ entity: "sensor.c" });
    el.hass = hass(state ? { "sensor.c": { state, attributes: {} } } : {});
    return el.parts().art.html;
  };
  assert.match(art("open"), /#3bd06f/);
  assert.match(art("closed"), /#ff5a4a/);
  for (const state of ["unknown", "unavailable", null]) assert.doesNotMatch(art(state), /#3bd06f|#ff5a4a/);
});

const CENTRE = {
  state: "open",
  attributes: {
    friendly_name: "<Centre>",
    address: "Rue",
    materials: ["bois"],
    phone: "02 99",
    website: "javascript:alert(1)",
    next_change: "2027-01-04T17:00:00Z",
    week: [{ day: "2027-01-04", hours: ["09:00–18:00"] }, { day: "2027-01-05", hours: [] }],
  },
};

test("what the sensor says is shown, escaped, and written once", () => {
  const { registry, writes } = load();
  const el = new (registry.get("dechetteries-france-card"))();
  el.setConfig({ entity: "sensor.c" });
  el.hass = hass({ "sensor.c": CENTRE });
  const { head, body } = el.parts();
  assert.match(head.html, /&lt;Centre&gt;/);
  assert.match(head.html, /until .*(6:00|18:00)/);
  assert.match(body.html, /Monday<\/dt><dd class="today">09:00–18:00/);
  assert.match(body.html, /href="tel:0299"/);
  assert.doesNotMatch(body.html, /javascript:/);
  const before = writes();
  el.hass = hass({ "sensor.c": { ...CENTRE } });
  assert.equal(writes(), before);
});

test("without a schedule or an entity, nothing is made up", () => {
  const { registry } = load();
  for (const states of [{}, { "sensor.c": { state: "unknown", attributes: {} } }]) {
    const el = new (registry.get("dechetteries-france-card"))();
    el.setConfig({ entity: "sensor.c" });
    el.hass = hass(states);
    assert.doesNotMatch(el.parts().head.html + el.parts().body.html, /undefined|null|NaN/);
  }
});

test("the barrier moves once, when the centre opens or closes", () => {
  const { registry } = load();
  const Card = registry.get("dechetteries-france-card");
  const card = new Card();
  const played = [];
  card._play = (name) => played.push(name);
  const show = (state, entity = "sensor.a") => {
    card.hass = hass({ [entity]: { state, attributes: {} } });
    return played.splice(0).length;
  };
  card.setConfig({ entity: "sensor.a" });
  assert.equal(show("closed"), 0, "the first state");
  assert.equal(show("closed"), 0);
  assert.equal(show("open"), 1);
  assert.equal(show("unavailable"), 0);
  assert.equal(show("open"), 0, "back after a restart");
  assert.equal(show("closed"), 1);
  card.setConfig({ entity: "sensor.b" });
  assert.equal(show("open", "sensor.b"), 0, "another centre");
});
