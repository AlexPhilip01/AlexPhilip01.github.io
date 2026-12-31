// The introduction: a welcome, a narrated sequence and the way in. It runs over the finished campus, inside the application's own frame loop.
//
//  * There is one clock: the narration itself. Every picture, title and camera move is worked out from the playing time, frame by frame, so the
//    pictures cannot drift from the words, and replay, skip and a stalled download need no special cases.
//  * No timers and no second loop: main.js calls update() and pose() from its own frame function while the introduction is on.
//  * The campus is not touched. The visitor's car, position, camera and settings stay as they are; main.js simply does not advance them meanwhile.
//  * One <audio> element, made once. Photographs are asked for shortly before they are needed. If one is missing the same place is shown in 3D.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = u => { u = clamp(u); return u * u * (3 - 2 * u); };
const KEY = 'rhul-introduction';

// When each part is on, in seconds of narration. The phrases are in assets/intro/narration.json; the test intro.js checks one against the other.
export const SCENES = [
  { id: 'welcome', from: 0, to: 6.3 },         // "Welcome to ... Explore a detailed interactive representation of"
  { id: 'founders', from: 6.3, to: 14.35 },    // "Royal Holloway, University of London. Discover its iconic architecture, campus landmarks,"
  { id: 'professor', from: 14.35, to: 18.15 }, // "academic buildings,"
  { id: 'library', from: 18.15, to: 21.9 },    // "library and surrounding environment."
  { id: 'drive', from: 21.9, to: 23.95 },      // "Drive through the campus,"
  { id: 'foot', from: 23.95, to: 28.5 },       // "explore on foot and discover the places ..."
  { id: 'creator', from: 28.5, to: 35.0 },     // "This independent digital campus experience was designed and developed by Alex Philip."
  { id: 'enter', from: 35.0, to: 1e9 }         // "Welcome to RHUL Digital Campus. Your exploration begins here."
];
const FADE = 0.9, DOOR = 38.4; // a crossfade; when the way in is offered
export const PHOTOS = {
  founders: { file: 'founders-building', sizes: [1280, 2240], ratio: 2673 / 1766, alt: "The South Quadrangle of Founder's Building, red brick and white stone under a blue sky, with the statue of Thomas and Jane Holloway", by: 'David Iliff', licence: 'CC BY-SA 3.0', url: 'https://creativecommons.org/licenses/by-sa/3.0/', page: 'https://commons.wikimedia.org/wiki/File:Founder%27s_Building,_Royal_Holloway,_University_of_London_-_Diliff.jpg' },
  professor: { file: 'professor-chris-mitchell.jpg', alt: 'Professor Chris Mitchell in front of shelves of books' },
  library: { file: 'library-night', sizes: [1280, 2240], ratio: 2353 / 1766, alt: 'The library in the Emily Wilding Davison Building at night, its lit windows reflected in the wet paving of the square', by: 'GeorgeHoneywood', licence: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/', page: 'https://commons.wikimedia.org/wiki/File:View_of_Davidson_Building_at_night,_RHUL.jpg' }
};

const credit = p => `<p class="i-credit">Photograph: <a href="${p.page}" target="_blank" rel="noopener">${p.by}</a>, <a href="${p.url}" target="_blank" rel="noopener">${p.licence}</a>, cropped</p>`;
const icon = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const SPEAKER = '<path d="M4.500 9.500v5h3.200l4.300 3.700V5.800L7.700 9.500z"/>', LOUD = icon(SPEAKER + '<path d="M15.500 9.200a4 4 0 0 1 0 5.600M18 6.800a7.400 7.400 0 0 1 0 10.400"/>'), QUIET = icon(SPEAKER + '<path d="m16 9.800 4.400 4.400M20.400 9.800 16 14.200"/>');
const mark = `<span class="i-crest"><img src="rhul/assets/Royal-Holloway-RHUL-logo.png" width="350" height="250" alt="Royal Holloway, University of London crest"></span>`;

const HTML = `
  <div class="i-shade" aria-hidden="true"></div>
  <figure class="i-scene" data-scene="founders"><div class="i-pic"></div><figcaption class="i-title"><h2>Founder’s Building</h2><i></i><p>An iconic landmark of Royal Holloway.</p></figcaption>${credit(PHOTOS.founders)}</figure>
  <figure class="i-scene" data-scene="professor"><div class="i-lines" aria-hidden="true"></div><div class="i-panel"><div class="i-pic"></div><figcaption class="i-title"><h2>Professor<br>Chris Mitchell</h2><i></i><p>Information Security Professor</p><small>Shown as a tribute. No endorsement of this project, or part in it, is implied.</small></figcaption></div></figure>
  <figure class="i-scene" data-scene="library"><div class="i-pic"></div><figcaption class="i-title"><h2>Royal Holloway Library</h2><i></i><p>A place for learning, research and discovery.</p></figcaption>${credit(PHOTOS.library)}</figure>
  <div class="i-dip" aria-hidden="true"></div>
  <div class="i-plate" data-part="welcome">${mark}<p class="i-uni"><b>Royal Holloway</b><span>University of London</span></p><p class="i-name">RHUL Digital Campus</p></div>
  <div class="i-plate" data-part="creator"><p class="i-by">Built by</p><p class="i-name big">Alex Philip</p><i></i><p class="i-own">An independent project. Not an official university service.</p></div>
  <div class="i-plate" data-part="door">${mark}<p class="i-uni"><b>Royal Holloway</b><span>University of London</span></p>
    <h1 class="i-name" id="introName">RHUL Digital Campus</h1>
    <p class="i-note" id="introNote"></p>
    <div class="i-go"><button class="i-btn main" id="introEnter" type="button">Enter RHUL Digital Campus</button><button class="i-btn" id="introPlay" type="button">Play introduction</button></div></div>
  <p class="i-cap" id="introCap" aria-live="off"></p>
  <p class="i-sign">Built by Alex Philip</p>
  <div class="i-bar" role="group" aria-label="Introduction controls">
    <button class="i-ico" id="introMute" type="button" aria-pressed="false"></button>
    <input id="introVol" type="range" min="0" max="100" step="1" aria-label="Narration volume">
    <button class="i-txt" id="introCC" type="button" aria-pressed="false">Captions</button>
    <span class="i-gap"></span>
    <button class="i-txt" id="introReplay" type="button">Replay introduction</button>
    <button class="i-txt" id="introSkip" type="button">Skip introduction</button>
    <button class="i-txt strong" id="introLeave" type="button">Continue to campus</button>
  </div>`;

export class Intro {
  // shots(id, u, out): where the camera is in the 3D campus. onEnter(first): the visitor goes in. hold(v): the campus sound rests meanwhile
  constructor({ base, still, shots, onEnter, hold }) {
    Object.assign(this, { base: base + 'assets/intro/', still, shots, onEnter, hold });
    this.active = false; this.state = 'off'; this.covered = false; this.entered = false; this.t = 0; this.photos = {}; this.opened = null; this.leaving = 0;
    try { this.kept = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { this.kept = {}; }
    this.volume = isFinite(this.kept.volume) ? clamp(+this.kept.volume) : 0.6; this.muted = !!this.kept.muted; this.captions = !!this.kept.captions;
  }
  get seen() { return !!this.kept.seen; }
  keep(o) { Object.assign(this.kept, o); try { localStorage.setItem(KEY, JSON.stringify(this.kept)); } catch (e) { /* not allowed here: the introduction still works */ } }

  build() {
    if (this.el) return; const el = this.el = document.createElement('section'); el.id = 'intro'; el.tabIndex = -1; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Introduction to RHUL Digital Campus'); el.innerHTML = HTML; document.body.appendChild(el);
    const $ = this.$ = id => el.querySelector('#' + id), q = s => el.querySelector(s);
    this.part = { shade: q('.i-shade'), dip: q('.i-dip'), welcome: q('[data-part=welcome]'), creator: q('[data-part=creator]'), door: q('[data-part=door]'), bar: q('.i-bar'), sign: q('.i-sign'), cap: $('introCap') };
    this.scene = {}; for (const f of el.querySelectorAll('.i-scene')) this.scene[f.dataset.scene] = { el: f, pic: f.querySelector('.i-pic'), title: f.querySelector('.i-title'), panel: f.querySelector('.i-panel'), credit: f.querySelector('.i-credit') };
    $('introEnter').onclick = () => this.enter(); $('introLeave').onclick = () => this.enter(); $('introPlay').onclick = () => this.play(); $('introReplay').onclick = () => this.play(); $('introSkip').onclick = () => this.skip();
    $('introMute').onclick = () => { this.muted = !this.muted; if (!this.muted && this.volume === 0) this.volume = 0.6; this.level(true); };
    $('introVol').oninput = e => { this.volume = +e.target.value / 100; this.muted = this.volume === 0; this.level(true); };
    $('introCC').onclick = () => { this.captions = !this.captions; this.keep({ captions: this.captions }); this.level(); };
    // the keys belong to the introduction while it is open; nothing reaches the car
    this.onKey = e => {
      if (!this.active) return; e.stopPropagation(); if (e.key === 'Tab') return this.ring(e); if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape' && !e.repeat) { e.preventDefault(); this.enter(); } else if (e.key.toLowerCase() === 'm' && !e.repeat) $('introMute').click(); else if (/^Arrow|^ $|^Page|^Home$|^End$/.test(e.key) && !/^(INPUT|BUTTON|A)$/.test(e.target.tagName)) e.preventDefault();
    };
    addEventListener('keydown', this.onKey, true);
    addEventListener('visibilitychange', () => { const a = this.audio; if (!a || this.state !== 'playing' || !this.voice) return; if (document.hidden) a.pause(); else a.play().catch(() => this.silent()); }, true); // a hidden page is not talked over
    this.level();
  }
  ring(e) { const L = [...this.el.querySelectorAll('button, input, a[href]')].filter(b => b.offsetParent && getComputedStyle(b).visibility === 'visible' && !b.closest('[aria-hidden=true]')), i = L.indexOf(document.activeElement); if (!L.length) return; if (e.shiftKey ? i <= 0 : i === L.length - 1) { e.preventDefault(); L[e.shiftKey ? L.length - 1 : 0].focus(); } else if (i < 0) { e.preventDefault(); L[0].focus(); } }

  // ---- the voice
  sound() { // made once; the file is fetched whole, so that a replay needs no second download and a missing file is noticed at once
    if (this.ready) return this.ready;
    const a = this.audio = new Audio(); a.preload = 'auto'; this.level();
    a.addEventListener('timeupdate', () => { if (this.state === 'playing' && !a.paused && performance.now() - this.now > 4000) { a.pause(); this.waiting = true; } }); // the browser has stopped drawing this window (another one covers it, or the screen sleeps): the voice waits for the pictures
    return this.ready = Promise.all([fetch(this.base + 'narration.mp3').then(r => { if (!r.ok) throw new Error('narration ' + r.status); return r.blob(); }), fetch(this.base + 'narration.json').then(r => r.json())])
      .then(([b, j]) => { this.phrases = j.phrases; this.length = j.length; a.src = URL.createObjectURL(b); this.voice = true; return true; })
      .catch(e => { console.warn('introduction', e.message); this.voice = false; this.ready = null; if (!this.phrases) return fetch(this.base + 'narration.json').then(r => r.json()).then(j => { this.phrases = j.phrases; }).catch(() => {}).then(() => false); return false; });
  }
  level(save) {
    if (this.audio) { this.audio.volume = this.volume; this.audio.muted = this.muted; } if (save) this.keep({ volume: this.volume, muted: this.muted });
    if (!this.el) return; const m = this.$('introMute'), v = this.$('introVol'); m.innerHTML = this.muted ? QUIET : LOUD; m.setAttribute('aria-pressed', String(this.muted)); m.setAttribute('aria-label', this.muted ? 'Unmute the narration' : 'Mute the narration'); m.title = (this.muted ? 'Unmute' : 'Mute') + ' (M)'; v.value = this.muted ? 0 : Math.round(this.volume * 100); v.style.setProperty('--v', v.value + '%');
    this.$('introCC').setAttribute('aria-pressed', String(this.showing()));
  }
  showing() { return this.captions || this.muted || (this.state === 'playing' && !this.voice); } // without a voice the words are always written
  silent() { this.voice = false; this.clock = null; this.level(); }

  // ---- photographs, one step ahead of the narration
  photo(id) {
    if (this.photos[id]) return this.photos[id]; const p = PHOTOS[id], o = this.photos[id] = { ok: false, at: 0 }, i = new Image(); i.alt = p.alt; i.decoding = 'async'; i.draggable = false;
    if (p.sizes) { i.sizes = `max(100vw, ${Math.round(p.ratio * 100)}vh)`; i.srcset = p.sizes.map(w => `${this.base}${p.file}-${w}.webp ${w}w`).join(', '); i.src = `${this.base}${p.file}-${p.sizes[0]}.webp`; } else i.src = this.base + p.file;
    i.decode().then(() => { o.ok = true; o.at = this.now || 0; this.scene[id].pic.appendChild(i); }).catch(() => { o.failed = true; console.warn('introduction: the photograph for “' + id + '” could not be loaded; the 3D campus is shown instead'); });
    return o;
  }

  // ---- what the visitor can do
  // called when the campus is ready. A first visit starts by itself if the browser lets it speak; otherwise, and on later visits, the welcome waits
  async begin() {
    this.build(); this.now = performance.now(); this.open(); this.door('welcome'); if (this.seen) return; if (!await this.sound() || this.state !== 'welcome') return;
    try { this.audio.currentTime = 0; await this.audio.play(); if (this.state === 'welcome') this.run(); else this.audio.pause(); } catch (e) { this.blocked = true; } // the browser wants a press first: the welcome with its “Play introduction” stays
  }
  open() { if (this.active) return; this.active = true; this.leaving = 0; this.el.hidden = false; this.el.style.opacity = 1; document.body.classList.add('intro-on'); this.hold(true); this.opened = document.activeElement; }
  replay() { this.build(); this.open(); this.dipIn = this.now || performance.now(); this.play(); }
  async play() {
    this.open(); this.state = 'loading'; this.t = 0; this.last = null; const heard = await this.sound(); if (this.state !== 'loading') return;
    if (heard) { try { this.audio.currentTime = 0; await this.audio.play(); } catch (e) { this.voice = false; } if (this.state !== 'loading') { this.audio.pause(); return; } }
    this.run();
  }
  run() { this.state = 'playing'; this.waiting = false; this.now = performance.now(); this.t = 0; this.clock = null; this.photo('founders'); this.keep({ seen: true }); this.level(); this.words(); this.el.focus({ preventScroll: true }); }
  skip() { if (this.audio) this.audio.pause(); this.dipIn = this.now; this.door('end'); }
  door(state) { this.state = state; this.words(); const f = () => { if (this.active) this.$(state === 'welcome' && !this.seen ? 'introPlay' : 'introEnter').focus({ preventScroll: true }); }; this.t = state === 'end' ? 1e3 : 0; this.draw(); f(); }
  words() {
    if (!this.el) return; const S = this.state, N = this.$('introNote'), P = this.$('introPlay'); this.el.dataset.state = S;
    N.textContent = S === 'welcome' ? (this.seen ? 'Welcome back. The campus is ready.' : 'The campus is ready. A short introduction, read by a synthetic voice, takes under a minute.') : 'Your exploration begins here.'; P.textContent = S === 'welcome' && !this.seen ? 'Play introduction' : 'Replay introduction';
    P.classList.toggle('main', S === 'welcome' && !this.seen); this.$('introEnter').classList.toggle('main', !(S === 'welcome' && !this.seen));
  }
  enter() {
    if (!this.active || this.state === 'leaving') return; const first = !this.entered; this.state = 'leaving'; this.leaving = 0; this.from = this.audio && !this.audio.paused ? this.audio.volume : 0; this.keep({ seen: true });
    this.first = first; if (first) { this.entered = true; this.onEnter(true); this.active = false; document.body.classList.remove('intro-on'); this.el.classList.add('going'); } // the first time the camera flies on from here; the overlay fades above it
  }
  // main.js goes on calling this after a first entry until the overlay has gone
  fade(now) {
    if (this.state !== 'leaving') return; if (!this.leaving) this.leaving = now; const u = clamp((now - this.leaving) / (this.still ? 200 : 1100));
    if (this.audio && this.from) this.audio.volume = this.from * (1 - u);
    if (this.first) this.el.style.opacity = 1 - ease(u);
    else if (this.active) { this.part.dip.style.opacity = ease(u * 2.2); if (u > 0.5) { this.active = false; document.body.classList.remove('intro-on'); this.onEnter(false); } } else this.el.style.opacity = 1 - ease(u * 2 - 1);
    if (u < 1) return; if (this.audio) { this.audio.pause(); this.audio.volume = this.volume; } this.state = 'off'; this.el.hidden = true; this.el.classList.remove('going'); this.part.dip.style.opacity = 0; this.hold(false); const b = this.opened; if (b && b.isConnected && b !== document.body && b.offsetParent) b.focus({ preventScroll: true }); else document.getElementById('scene').focus({ preventScroll: true });
  }

  // ---- every frame
  update(now) {
    this.now = now; if (this.state === 'leaving') { this.fade(now); return; }
    if (this.state === 'playing') {
      if (this.waiting) { this.waiting = false; if (this.voice && !document.hidden) this.audio.play().catch(() => this.silent()); }
      if (this.voice) { this.t = this.audio.currentTime; if (this.audio.ended) this.t = Math.max(this.t, this.length); }
      else { if (this.clock == null) this.clock = now - this.t * 1000; this.t = (now - this.clock) / 1000; } // no voice: the same timing by the page's clock, with the words written
      if (this.t > 4) this.photo('professor'); if (this.t > 8.5) this.photo('library');
      if (this.t >= (this.length || 42) - 0.2 && (!this.voice || this.audio.ended)) { this.door('end'); return; }
    }
    this.draw();
  }
  at(id) { const s = SCENES.find(q => q.id === id), t = this.t; return ease((t - s.from + FADE / 2) / FADE) * (1 - ease((t - s.to + FADE / 2) / FADE)); } // half of each crossfade lies on either side of the change
  get current() { return this.state === 'playing' ? SCENES.find(s => this.t < s.to).id : this.state; }
  draw() {
    const P = this.part, t = this.t, on = this.state === 'playing', set = (e, o) => { const v = o < 0.002 ? '0' : o > 0.998 ? '1' : o.toFixed(3); if (e._o === v) return; e._o = v; e.style.opacity = v; e.style.visibility = v === '0' ? 'hidden' : 'visible'; };
    let cover = 0;
    for (const id in this.scene) {
      const S = this.scene[id], s = SCENES.find(q => q.id === id), i = SCENES.indexOf(s), o = on ? ease((t - s.from + FADE / 2) / FADE) * (t > s.to + FADE / 2 ? 0 : 1) * (id === 'library' ? 1 - ease((t - s.to + FADE / 2) / FADE) : 1) : 0, ph = this.photos[id]; set(S.el, o); if (!o) continue; // each photograph fades in over the one before, which leaves only when it is hidden
      const u = clamp((t - s.from) / (s.to - s.from)), k = this.still ? 0 : u, pic = ph && ph.ok ? ease((this.now - ph.at) / 700) : 0; set(S.pic, pic); if (S.credit) set(S.credit, pic);
      if (id !== 'professor') { const [a, b, x, y] = id === 'founders' ? [1.03, 1.10, -1.1, 0.8] : [1.11, 1.03, 0.9, -0.6]; S.pic.style.transform = `translate3d(${(k * x).toFixed(3)}%, ${(k * y).toFixed(3)}%, 0) scale(${(a + (b - a) * k).toFixed(5)})`; cover = Math.max(cover, Math.min(o, pic)); }
      else { S.pic.style.transform = `scale(${(1 + 0.045 * k).toFixed(5)})`; S.panel.style.transform = this.still ? '' : `translate3d(0, ${((1 - ease((t - s.from + 0.3) / 1.6)) * 18).toFixed(2)}px, 0)`; cover = Math.max(cover, o); }
      const g = ease((t - s.from - 0.05) / 1.1), out = i < 0 ? 1 : 1 - ease((t - s.to + 0.55) / 0.5); S.title.style.setProperty('--g', this.still ? 1 : g.toFixed(3)); set(S.title, Math.min(g, out));
    }
    this.covered = cover >= 0.998;
    const door = this.state === 'welcome' || this.state === 'end' || this.state === 'loading' ? 1 : 0, w = on ? 1 - ease((t - 5.7) / 0.7) : 0, c = on ? this.at('creator') * ease((t - 29) / 1) : 0, d = Math.max(door, on ? ease((t - 35.3) / 1) : 0);
    set(P.welcome, w); set(P.creator, c); set(P.door, d); P.door.classList.toggle('wait', on && t < DOOR); P.creator.style.setProperty('--g', this.still ? 1 : ease((t - 30.6) / 1.2).toFixed(3));
    set(P.shade, Math.max(0.12, w, c, d)); set(P.sign, 1 - c);
    if (!this.still) { const z = `scale(${(1.02 - 0.02 * ease(t / 3)).toFixed(4)})`; if (w) P.welcome.style.transform = z; }
    let dip = on && !this.still ? 1 - clamp(Math.abs(t - 23.95) / 0.32) : 0; if (this.dipIn) { const u = (this.now - this.dipIn) / 700; if (u >= 1 || this.still) this.dipIn = 0; else dip = Math.max(dip, 1 - ease(u)); } set(P.dip, dip);
    const ph = on && this.showing() && this.phrases ? this.phrases.filter(q => t >= q.t - 0.1).pop() : null, line = ph && t < ph.end + 0.9 ? this.phrases.filter(q => q.sentence === ph.sentence).map(q => q.text).join(' ') : ''; if (P.cap.textContent !== line) P.cap.textContent = line; set(P.cap, line ? 1 : 0); if (this._cc !== (this._cc = on && this.showing())) this.el.classList.toggle('cc', this._cc); // the titles make room for the written words
  }
  // the camera in the campus, for the parts of the picture where the campus itself is seen
  pose(out) { const id = this.state === 'playing' ? SCENES.find(s => this.t < s.to).id : this.state === 'end' || this.state === 'leaving' ? 'enter' : 'welcome', s = SCENES.find(q => q.id === id), len = id === 'enter' ? 24 : s.to - s.from + (id === 'welcome' ? 4 : 0); let u = this.still ? 0.5 : (this.t - s.from) / len; if (this.state === 'end' || this.state === 'leaving') { if (!this.endAt) this.endAt = this.now - (this.t < 1e3 ? 0 : 7000); u = (this.now - this.endAt) / 24000; if (this.still) u = 0.5; } else this.endAt = 0; if (this.state === 'welcome' || this.state === 'loading') u = this.still ? 0.5 : 0; this.shots(id, clamp(u), out); return out; }
}
