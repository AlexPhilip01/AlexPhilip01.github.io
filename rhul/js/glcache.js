// three.js r128 describes the vertex layout of every instanced mesh anew each time it is drawn, although the graphics card remembers it (in a vertex array
// object). On this scene that is some 4,000 needless calls a frame. This sits between the library and the card and passes on only what has changed.
export function cacheLayouts(gl) {
  if (!gl || !gl.createVertexArray || gl._layouts) return false; gl._layouts = true;
  const bind = gl.bindBuffer.bind(gl), pointer = gl.vertexAttribPointer.bind(gl), array = gl.bindVertexArray.bind(gl), lose = gl.deleteBuffer.bind(gl), drop = gl.deleteVertexArray.bind(gl), A = gl.ARRAY_BUFFER, known = new Map(), base = {};
  let want = null, real = null, cur = base; const skipped = { n: 0 };
  const settle = () => { if (real !== want) { bind(A, want); real = want; } }; // the buffer is bound only when somebody needs it
  gl.bindBuffer = (t, b) => { if (t === A) want = b; else bind(t, b); };
  gl.bindVertexArray = v => { array(v); if (!v) cur = base; else if (!(cur = known.get(v))) known.set(v, cur = []); };
  gl.vertexAttribPointer = (i, size, type, norm, stride, off) => { if (cur !== base) { const o = cur[i]; if (o && o.b === want && o.s === size && o.t === type && o.n === norm && o.d === stride && o.o === off) { skipped.n++; return; } cur[i] = { b: want, s: size, t: type, n: norm, d: stride, o: off }; } settle(); pointer(i, size, type, norm, stride, off); };
  for (const k of ['bufferData', 'bufferSubData', 'getBufferSubData', 'getBufferParameter', 'vertexAttribIPointer', 'copyBufferSubData']) if (gl[k]) { const f = gl[k].bind(gl); gl[k] = (...a) => { settle(); return f(...a); }; }
  gl.deleteBuffer = b => { lose(b); if (want === b) want = null; if (real === b) real = null; for (const l of known.values()) l.forEach((o, i) => { if (o && o.b === b) l[i] = undefined; }); };
  gl.deleteVertexArray = v => { drop(v); known.delete(v); };
  const forget = () => { known.clear(); want = real = null; cur = base; }; if (gl.canvas && gl.canvas.addEventListener) gl.canvas.addEventListener('webglcontextlost', forget); return skipped;
}
