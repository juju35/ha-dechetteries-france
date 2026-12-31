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

function centre(night,alt=false){
const bin=(x,color,mark)=>`<g transform="translate(${x} 55)"><path fill="${color}" d="M0 0h44l-5 25H5Z"/><path d="M2 3h40M8 7l2 15m26-15-2 15" stroke="#1b3544" stroke-width="3" opacity=".35"/><path d="M1 0h42" stroke="#224555" stroke-width="3"/><rect x="14" y="6" width="16" height="14" rx="3" fill="#fff"/><path fill="none" stroke="#314854" stroke-width="1.6" d="${mark}"/></g>`;
const van=`<g transform="translate(230 51)"><path fill="#f3f5e8" d="M0 24V2h34v6h12l9 10v6Z"/><path fill="#486579" d="M37 10h8l6 7H37Z"/><path stroke="#208572" stroke-width="3" d="M1 17h30"/><circle cx="11" cy="24" r="6" fill="#1e3341"/><circle cx="43" cy="24" r="6" fill="#1e3341"/><path stroke="#c3d6da" stroke-width="4" d="M9 24h4m28 0h4"/></g>`;
return `<svg xmlns="http://www.w3.org/2000/svg" class="scene" viewBox="0 0 420 90" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
<defs><linearGradient id="yard"><stop stop-color="${night?'#192a38':'#effaf5'}"/><stop offset="1" stop-color="${night?'#28466e':'#8ad6ec'}"/></linearGradient></defs>
<path fill="url(#yard)" d="M0 0h420v90H0z"/>
<circle cx="266" cy="22" r="13" fill="${night?'#fdf6cf':'#ffce68'}"/>
<path stroke="${night?'#8aa5ba':'#f2ffff'}" stroke-linecap="round" stroke-width="3" d="M197 27h39m-20-4h11m82-11h29"/>
<path d="M130 82Q246 23 420 41v43Z" fill="${night?'#265559':'#7bbb8b'}"/>
<path fill="${night?'#36526b':'#ebf3ee'}" d="M292 19h119v50H292z"/>
<path fill="#284555" d="M284 18h136v6H284zM301 34h35v34h-35zm39 0h35v34h-35zm39 0h25v34h-25z"/>
<path stroke="${night?'#ffd88d':'#529490'}" stroke-width="4" d="M303 29h32m6 0h32m7 0h23"/>
<path d="M152 83L271 62h149v23Z" fill="${night?'#384352':'#91a3a9'}"/>
<path d="M184 81l77-13" stroke="white" stroke-dasharray="9 6"/>
${alt?'':van}
${bin(alt?250:288,'#feb43b','M17 11l5-3 5 3-5 3Z M17 11v5l5 2 5-2v-5m-5 3v4')+bin(332,'#2cb69f','M21 8h2v3l2 2v5h-6v-5l2-2Z')+bin(376,'#5e93dd','M18 9h8v8h-8zM20 12h4m-4 2h4')}
<path d="M0 84h420v6H0z" fill="#234a52"/></svg>`;
}

const esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
class Editor extends HTMLElement {
  set hass(h){ this.h=h;this.draw() }
  setConfig(c){ this.c=c;this.draw() }
  draw(){
    if(!this.h||!this.c)return;
    if(!this.form){
      this.form=document.createElement('ha-form');
      this.append(this.form);
      this.form.schema=[{name:'entity',selector:{entity:{domain:'sensor'}}},{name:'title',selector:{text:{}}},{name:'illustration',selector:{boolean:{}}}];
      this.form.addEventListener('value-changed',e=>this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:{...this.c,...e.detail.value}},bubbles:true,composed:true})));
    }
    this.form.hass=this.h;
    this.form.data={illustration:true,...this.c};
  }
}
class LocalCard extends HTMLElement {
  static getStubConfig(hass){
    return {entity:Object.keys(hass?.states||{}).find(id=>hass.states[id].attributes?.source==='https://dechetterie-horaires.fr/donnees/')||'sensor.centre'};
  }
  static getConfigElement(){return document.createElement('dechetteries-france-card-editor')}
  getCardSize(){return this.mini&&!this.open?1:3}
  constructor(){
    super();
    this.attachShadow({mode:'open'}).innerHTML=`<style>
    :host{display:block;color:var(--primary-text-color);font:14px system-ui}
    ha-card{display:block;overflow:hidden;background:var(--ha-card-background,var(--card-background-color));container-type:inline-size}
    header{position:relative;display:flex;align-items:center;padding:0 12px;gap:10px;height:90px;background:var(--card-background-color)}
    .plain{height:60px}.scene{position:absolute;inset:0;width:100%;height:90px}
    @container (max-width:380px){
      .scene{mask-image:linear-gradient(to right,transparent 28%,#000 68%)}
      header .title{max-width:44%}
    }
    .badge{display:grid;place-items:center;position:relative;width:40px;height:40px;border-radius:50%;background:#71bba642;color:#289078;flex:none}
    .title{position:relative;max-width:49%;min-width:0}
    b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:16px}
    .pill{display:inline-block;margin-top:4px;padding:2px 8px;font-size:12px;border-radius:12px;background:#8192a42e}
    .bad{background:#e5715726;color:var(--error-color,#c45236)}
    .night .bad{color:#ffb1a6;background:#451d26}
    .night article a{color:#85e0d3}
    article{margin:12px;padding:12px;border-radius:10px;background:color-mix(in srgb,currentColor 5%,transparent);line-height:1.55;overflow-wrap:anywhere}
    button,a{margin-left:auto;background:transparent;color:inherit;border:0;cursor:pointer;font:inherit}
    a{display:block;color:var(--primary-color,#288672);margin-top:5px}
    .plain .title{max-width:70%}button{position:relative;font-size:20px}
    @media(prefers-reduced-motion:reduce){*{animation:none}}
    </style><ha-card></ha-card>`;
    this.card=this.shadowRoot.querySelector('ha-card');
    this.card.addEventListener('click',e=>{
      if(e.target.closest('button')){this.open=!this.open;this.render()}
    });
  }
  setConfig(c){this.c=c;this.render()}
  set hass(h){this.h=h;this.render()}
  get hass(){return this.h}
  render(){
    if(!this.h||!this.c)return;
    const entity=this.h.states[this.c.entity],a=entity?.attributes||{};
    const compact=this.mini&&!this.open,plain=compact||this.c.illustration===false;
    const dark=this.h.themes?.darkMode;
    const title=this.c.title||a.friendly_name||this.c.entity;
    const state=entity?this.h.formatEntityState(entity):'—';
    const pro=a.professional_access==null?'':('Pro · '+(a.professional_access?'✓':'×'));
    const website=typeof a.website==='string' && /^https:\/\//i.test(a.website)?`<a href="${esc(a.website)}" target="_blank" rel="noopener noreferrer">${esc(a.website.split('/')[2])} ↗</a>`:'';
    const details=[a.address,a.hours,a.materials,pro,a.access].filter(Boolean).map(esc).join('<br>')+website;
    const html=`<header class="${plain?'plain':''}">${plain?'':centre(dark)}
    <div class="badge"><svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 40 40"><rect width="40" height="40" rx="10" fill="#14675c"/><path stroke="#d4ffa8" stroke-width="4" fill="none" d="M11 21 20 7l7 11m6 5-5 9H13m-4-3-3-5 3-5"/><path fill="#d4ffa8" d="m22 18 9 4-1-10M15 27l-8 5 8 5M3 19l10-6 1 11"/></svg></div><div class="title"><b>${esc(title)}</b>
    <span class="pill ${['prohibited','closed'].includes(entity?.state)?'bad':''}">${esc(state)}</span></div>
    ${this.mini?`<button aria-expanded="${!!this.open}" aria-label="${esc(title)}">${this.open?'−':'+'}</button>`:''}</header>
    ${compact?'':`<article>${details}<a href="https://dechetterie-horaires.fr/donnees/" rel="noopener noreferrer" target="_blank">Déchèterie Ouverte ↗</a></article>`}`;
    if(html===this.previous&&this.dark===dark)return;
    this.dark=dark;
    this.previous=html;
    this.card.classList.toggle("night",!!dark);
    this.card.innerHTML=html;
  }
}
class Mini extends LocalCard {mini=true}
pickerDefine('dechetteries-france-card-editor',Editor);
for(const [type,Card] of [['dechetteries-france-card',LocalCard],['dechetteries-france-mini-card',Mini]]){
  if(customElements.get(type))continue;
  pickerDefine(type,Card);
  (window.customCards??=[]).push({type,name:Card===Mini?'Recycling Centres France Mini':'Recycling Centres France',preview:true,version:DECHETTERIES_FRANCE_CARD_VERSION,documentationURL:'https://github.com/juju35/ha-dechetteries-france'});
}
})();
