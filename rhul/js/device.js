// What kind of device is this, and what should it start with? Only the starting point: the picture is adjusted while it runs, and whatever the visitor chooses in Settings is kept.
// Decided from the size of the screen, the kind of pointer and the name of the graphics processor. Nothing is sent anywhere.
const mm = q => matchMedia(q).matches, touch = mm('(pointer: coarse)'), short = Math.min(screen.width || innerWidth, screen.height || innerHeight);
export const coarse = touch;
// a phone is a phone when it is held sideways too
export const isPhone = mm('(max-width: 760px)') || (touch && Math.min(short, innerWidth, innerHeight) < 600);
// maxPR: how many pixels are drawn for each of the page, at most; shadow: size of the shadow picture; look: effects to begin with
const PROFILES = {
  desktop: { name: 'Desktop with a strong graphics processor', maxPR: 2, shadow: 2048, look: 'full' },
  laptop: { name: 'Standard laptop', maxPR: 1.5, shadow: 2048, look: 'light' },
  tablet: { name: 'Tablet', maxPR: 1.5, shadow: 1024, look: 'light' },
  phone: { name: 'Phone', maxPR: 1.5, shadow: 1024, look: 'off' },
  software: { name: 'No graphics processor', maxPR: 1, shadow: 1024, look: 'off' }
};
export function gpuName(gl) { try { const e = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''); } catch (e) { return ''; } }
export function profileFor({ gpu = '', phone = isPhone, touchOnly = touch, memory = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8 } = {}) {
  const key = phone ? 'phone' : /swiftshader|llvmpipe|softpipe|basic render|software/i.test(gpu) ? 'software' : touchOnly ? 'tablet'
    : /\bIntel\b(?!.*\bArc\b)|UHD|Iris|HD Graphics|Mali|Adreno|PowerVR|Radeon\(TM\) Graphics|Vega \d+ Graphics|GeForce (MX|9[0-4]0M)/i.test(gpu) || memory <= 4 || cores <= 4 ? 'laptop' : 'desktop';
  return { key, ...PROFILES[key] };
}
// small things remembered on this device
export const kept = { get(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }, put(k, o) { try { localStorage.setItem(k, JSON.stringify({ ...kept.get(k), ...o })); } catch (e) { /* not allowed here */ } } };
// where the visitor was, in case the page has to start again by itself: when a phone has thrown away its memory, or the graphics processor was reset. For ten minutes, in this tab only
export const place = {
  save(o) { try { sessionStorage.setItem('rhul-place', JSON.stringify({ ...o, at: Date.now() })); } catch (e) { /* not allowed here */ } },
  take() { try { const o = JSON.parse(sessionStorage.getItem('rhul-place')); sessionStorage.removeItem('rhul-place'); return o && Date.now() - o.at < 6e5 && isFinite(o.x) && isFinite(o.z) ? o : null; } catch (e) { return null; } }
};
