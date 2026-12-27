import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { materiales, pieza, calibrador, corte, indicador, motor } from './modelos.js';
gsap.registerPlugin(ScrollTrigger);
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const f = $('#f');

// ---------- Contenido y formulario (funciona aunque no haya 3D)
const NEC = {
  corte: ['Herramienta de corte', 'Herramienta de corte que rinda más piezas', 'Insertos, fresas, portainsertos y conos según su material y su máquina. Lo acompañamos en la prueba antes de comprar.', 'Cotizar herramienta de corte'],
  medicion: ['Instrumentos de medición', 'El instrumento correcto para su tolerancia', 'Calibradores, micrómetros, indicadores y palpadores. Somos distribuidores autorizados de Mahr.', 'Cotizar instrumentos'],
  calibracion: ['Calibración o reparación', 'Vuelva a confiar en sus mediciones', 'Diagnóstico, reparación y calibración con certificado, a través de laboratorios acreditados.', 'Cotizar calibración'],
  motores: ['Motores electromecánicos', 'Su motor de regreso a la línea', 'Evaluación, mantenimiento preventivo y correctivo, reparación de componentes y pruebas de funcionamiento.', 'Cotizar reparación de motor'],
};
const MAR = { 'Medición': ['Instrumentos de medición', 'Mahr', 'Mitutoyo', 'Renishaw', 'Bowers', 'Sylvac', 'Vermont Gage'], 'Corte y sujeción': ['Herramienta de corte', 'ZCC', 'OSG Royco', 'SGS', 'TMX', 'Toolmex'], 'Abrasivos': ['Abrasivos', 'Austromex', 'Norton'], 'Herramienta manual': ['Herramienta manual', 'Urrea', 'Snap-on'] };
$('#lista').innerHTML = Object.entries(MAR).map(([k, [n, ...v]]) => `<div class="fila"><h3>${k}</h3><div>${v.map(b => `<button class="marca" data-n="${n}" data-m="${b}" aria-label="Cotizar ${b}">${b}${b === 'Mahr' ? '<small>Distribuidor autorizado</small>' : ''}</button>`).join('')}</div></div>`).join('');
$('#busca').addEventListener('input', e => { const q = e.target.value.trim().toLowerCase(); $$('.marca').forEach(b => b.hidden = !b.dataset.m.toLowerCase().includes(q)); $$('.fila').forEach(r => r.hidden = ![...r.querySelectorAll('.marca')].some(b => !b.hidden)); $('#nada').hidden = $$('.marca').some(b => !b.hidden); ScrollTrigger.refresh(); });
let lenis; const ir = t => { const e = $(t); lenis ? lenis.scrollTo(e, { offset: /^(inicio|necesidad)$/.test(e.id) ? 0 : -84, duration: 1.3 }) : e.scrollIntoView(); };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-n]');
  if (b) { f.necesidad.value = b.dataset.n; if (b.dataset.m) f.parte.value = b.dataset.m; else if (b.dataset.n === 'Otra marca') f.parte.value = $('#busca').value; ir('#cotizar'); }
  const a = e.target.closest('a[href^="#"]'); if (a && lenis) { e.preventDefault(); ir(a.getAttribute('href')); }
});
f.addEventListener('submit', e => { e.preventDefault(); const d = new FormData(f), v = k => d.get(k) || 'Sin especificar', s = $('#sal'); s.textContent = `Así llegaría la solicitud al vendedor (demo, no se envió nada):\n\n${d.get('nombre')}${d.get('empresa') ? ', ' + d.get('empresa') : ''}\nContacto: ${v('contacto')}\nNecesita: ${v('necesidad')}\nMarca o parte: ${v('parte')}\nMedida: ${v('medida')}\nCantidad: ${v('cantidad')}\nDetalles: ${v('detalle')}`; s.hidden = false; ScrollTrigger.refresh(); });

// ---------- Lectura del calibrador
const PZ = { fresa: ['Fresa', 20], broca: ['Broca', 12.5], barra: ['Barra', 32] };
const S = { mm: 52, ex: 0, px: 0, py: 0, giro: 0, uso: false }; let pz = 'fresa', nec = 'medicion', escena;
const medir = v => { S.mm = Math.min(80, Math.max(PZ[pz][1], v)); const s = S.mm.toFixed(2), toca = S.mm - PZ[pz][1] < .005; $('#num').textContent = s; $('#rango').value = S.mm; $('#rango').setAttribute('aria-valuetext', s + ' milímetros'); const t = toca ? `Contacto: ${PZ[pz][0].toLowerCase()} de ${s} mm` : 'Cierre la mordaza hasta tocar la pieza'; if ($('#estado').textContent !== t) $('#estado').textContent = t; $('#lectura').classList.toggle('toca', toca); };
const cerrar = (de, dur = 1.5) => { gsap.killTweensOf(S, 'mm'); if (quieto) return medir(0); S.mm = de; gsap.to(S, { mm: PZ[pz][1], duration: dur, ease: 'power2.inOut', onUpdate: () => medir(S.mm) }); };
const usar = () => { gsap.killTweensOf(S, 'mm'); S.uso = true; };
$('#rango').addEventListener('input', e => { usar(); medir(+e.target.value); });
$$('[data-pz]').forEach(b => b.addEventListener('click', () => { usar(); pz = b.dataset.pz; $$('[data-pz]').forEach(x => x.setAttribute('aria-pressed', x === b)); escena?.poner(pz); cerrar(PZ[pz][1] + 18, 1); }));
$('#usar').addEventListener('click', () => { f.necesidad.value = pz === 'barra' ? 'Instrumentos de medición' : 'Herramienta de corte'; f.medida.value = `${PZ[pz][0]}, ${S.mm.toFixed(2)} mm`; ir('#cotizar'); });

// ---------- Necesidades (pestañas con teclado)
const elegir = (k, foco) => { nec = k; $$('[role=tab]').forEach(t => { const on = t.dataset.k === k; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; if (on && foco) t.focus(); }); const [n, h, p, c] = NEC[k]; $('#nh').textContent = h; $('#np').textContent = p; $('#nc').textContent = c; $('#nc').dataset.n = n; $('#panel').setAttribute('aria-labelledby', 't-' + k); escena?.ver(k); };
$$('[role=tab]').forEach(t => { t.addEventListener('click', () => elegir(t.dataset.k)); t.addEventListener('keydown', e => { const l = Object.keys(NEC), i = l.indexOf(t.dataset.k), d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); elegir(l[(i + d + l.length) % l.length], true); } }); });

// ---------- Escena
function montar() {
  const lz = $('#lienzo'); let R; try { R = new T.WebGLRenderer({ canvas: lz, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { document.documentElement.classList.add('sin3d'); return null; }
  R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = .92; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
  const E = new T.Scene(), C = new T.PerspectiveCamera(30, 1, .5, 220); const pm = new T.PMREMGenerator(R); E.environment = pm.fromScene(new RoomEnvironment(), .03).texture; E.environmentIntensity = .8;
  const sol = new T.DirectionalLight('#fff6e4', 2); sol.castShadow = true; const cel = innerWidth < 800; sol.shadow.mapSize.setScalar(cel ? 1024 : 2048); Object.assign(sol.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 70 }); sol.shadow.radius = 7; sol.shadow.bias = -.0006; sol.shadow.normalBias = .03; E.add(sol, sol.target, new T.HemisphereLight('#ffffff', '#b9c9bf', .45));
  const piso = new T.Mesh(new T.PlaneGeometry(400, 120), new T.ShadowMaterial({ opacity: .2, color: '#0a3420' })); piso.rotation.x = -Math.PI / 2; piso.position.y = -7.2; piso.receiveShadow = true; E.add(piso);
  const M = materiales(), cal = calibrador(M), cor = corte(M), ind = indicador(M), mot = motor(M), X = { cor: 60, ind: 105, mot: 195 };
  const piezas = Object.fromEntries(Object.keys(PZ).map(k => { const p = pieza(M, k); p.position.x = PZ[k][1] / 20; p.visible = k === pz; cal.g.add(p); return [k, p]; }));
  cal.g.position.set(0, 2.6, 0); cor.g.position.set(X.cor, -.7, 0); ind.g.position.set(X.ind, .7, 0); mot.g.position.set(X.mot, -3.1, 0); E.add(cal.g, cor.g, ind.g, mot.g);

  // Vistas: posición de cámara, objetivo, desplazamiento en pantalla (ancho/alto) para escritorio y móvil
  const V = {
    inicio: { p: [-4, 4.5, 31], t: [6.2, -.6, 0], d: [.23, .02], mp: [-3, 5, 62], mt: [5.6, -.6, 0], md: [0, -.035] },
    medicion: { p: [-9, 5, 20], t: [3.2, .2, 0], d: [.2, 0], mp: [-13, 7, 56], mt: [4.6, -1, 0], md: [0, .175] },
    corte: { p: [X.cor - 15, 9, 27], t: [X.cor, .5, 0], d: [.2, 0], mp: [X.cor - 38, 23, 79], mt: [X.cor, 1.2, 0], md: [0, .15] },
    calibracion: { p: [X.ind - 9, 3, 22], t: [X.ind, -.4, 0], d: [.2, 0], mp: [X.ind - 18, 7, 51], mt: [X.ind, -.9, 0], md: [0, .15] },
    motores: { p: [X.mot + 13, 6, 22], t: [X.mot, -2.5, 0], d: [.2, 0], mp: [X.mot + 26, 14, 50], mt: [X.mot + .6, -2.8, 0], md: [0, .17] },
    dentro: { p: [X.ind - 22, 6, 17], t: [X.ind, -.6, 0], d: [.13, -.02], mp: [X.ind - 45, 12, 34], mt: [X.ind, -.6, 0], md: [0, .15] },
  };
  const K = { x: 0, y: 0, z: 30, tx: 0, ty: 0, tz: 0, dx: 0, dy: 0 }; let W, H, vista = 'inicio', movil;
  const dest = n => { const v = V[n], [p, t, d] = movil ? [v.mp, v.mt, v.md] : [v.p, v.t, v.d]; return { x: p[0], y: p[1], z: p[2], tx: t[0], ty: t[1], tz: t[2], dx: d[0], dy: d[1] }; };
  const ver = (n, ya) => { vista = n; gsap.to(K, { ...dest(n), duration: ya || quieto ? 0 : 1.35, ease: 'power3.inOut', overwrite: true }); sucio = true; };
  let dpr = Math.min(devicePixelRatio, cel ? 1.6 : 1.75), sucio = true;
  const medida = () => { W = innerWidth; H = lz.clientHeight; movil = W < 900 || W / H < 1; R.setPixelRatio(dpr); R.setSize(W, H, false); C.aspect = W / H; ver(vista, true); };
  medida(); let aw = W; addEventListener('resize', () => { if (innerWidth !== aw || !matchMedia('(pointer:coarse)').matches) { aw = innerWidth; medida(); } });

  // Arrastrar la mordaza
  const rc = new T.Raycaster(), P = new T.Vector2(), pl = new T.Plane(), pt = new T.Vector3(), nm = new T.Vector3(); let arr = null;
  const punto = e => { P.set(e.clientX / W * 2 - 1, -(e.clientY / H) * 2 + 1); rc.setFromCamera(P, C); };
  const local = () => { nm.set(0, 0, 1).applyQuaternion(cal.g.quaternion); pl.setFromNormalAndCoplanarPoint(nm, cal.g.position); return rc.ray.intersectPlane(pl, pt) ? cal.g.worldToLocal(pt.clone()).x : null; };
  const sobre = e => { punto(e); return (vista === 'inicio' || vista === 'medicion') && rc.intersectObject(cal.movil, true).length > 0; };
  lz.addEventListener('pointerdown', e => { if (!sobre(e)) return; const x = local(); if (x === null) return; usar(); arr = { x, mm: S.mm }; lz.setPointerCapture(e.pointerId); lz.style.cursor = 'grabbing'; });
  lz.addEventListener('pointermove', e => { if (arr) { punto(e); const x = local(); if (x !== null) medir(arr.mm + (x - arr.x) * 10); } else if (e.pointerType === 'mouse') lz.style.cursor = sobre(e) ? 'grab' : ''; });
  ['pointerup', 'pointercancel'].forEach(n => lz.addEventListener(n, () => { arr = null; lz.style.cursor = ''; }));
  if (!quieto && matchMedia('(pointer:fine)').matches) addEventListener('pointermove', e => gsap.to(S, { px: e.clientX / innerWidth - .5, py: e.clientY / innerHeight - .5, duration: .9, ease: 'power2.out', overwrite: 'auto' }));

  // Etiquetas unidas a las piezas
  const et = $$('[data-parte]').map(el => { const o = new T.Object3D(); const [n, x, y] = el.dataset.parte.split(','); o.position.set(+x, +y, 0); ind.P[n].add(o); return { el, o }; }), q = new T.Vector3();
  let visible = true, lento = 0, n = 0; new IntersectionObserver(([e]) => { visible = e.isIntersecting; lz.style.visibility = visible ? '' : 'hidden'; }).observe($('#escenario'));
  const cuadro = (t, dt) => {
    if (!visible) return; const s = quieto ? 0 : t;
    cal.movil.position.x = S.mm / 10; cal.rueda.rotation.y = -S.mm * .24; cal.leer(S.mm);
    cal.g.rotation.set(S.py * .1, -.1 + S.px * .16, -.035 + Math.sin(s * .6) * .008); cal.g.position.y = 2.6 + Math.sin(s * .8) * .1;
    cor.giro.rotation.y = -s * 1.5; cor.g.rotation.y = S.px * .2; mot.eje.rotation.x = s * 2.4; mot.g.rotation.y = S.px * .2;
    ind.separar(S.ex); ind.g.rotation.set(S.py * .1, S.px * .14, 0); ind.ag.rotation.z = -.9 + Math.sin(s * .9) * .55; ind.gs.forEach(g => g.rotation.z = Math.sin(s * .9) * g.userData.v * .7);
    C.position.set(K.x, K.y, K.z); C.setViewOffset(W, H, -K.dx * W, K.dy * H, W, H); C.lookAt(K.tx, K.ty, K.tz); sol.target.position.set(K.tx, 0, 0); sol.position.set(K.tx - 11, 24, 16); R.render(E, C);
    et.forEach(({ el, o }) => { o.getWorldPosition(q).project(C); el.style.transform = `translate(${((q.x + 1) / 2 * W).toFixed(1)}px,${((1 - q.y) / 2 * H).toFixed(1)}px)`; });
    // Si el equipo va lento, baja la resolución una sola vez
    if (n++ > 40 && dpr > 1) { lento = lento * .95 + dt * .05; if (lento > 30) { dpr = 1; R.setPixelRatio(1); R.setSize(W, H, false); } }
  };
  gsap.ticker.add(cuadro); lz.addEventListener('webglcontextlost', e => { e.preventDefault(); gsap.ticker.remove(cuadro); document.documentElement.classList.add('sin3d'); });
  return { ver, foto: () => { R.render(E, C); return lz.toDataURL('image/webp', .9); }, poner: k => Object.entries(piezas).forEach(([n, o]) => o.visible = n === k), R, E, C, info: () => ({ dpr, llamadas: R.info.render.calls, tri: R.info.render.triangles, vista }) };
}

(async () => {
  try { await Promise.all([document.fonts.load('700 40px Archivo'), document.fonts.load('400 16px Instrument')]); } catch {}
  escena = montar(); document.documentElement.classList.add('listo'); window.__silva = { escena, S };
  medir(S.mm); cerrar(52, 2);
  if (!quieto) { lenis = new Lenis(); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
  const tx = $$('.paso'), fase = p => { const i = p < .22 ? 0 : p < .72 ? 1 : 2; tx.forEach((x, j) => x.classList.toggle('on', j === i)); $('#dentro').classList.toggle('abierto', S.ex > .72); };
  ScrollTrigger.create({ trigger: '#necesidad', start: 'top 55%', onEnter: () => escena?.ver(nec), onLeaveBack: () => escena?.ver('inicio') });
  ScrollTrigger.create({ trigger: '#dentro', start: 'top 50%', onEnter: () => escena?.ver('dentro'), onLeaveBack: () => escena?.ver(nec) });
  if (quieto || !escena) { document.documentElement.classList.add('fijo3d'); S.ex = 1; $('#dentro').classList.add('abierto'); return; }
  gsap.timeline({ scrollTrigger: { trigger: '#dentro', start: 'top top', end: 'bottom bottom', scrub: .5, onUpdate: t => fase(t.progress) }, onUpdate() { fase(this.progress()); } }).to(S, { ex: 1, duration: 4, ease: 'power1.inOut' }, 1).to(S, { ex: 0, duration: 2.4, ease: 'power2.inOut' }, 7).to({}, { duration: .6 });
  gsap.to('.titular', { yPercent: -28, opacity: 0, ease: 'none', scrollTrigger: { trigger: '#inicio', start: '25% top', end: '85% top', scrub: true } });
  gsap.utils.toArray('.gente figure').forEach((x, i) => { gsap.fromTo(x, { yPercent: [6, 16, 28][i] }, { yPercent: [-3, -9, -16][i], ease: 'none', scrollTrigger: { trigger: '.gente', start: 'top bottom', end: 'bottom top', scrub: true } }); gsap.fromTo(x.querySelector('img'), { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: x, start: 'top bottom', end: 'bottom top', scrub: true } }); });
})();
