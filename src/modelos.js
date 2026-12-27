import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Escala: 1 unidad = 10 mm
const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const cepillado = () => { const t = lienzo(512, 512, (g, w, h) => { g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { const v = 100 + Math.random() * 90 | 0; g.fillStyle = `rgba(${v},${v},${v},.35)`; g.fillRect(Math.random() * w - 100, Math.random() * h, 120 + Math.random() * 380, 1); } }); t.colorSpace = T.NoColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(.2, .5); return t; };

export function materiales() {
  const r = cepillado();
  const m = (color, metalness, roughness, extra) => new T.MeshStandardMaterial({ color, metalness, roughness, ...extra });
  return {
    acero: m('#d3dadb', 1, .5, { roughnessMap: r }), pulido: m('#e3e8e8', 1, .16), oscuro: m('#4b5652', .9, .38), oro: m('#f3c353', 1, .26), laton: m('#c99a45', 1, .3),
    verde: m('#119038', .15, .36), bosque: m('#0d3b25', .2, .42), grafito: m('#1c2723', .1, .48), blanco: m('#f4f6f4', 0, .5), goma: m('#26302c', 0, .8),
    cristal: new T.MeshPhysicalMaterial({ color: '#e9fff4', metalness: 0, roughness: .03, transparent: true, opacity: .2, clearcoat: 1, side: T.DoubleSide, depthWrite: false }),
  };
}
const malla = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const cil = (r1, r2, h, s = 64) => new T.CylinderGeometry(r1, r2, h, s);
const extr = (pts, z, b = .05) => { const s = new T.Shape(pts.map(p => new T.Vector2(...p))); const g = new T.ExtrudeGeometry(s, { depth: z - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3 }); g.translate(0, 0, -z / 2 + b); return g; };

// Cuerpo con canales helicoidales. La punta queda en y = 0 y crece hacia arriba
function helice(R, L, canales, giro, prof, punta) {
  const n = 168, m = 110, p = [], ix = [];
  for (let j = 0; j <= m; j++) {
    const y = L * j / m, d = prof * (1 - T.MathUtils.smoothstep(y, L * .8, L));
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2; let f = ((a - giro * y) / (Math.PI * 2) * canales) % 1; if (f < 0) f += 1;
      const r = R * (f < .26 ? 1 - .02 * f : 1 - d * Math.pow(Math.sin(Math.PI * (f - .26) / .74), .65));
      p.push(Math.cos(a) * r, y, Math.sin(a) * r);
    }
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; ix.push(a, a + n, b, b, a + n, b + n); }
  const base = p.length / 3; for (let i = 0; i < n; i++) p.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); p.push(0, punta, 0);
  for (let i = 0; i < n; i++) ix.push(base + i, base + (i + 1) % n, base + n);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export function pieza(M, tipo) {
  const g = new T.Group();
  if (tipo === 'fresa') { g.add(malla(helice(1, 4.4, 4, .62, .42, .12), M.oro, 0, -8.4)); g.add(malla(cil(1, 1, 3), M.pulido, 0, -2.5)); }
  if (tipo === 'broca') { g.add(malla(helice(.625, 5.4, 2, .95, .62, -.32), M.oscuro, 0, -8.8)); g.add(malla(cil(.625, .625, 2.6), M.pulido, 0, -2.1)); }
  if (tipo === 'barra') { const c = .16, b = new T.LatheGeometry([[0, -3.1], [1.6 - c, -3.1], [1.6, -3.1 + c], [1.6, 3.1 - c], [1.6 - c, 3.1], [0, 3.1]].map(v => new T.Vector2(...v)), 96); g.add(malla(b, M.acero, 0, -4.2)); }
  if (tipo === 'buje') { const b = malla(new T.LatheGeometry([[1.4, -.5], [2.15, -.5], [2.2, -.45], [2.2, .45], [2.15, .5], [1.4, .5], [1.4, -.5]].map(v => new T.Vector2(...v)), 96, 1.1, Math.PI * 1.3), M.laton, 0, 2.15); b.material = M.laton.clone(); b.material.side = T.DoubleSide; g.add(b); }
  return g;
}

export function calibrador(M) {
  const g = new T.Group(), fijo = new T.Group(), movil = new T.Group();
  fijo.add(malla(new RoundedBoxGeometry(22.4, 1.6, .36, 3, .06), M.acero, 9.5));
  fijo.add(malla(extr([[-1.7, .82], [0, .82], [0, -4.5], [-.22, -4.85], [-.5, -4.85], [-1.35, -2.4], [-1.7, -1.2]], .4), M.acero));
  const p1 = malla(extr([[-1.1, .75], [0, 1.45], [0, 2.75], [.07, 2.75], [.5, .75]], .18, .02), M.acero, 0, 0, -.1); fijo.add(p1);
  movil.add(malla(extr([[1.3, .75], [0, 1.45], [0, 2.75], [-.07, 2.75], [-.5, .75]], .18, .02), M.acero, 0, 0, .1));
  const esc = lienzo(4096, 300, (c, w, h) => { const k = w / 200; c.fillStyle = '#17231d'; c.font = '650 74px Archivo, Arial'; c.textAlign = 'center'; for (let i = 0; i <= 200; i++) { const l = i % 10 ? (i % 5 ? 62 : 88) : 122; c.fillRect(Math.min(i * k, w - 5), h - l, i % 10 ? 3 : 5, l); if (i % 10 === 0 && i && i < 200) c.fillText(i, i * k, h - 150); } });
  const e = new T.Mesh(new T.PlaneGeometry(20, 1.42), new T.MeshStandardMaterial({ map: esc, transparent: true, metalness: .2, roughness: .6 })); e.position.set(10, -.03, .187); fijo.add(e);
  movil.add(malla(extr([[0, .82], [1.9, .82], [1.9, -1.2], [1.45, -2.4], [.5, -4.85], [.22, -4.85], [0, -4.5]], .4), M.acero));
  movil.add(malla(new RoundedBoxGeometry(6.2, 2.5, .98, 5, .2), M.grafito, 3.35, .02, .02));
  movil.add(malla(new RoundedBoxGeometry(6.2, .26, 1.02, 3, .1), M.verde, 3.35, -1.06, .02));
  const lc = document.createElement('canvas'); lc.width = 768; lc.height = 288; const lt = new T.CanvasTexture(lc); lt.colorSpace = T.SRGBColorSpace; lt.anisotropy = 8;
  const pan = new T.Mesh(new T.PlaneGeometry(3.7, 1.39), new T.MeshStandardMaterial({ map: lt, roughness: .25, metalness: 0 })); pan.position.set(2.5, .22, .52); movil.add(pan);
  [[4.95, .56, M.verde], [5.65, .56, M.blanco], [5.3, -.12, M.blanco]].forEach(([x, y, m]) => { const b = malla(cil(.23, .25, .12, 40), m, x, y, .54); b.rotation.x = Math.PI / 2; movil.add(b); });
  const rueda = malla(cil(.42, .42, .5, 26), M.oscuro, 5.4, -1.5); rueda.rotation.x = Math.PI / 2; movil.add(rueda);
  const torn = malla(cil(.17, .17, .5, 24), M.pulido, 2.6, 1.42); movil.add(torn);
  const vara = malla(new T.BoxGeometry(8, .12, .1), M.pulido, 16.6, -.5, -.1); movil.add(vara);
  let ult = '';
  const leer = mm => { const s = mm.toFixed(2); if (s === ult) return; ult = s; const c = lc.getContext('2d'); c.fillStyle = '#cbd6bf'; c.fillRect(0, 0, 768, 288); c.fillStyle = '#131d16'; c.font = '700 196px Archivo, Arial'; c.textAlign = 'right'; c.fillText(s, 610, 214); c.font = '650 66px Archivo, Arial'; c.fillText('mm', 742, 214); lt.needsUpdate = true; };
  g.add(fijo, movil); movil.traverse(o => o.userData.mordaza = true);
  return { g, movil, rueda, leer };
}

export function corte(M) {
  const g = new T.Group(), giro = new T.Group();
  const perfil = [[0, 9.2], [1.05, 9.2], [1.12, 9.05], [2.05, 4.5], [2.75, 4.45], [2.8, 4.3], [2.8, 3.9], [2.45, 3.7], [2.45, 3.45], [2.8, 3.25], [2.8, 2.85], [2.7, 2.75], [1.75, 2.7], [1.7, 2.5], [1.6, .4], [1.45, .25], [0, .25]].map(v => new T.Vector2(...v));
  giro.add(malla(new T.LatheGeometry(perfil.reverse(), 96), M.pulido));
  for (let i = 0; i < 36; i++) { const a = i / 36 * 6.283, b = malla(new T.BoxGeometry(.09, 1.1, .1), M.oscuro, Math.cos(a) * 1.68, 1.3, Math.sin(a) * 1.68); b.rotation.y = -a; giro.add(b); }
  const gf = helice(1, 4.6, 4, .62, .42, .12), nv = gf.attributes.position.count, col = new T.Float32BufferAttribute(new Float32Array(nv * 3).fill(1), 3); gf.setAttribute('color', col); const mf = M.oro.clone(); mf.vertexColors = true; let ud = -1;
  const desgaste = w => { if (Math.abs(w - ud) < .004) return; ud = w; for (let i = 0; i < nv; i++) { const k = w * (1 - T.MathUtils.smoothstep(gf.attributes.position.getY(i), 1.9, 4.1)); col.setXYZ(i, 1 - .86 * k, 1 - .9 * k, 1 - .85 * k); } col.needsUpdate = true; mf.roughness = .26 + .3 * w; };
  giro.add(malla(gf, mf, 0, -5.6), malla(cil(1, 1, 1.4), M.pulido, 0, -.4)); giro.position.y = 1.2;
  const bl = new T.Group(); bl.add(malla(new RoundedBoxGeometry(9, 1.5, 6.5, 4, .08), M.acero, 0, -5.55), malla(new RoundedBoxGeometry(9, 1.5, 2.2, 4, .08), M.acero, 0, -4.1, -2.15), malla(new RoundedBoxGeometry(9, 1.5, 2.2, 4, .08), M.acero, 0, -4.1, 2.15));
  const marcas = new T.Group(); for (let i = 0; i < 22; i++) { const r = malla(new T.BoxGeometry(.11, .16, 2.02), M.oscuro, -4.3 + i * .41, -4.78, 0); r.rotation.y = (i % 3 - 1) * .07; marcas.add(r); } marcas.visible = false; bl.add(marcas);
  g.add(giro, bl); return { g, giro, marcas, desgaste };
}

function engrane(R, n, h, hoyo) {
  const s = new T.Shape(), k = n * 4; for (let i = 0; i <= k; i++) { const a = i / k * Math.PI * 2, r = i % 4 < 2 ? R : R * .9; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const c = new T.Path(); c.absarc(0, 0, hoyo, 0, 7); s.holes.push(c);
  if (R > .8) for (let i = 0; i < 5; i++) { const p = new T.Path(), a = i / 5 * 6.283; p.absarc(Math.cos(a) * R * .55, Math.sin(a) * R * .55, R * .2, 0, 6.283); s.holes.push(p); }
  const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 1, curveSegments: 32 }); g.translate(0, 0, -h / 2); return g;
}
export function indicador(M) {
  const g = new T.Group(), P = {}; const capa = (n, z0, z1) => { const o = new T.Group(); o.userData = { z0, z1 }; P[n] = o; g.add(o); return o; };
  const disco = (r, h, m) => { const o = malla(cil(r, r, h, 96), m); o.rotation.x = Math.PI / 2; return o; };
  const t = capa('tapa', -.95, -6.3); t.add(disco(3, .22, M.acero)); [0, 1, 2, 3].forEach(i => { const a = i * 1.571 + .78, b = disco(.17, .1, M.oscuro); b.position.set(Math.cos(a) * 2.55, Math.sin(a) * 2.55, -.13); t.add(b); }); const oreja = malla(new RoundedBoxGeometry(1.1, 1.5, .5, 3, .12), M.acero, 0, 0, -.3); t.add(oreja);
  const c = capa('caja', -.35, -3.7); const aro = new T.LatheGeometry([[2.75, -.55], [3.05, -.55], [3.1, -.5], [3.1, .5], [3.05, .55], [2.75, .55], [2.75, -.55]].map(v => new T.Vector2(...v)), 96); const ar = malla(aro, M.verde); ar.rotation.x = Math.PI / 2; c.add(ar);
  c.add(malla(cil(.42, .42, 1.7, 40), M.pulido, 0, -3.85), malla(cil(.5, .5, .6, 40), M.oscuro, 0, 3.35));
  const h = capa('husillo', -.35, -3.7); h.add(malla(cil(.2, .2, 9.6, 32), M.pulido, 0, -1.1), malla(cil(.3, .2, .5, 32), M.oscuro, 0, -5.9), malla(new T.SphereGeometry(.22, 32, 20), M.oro, 0, -6.22), malla(cil(.32, .32, .22, 32), M.oscuro, 0, 3.75));
  const e = capa('engranes', -.2, -1.2); e.add(disco(2.6, .1, M.bosque).translateY(-.22)); const gs = [[1.25, 44, .5, .55, 1], [.62, 22, -1.12, -.35, -2], [.86, 30, .15, -1.5, 1.45], [.36, 14, 0, 0, -3.4]].map(([R, n, x, y, v], i) => { const o = malla(engrane(R, n, .16, .1), i % 2 ? M.pulido : M.laton, x, y, .02 + i * .1); o.userData.v = v; e.add(o); return o; });
  const cara = lienzo(1024, 1024, (k, w) => { k.fillStyle = '#fbfcfa'; k.fillRect(0, 0, w, w); k.translate(512, 512); k.fillStyle = '#14211a'; for (let i = 0; i < 100; i++) { k.save(); k.rotate(i / 100 * 6.28318); k.fillRect(-2 - (i % 10 ? 0 : 2), -476, i % 10 ? 4 : 8, i % 10 ? (i % 5 ? 34 : 50) : 70); k.restore(); } k.font = '700 72px Archivo, Arial'; k.textAlign = 'center'; k.textBaseline = 'middle'; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28318; k.fillText(i * 10, Math.sin(a) * 352, -Math.cos(a) * 352); } k.font = '650 44px Archivo, Arial'; k.fillStyle = '#0b7a2e'; k.fillText('0.01 mm', 0, 190); });
  const f = capa('caratula', .22, 2); f.add(disco(2.72, .08, M.blanco)); const fz = new T.Mesh(new T.CircleGeometry(2.7, 96), new T.MeshStandardMaterial({ map: cara, roughness: .6 })); fz.position.z = .05; fz.receiveShadow = true; f.add(fz);
  const a = capa('aguja', .4, 3.4); const ag = new T.Group(); ag.add(malla(extr([[-.09, -.65], [.09, -.65], [.075, 0], [.012, 2.3], [-.012, 2.3], [-.075, 0]], .06, .012), M.verde), disco(.2, .14, M.oscuro)); a.add(ag);
  const v = capa('cristal', .62, 4.5); v.add(new T.Mesh(new T.CircleGeometry(2.75, 96), M.cristal));
  const b = capa('bisel', .5, 5.9); const bz = malla(new T.LatheGeometry([[2.68, -.3], [3.2, -.3], [3.25, -.24], [3.25, .12], [3.1, .28], [2.75, .28], [2.68, .2], [2.68, -.3]].map(q => new T.Vector2(...q)), 120), M.pulido); bz.rotation.x = Math.PI / 2; b.add(bz); for (let i = 0; i < 90; i++) { const q = i / 90 * 6.283, d = malla(new T.BoxGeometry(.09, .1, .32), M.oscuro, Math.cos(q) * 3.25, Math.sin(q) * 3.25, -.06); d.rotation.z = q; d.castShadow = false; b.add(d); }
  const separar = x => { for (const n in P) { const o = P[n], u = o.userData; o.position.z = u.z0 + (u.z1 - u.z0) * x; } h.position.y = -1.1 * x; }; separar(0);
  return { g, P, ag, gs, separar };
}

export function motor(M) {
  const g = new T.Group(), cuerpo = new T.Group(), x = (o) => { o.rotation.z = Math.PI / 2; return o; };
  const zona = m => { const c = m.clone(); c.emissive = new T.Color('#c21a08'); c.emissiveIntensity = 0; c.userData.base = c.color.clone(); return c; }, Z = { calor: zona(M.verde), ruido: zona(M.bosque), parado: zona(M.bosque) };
  cuerpo.add(x(malla(cil(2.75, 2.75, 7, 72), Z.calor)));
  const al = new T.InstancedMesh(new RoundedBoxGeometry(6.7, .62, .13, 2, .05), Z.calor, 44), d = new T.Object3D(); for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283; d.position.set(0, Math.cos(a) * 2.98, Math.sin(a) * 2.98); d.rotation.x = a; d.updateMatrix(); al.setMatrixAt(i, d.matrix); } al.castShadow = al.receiveShadow = true; cuerpo.add(al);
  const tapa = [[0, 1.15], [.95, 1.1], [1.05, .85], [2.2, .55], [2.95, .35], [3.3, .2], [3.35, 0], [3.35, -.35], [0, -.35]].reverse().map(v => new T.Vector2(...v)); const t1 = malla(new T.LatheGeometry(tapa, 96), Z.ruido, 3.7); t1.rotation.z = -Math.PI / 2; cuerpo.add(t1);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, b = x(malla(cil(.17, .17, .22, 6), M.pulido, 4.02, Math.cos(a) * 2.85, Math.sin(a) * 2.85)); cuerpo.add(b); }
  cuerpo.add(x(malla(cil(3.35, 3.35, .5, 96), M.bosque, -3.6)), x(malla(cil(3.2, 3, 1.9, 96), M.bosque, -4.75)));
  for (let i = 0; i < 7; i++) { const r = malla(new T.TorusGeometry(.5 + i * .36, .07, 10, 80), M.oscuro, -5.72); r.rotation.y = Math.PI / 2; cuerpo.add(r); }
  cuerpo.add(malla(new RoundedBoxGeometry(2.7, 1.5, 2.3, 4, .15), Z.parado, .5, 3.6), malla(new RoundedBoxGeometry(2.9, .3, 2.5, 4, .1), M.verde, .5, 4.45));
  const pl = malla(new RoundedBoxGeometry(2.1, 1.1, .08, 2, .03), M.pulido, -1.2, .1, 3.33); cuerpo.add(pl);
  [-2.2, 2.2].forEach(q => [-1, 1].forEach(s => { cuerpo.add(malla(new RoundedBoxGeometry(1.5, .42, 1.9, 3, .1), M.bosque, q, -3.85, s * 2.35), malla(new RoundedBoxGeometry(1.1, 1.6, .5, 3, .1), M.bosque, q, -3.05, s * 1.9), malla(cil(.24, .24, .3, 6), M.pulido, q, -3.55, s * 2.85)); }));
  const eje = new T.Group(); eje.add(x(malla(cil(.62, .62, 3, 48), M.pulido, 5.8)), malla(new T.BoxGeometry(1.7, .28, .3), M.oscuro, 6.2, .6)); g.add(cuerpo, eje);
  return { g, eje, cuerpo, Z };
}
