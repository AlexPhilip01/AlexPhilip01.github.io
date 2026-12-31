// Small controls for the settings panel: a row of choices, of which one is chosen, and the sound faders.
// segments(host, [[id, label]...], pick, labelledBy) -> { set(id), disable(yes) }. Arrow keys move along the row, as in any radio group.
export function segments(host, options, pick, labelledBy) {
  const bs = {}; host.setAttribute('role', 'radiogroup'); if (labelledBy) host.setAttribute('aria-labelledby', labelledBy); else host.setAttribute('aria-label', host.previousElementSibling ? host.previousElementSibling.textContent : '');
  for (const [id, label] of options) { const b = bs[id] = document.createElement('button'); b.type = 'button'; b.textContent = label; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false'); b.tabIndex = -1; b.dataset.id = id; b.addEventListener('click', () => pick(id)); host.appendChild(b); }
  host.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); const l = [...host.children], i = l.indexOf(document.activeElement), n = l[(i + d + l.length) % l.length]; n.focus(); n.click(); });
  return { set(id) { for (const k in bs) { const on = k === id; bs[k].setAttribute('aria-checked', String(on)); bs[k].tabIndex = on ? 0 : -1; } }, disable(v) { for (const k in bs) bs[k].disabled = v; } };
}
// faders(host, [[id, label]...], values 0..1, change(id, v)) -> { set(id, v) }
export function faders(host, list, change) {
  const F = {}; for (const [id, label] of list) { const l = document.createElement('label'), s = document.createElement('span'), r = document.createElement('input'), o = document.createElement('output'); l.className = 'fader'; s.textContent = label; r.type = 'range'; r.min = 0; r.max = 100; r.step = 1; r.id = id === 'master' ? 'volume' : 'vol-' + id; r.setAttribute('aria-label', label + ' volume'); l.append(s, r, o); host.appendChild(l); F[id] = v => { const p = Math.round(v * 100); if (+r.value !== p) r.value = p; r.style.setProperty('--v', p + '%'); o.textContent = p + '%'; r.setAttribute('aria-valuetext', p + ' per cent'); }; r.addEventListener('input', () => { change(id, r.value / 100); F[id](r.value / 100); }); r.addEventListener('keydown', e => e.stopPropagation()); }
  return { set: (id, v) => F[id](v) };
}
