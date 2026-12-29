// The text side of the campus: building and place panels, one search for everything, and the list of places, which needs no 3D view.
import { ENTRIES, SRC, CONF_LABEL } from './info.js';
import { FACTS, FACT_SRC } from './facts.js';
import { ringArea } from './util.js';

export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const link = s => `<a href="${s.url}" target="_blank" rel="noopener">${esc(s.label)}</a>`;
const list = a => '<ul class="plain">' + a.map(t => `<li>${esc(t)}</li>`).join('') + '</ul>';
const TOUR = { label: 'Photographs: official virtual tour', url: 'https://virtualexperience.royalholloway.ac.uk/file_hosting/virtual-tour-2025/life.html' };
export const icon = n => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;

// departments, facilities and access for one building; H is the heading level
export function factsHTML(id, H = 'h3') {
  const f = FACTS[id] || {}, a = f.A; let h = '';
  if (f.D) h += `<${H}>Departments</${H}>${list(f.D)}`;
  if (f.F) h += `<${H}>Facilities</${H}>${list(f.F)}`;
  h += `<${H}>Access</${H}>` + (a ? (a.text.length ? list(a.text) : '') + `<p>${link({ url: a.url, label: /accessable/.test(a.url) ? 'Full AccessAble guide' : 'University access page' })}</p>` : '<p class="quiet">No access survey was found for this building.</p>');
  return h;
}
export const factSources = id => { const f = FACTS[id] || {}; return [f.D && FACT_SRC.D, f.F && FACT_SRC.F].filter(Boolean); };

// ---------------------------------------------------------------- search
const norm = s => s.toLowerCase().replace(/[’']/g, '').replace(/&/g, 'and');
export function buildIndex(places) { return places.map(p => { const f = FACTS[p.id] || {}; return { ...p, n: norm(p.name), alt: (p.alt || []).map(norm), facts: [...(f.D || []).map(t => ['Department', t]), ...(f.F || []).map(t => ['Facility', t])].map(([k, t]) => ({ k, t, n: norm(t) })), text: norm(p.text || '') }; }); }
// how people ask for things that the maps call something else
const ALSO = { food: ['dining', 'kitchen', 'cafe', 'café'], eat: ['dining', 'kitchen', 'cafe', 'café'], coffee: ['cafe', 'café'], doctor: ['gp surgery'], gym: ['fitness'], parking: ['car park'], bus: ['bus stop'], maths: ['mathematics'], cafe: ['café'], shop: ['union shop'], disabled: ['disability', 'blue badge'], careers: ['careers and enterprise'], toilet: ['toilet'] };
export function find(index, q, max = 8) {
  q = norm(q.trim()); if (!q) return []; const qs = [q, ...(ALSO[q] || [])], out = [];
  for (const p of index) { let s = 0, why = ''; for (const w of qs) { if (p.n === w || p.alt.includes(w)) s = Math.max(s, 10); else if (p.n.startsWith(w)) s = Math.max(s, 8); else if (p.n.includes(w)) s = Math.max(s, 7); else if (p.alt.some(a => a.includes(w))) s = Math.max(s, 6); const f = p.facts.find(x => x.n === w) || p.facts.find(x => x.n.includes(w)), v = f ? (f.n === w ? 9 : f.k === 'Department' ? 5.5 : 5) : 0; if (v > s) { s = v; why = f.t; } if (!s && w.length > 2 && p.text.includes(w)) s = 2; } if (s) out.push({ p, s, why }); }
  return out.sort((a, b) => b.s - a.s || a.p.name.length - b.p.name.length).slice(0, max);
}
export function bindSearch(input, box, index, choose) {
  let hits = []; const close = () => { box.hidden = true; input.setAttribute('aria-expanded', 'false'); }; input.setAttribute('aria-controls', box.id); input.setAttribute('aria-expanded', 'false');
  const run = () => { box.innerHTML = ''; hits = find(index, input.value); if (!input.value.trim()) { close(); return; } box.hidden = false; input.setAttribute('aria-expanded', 'true'); if (!hits.length) { box.innerHTML = '<li class="none">Nothing found. Try a building, a department or something like “library”.</li>'; return; } hits.forEach(h => { const li = document.createElement('li'); li.innerHTML = `<button type="button"><b>${esc(h.p.name)}</b><span>${esc(h.why || h.p.sub || '')}</span></button>`; li.firstChild.onclick = () => take(h); box.appendChild(li); }); };
  const take = h => { close(); input.value = ''; choose(h.p); };
  input.addEventListener('keydown', () => { input.dataset.had = input.value; }, true); // Escape empties the field first, and closes the dialog when it is empty
  input.addEventListener('input', run); input.addEventListener('focus', () => { if (input.value) run(); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && hits.length) { e.preventDefault(); take(hits[0]); } else if (e.key === 'ArrowDown' && !box.hidden) { e.preventDefault(); const b = box.querySelector('button'); if (b) b.focus(); } else if (e.key === 'Escape') { input.value = ''; close(); } });
  box.addEventListener('keydown', e => { const b = [...box.querySelectorAll('button')], i = b.indexOf(document.activeElement); if (e.key === 'ArrowDown') { e.preventDefault(); (b[i + 1] || b[0]).focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); (b[i - 1] || input).focus(); } else if (e.key === 'Escape') { e.stopPropagation(); close(); input.focus(); } });
  document.addEventListener('pointerdown', e => { if (!box.hidden && !box.contains(e.target) && e.target !== input) close(); });
}

// ---------------------------------------------------------------- the list of places
// buildings by official name, then the places that are not buildings; parts of one hall are listed once
export function placesFrom(data, extra = []) {
  const byB = {}; ENTRIES.forEach(e => { if (e.ref.building) byB[e.ref.building] = e; }); const out = [], seen = new Set();
  const add = (id, name, e, sub) => { if (seen.has(name)) return; seen.add(name); out.push({ id, name, entry: e || null, sub, alt: e && e.name !== name ? [e.name] : [], text: e ? e.func + ' ' + e.text.join(' ') : '' }); };
  const KIND = { academic: 'Academic building', residential: 'Residential building', social: 'Social building', service: 'Service building' };
  const f = byB.B25; add('B25', f.name, f, 'Listed building, 1879 to 1886');
  for (const b of data.buildings) { if (b.id === 'B25') continue; const e = byB[b.id]; for (const d of b.identities || []) add(b.id, d.name, null, KIND[b.map_class] || 'Campus building'); if (!(b.identities || []).length && (b.name || e)) add(b.id, e ? e.name : b.name, e, KIND[b.map_class] || 'Campus building'); }
  for (const e of ENTRIES) if (!e.ref.building) add('entry:' + e.id, e.name, e, CONF_LABEL[e.conf]); return out.concat(extra);
}
export function fillList(places, act) {
  const ul = document.getElementById('placeList'), box = document.getElementById('placeSearch'), count = document.getElementById('placeCount'), index = buildIndex(places);
  const row = p => { const li = document.createElement('li'), e = p.entry; li.innerHTML = `<details><summary><b>${esc(p.name)}</b><span>${esc((FACTS[p.id] && FACTS[p.id].D ? FACTS[p.id].D.join(', ') : p.sub) || '')}</span></summary><div class="detail"></div></details>`; const d = li.firstChild; d.addEventListener('toggle', () => { const t = d.querySelector('.detail'); if (!d.open || t.innerHTML) return; const src = (e ? e.sources.map(k => SRC[k]).filter(Boolean) : []).concat(factSources(p.id)); t.innerHTML = (e ? `<p>${esc(e.func)}</p>${e.text.map(x => `<p>${esc(x)}</p>`).join('')}` : p.about ? `<p>${esc(p.about)}</p>` : '') + (/^entry:|^pt:/.test(p.id) ? '' : factsHTML(p.id, 'h4')) + (src.length ? '<p class="quiet">Sources: ' + src.map(link).join(' · ') + '</p>' : '') + `<div class="card-actions acts3d"><button class="btn main" type="button">Show in 3D</button><button class="btn" type="button">Drive there</button><button class="btn" type="button">Walk from here</button></div>`; const b = t.querySelectorAll('.card-actions button'); ['show', 'drive', 'walk'].forEach((k, i) => { b[i].onclick = () => act && act(k, p); }); }); return li; };
  const all = places.map(p => ({ p, li: row(p) })).sort((a, b) => a.p.name.localeCompare(b.p.name)); all.forEach(a => ul.appendChild(a.li));
  const run = () => { const q = box.value.trim(), hit = q ? new Set(find(index, q, 999).map(h => h.p.name)) : null; let n = 0; for (const a of all) { a.li.hidden = !!hit && !hit.has(a.p.name); if (!a.li.hidden) n++; } count.textContent = n + (n === 1 ? ' place' : ' places') + (q ? ` for “${q}”` : ''); }; box.addEventListener('input', run); run();
}

// ---------------------------------------------------------------- the panel for one building or place
const sourcesHTML = l => l.length ? '<p class="quiet">Sources: ' + l.map(link).join(' · ') + '</p>' : '';
// where an outline comes from, from the alignment record
function outlineNote(d) {
  const m = (d.align && d.align.matched_to) || '';
  return /^centre and direction/.test(m) ? 'published size, placed from the campus map; newer than the laser survey' : !m ? 'campus map outline, not confirmed by the survey' : /^OpenStreetMap/.test(m) ? (d.outline === 'survey' ? 'OpenStreetMap outline, fitted to the laser survey' : 'campus map outline, moved to match OpenStreetMap') : d.outline === 'survey' ? 'outline read from the laser survey' : 'campus map outline, fitted to survey data';
}
// what the model rests on, from its evidence record
function evidenceNote(d) {
  const v = d.evidence || {}, h = /^surveyed/.test(v.height || ''), f = v.facade;
  return (h ? 'Height from the 2023 national laser survey' : d.published_height ? 'Height as published by Royal Holloway' : 'Height is an estimate') + (f === 'photographs' ? '; façade modelled from public photographs, simplified.' : f === 'aerial' ? '; colour and roof form from an aerial photograph or published description, windows and details estimated.' : '; the façade is a generic estimate.') + (v.uncertain ? ' Not confirmed: ' + v.uncertain + '.' : '');
}
// o: { e: entry, item: building, name, near: text about parking and buses, live: text about a match, archLabel }
export function cardHTML({ e, item, pt, near, live, archLabel, as }) { // as: the name of one of two buildings that are modelled together
  const b = item && item.b ? item.b.data : null, id = item ? item.key : e && e.ref.building, src0 = b ? (b.evidence || {}).name || '' : '', osm = /^OpenStreetMap/.test(src0), named = e ? true : pt ? true : !!(b && b.name);
  const name = as || (e ? e.name : pt ? pt.name : b && b.name ? b.name : 'Building ' + item.key), conf = e ? e.conf : pt || named ? 'map' : 'unnamed';
  let h = `<div class="panel-head"><h2 tabindex="-1">${esc(name)}</h2><button class="btn icon plain" type="button" data-act="close" aria-label="Close panel">${icon('x')}</button></div>`;
  h += `<p><span class="conf conf-${conf}">${esc(e ? CONF_LABEL[e.conf] : pt ? pt.sub : named ? (osm ? 'Named on OpenStreetMap' : CONF_LABEL.map) : 'Name unverified')}</span></p>`;
  if (e) h += `<p><b>${esc(e.func)}</b></p>` + e.text.map(t => `<p>${esc(t)}</p>`).join(''); else if (pt) h += `<p>${esc(pt.about || '')}</p>`; else h += `<p>${esc(archLabel || 'Campus building')}.${named ? '' : ' The campus map shows this building but does not name it.'}</p>`;
  if (as && as !== b.name) h += `<p>Modelled together with its neighbour as one building: ${esc(b.name)}.</p>`; if (live) h += `<div class="live">${live}</div>`;
  h += `<div class="card-actions"><button class="btn main" type="button" data-act="drive">Drive there</button><button class="btn" type="button" data-act="walk">Walk from here</button><button class="btn" type="button" data-act="focus">Look at it</button><button class="btn" type="button" data-act="map">Show on map</button></div>`;
  if (id && (named || !item)) h += factsHTML(id);
  h += `<button class="locator" type="button" data-act="map" aria-label="Location on the campus map: ${esc(name)}"><canvas></canvas></button>` + (near ? `<p class="quiet">${esc(near)}</p>` : '');
  h += `<p><a href="${TOUR.url}" target="_blank" rel="noopener">${TOUR.label}</a></p>`;
  const model = b ? `<p>Footprint about ${Math.round(Math.abs(ringArea(item.rings[0]))).toLocaleString()} m² (${outlineNote(b)}). Modelled as ${item.b.storeys} storey${item.b.storeys > 1 ? 's' : ''}, about ${Math.round(item.height)} m tall.</p><p>${esc(evidenceNote(b))}</p>` : '', nameSrc = !e && b && b.name ? `<p>${osm ? 'Name from OpenStreetMap only: the university maps do not print one.' : 'Name from the university\'s ' + esc(src0) + '.'}</p>` : '', src = (e ? e.sources.map(k => SRC[k]).filter(Boolean) : named && b ? [SRC.rh_map26] : []).concat(factSources(id)).filter((s, i, a) => a.findIndex(x => x.url === s.url) === i);
  h += `<details><summary>Sources and accuracy</summary>${e && e.sig ? `<p>${esc(e.sig)}</p>` : ''}${nameSrc}${model}${sourcesHTML(src)}</details>`; return h;
}
