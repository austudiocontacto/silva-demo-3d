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

// ---------- Mi solicitud: junta varias necesidades antes de cotizar
let pedido = [], avisoT;
const pintar = () => {
  const n = pedido.length;
  $$('[data-pedido]').forEach(ul => ul.replaceChildren(...pedido.map(x => { const li = document.createElement('li'), d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'), q = document.createElement('button'); b.textContent = x.t; s.textContent = x.d; q.textContent = 'Quitar'; q.type = 'button'; q.className = 'lk'; q.setAttribute('aria-label', 'Quitar ' + x.t); q.onclick = () => { quitar(x.id); ($('#hoja').open ? $('#hoja .cerrar') : $('#otra')).focus(); }; d.append(b, s); li.append(d, q); return li; })));
  $('#abrir').textContent = n ? `Mi solicitud (${n})` : 'Solicitar cotización'; $('#lleno').hidden = !n; $('#manual').hidden = !!n; $('#manual').disabled = !!n;
  if (!n && $('#hoja').open) $('#hoja').close(); ScrollTrigger.refresh();
};
const avisar = t => { const a = $('#aviso'); a.textContent = t; a.classList.add('on'); clearTimeout(avisoT); avisoT = setTimeout(() => a.classList.remove('on'), 2600); };
const agregar = (id, t, d) => { const i = pedido.findIndex(x => x.id === id); i < 0 ? pedido.push({ id, t, d }) : pedido[i] = { id, t, d }; pintar(); avisar(`${i < 0 ? 'Agregado' : 'Actualizado'}: ${t}`); };
const quitar = id => { pedido = pedido.filter(x => x.id !== id); pintar(); };
$('#abrir').addEventListener('click', () => { if (!pedido.length) return ir('#cotizar'); $('#hoja').showModal(); lenis?.stop(); });
$('#hoja').addEventListener('close', () => lenis?.start()); $('#hoja').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.close(); });
$('#hoja .cerrar').addEventListener('click', () => $('#hoja').close());
$('#completar').addEventListener('click', () => { $('#hoja').close(); lenis?.start(); ir('#cotizar'); });
$('#otra').addEventListener('click', () => ir('#necesidad'));

// ---------- Contenido y formulario (funciona aunque no haya 3D)
const NEC = {
  corte: { n: 'Herramienta de corte', q1: '¿Qué le pasa a su herramienta?', q2: '¿Qué material corta?', c: ['Acero', 'Acero inoxidable', 'Aluminio', 'Otro material'], s: [
    ['desgaste', 'El filo se gasta rápido', ['Velocidad o avance por ajustar', 'Recubrimiento o geometría poco adecuados para el material', 'Refrigeración insuficiente']],
    ['vibra', 'Vibra al cortar', ['Demasiado voladizo', 'Juego en la sujeción o el cono', 'Filo gastado o parámetros por ajustar']],
    ['acabado', 'Deja mal acabado', ['Filo gastado o con material adherido', 'Avance demasiado alto', 'La herramienta no gira centrada']]], sig: 'Un técnico revisa su aplicación y le recomienda una opción para probar en su máquina.' },
  medicion: { n: 'Instrumentos de medición', q1: '¿Qué necesita medir?', q2: '¿Qué tolerancia maneja?', c: ['± 0.1 mm', '± 0.02 mm', '± 0.005 mm', 'No lo sé'], s: [
    ['exterior', 'Un diámetro o espesor', ['Calibrador digital', 'Micrómetro de exteriores', 'Micrómetro de alta resolución, verificado con patrones']],
    ['interior', 'Un barreno', ['Calibrador digital con puntas para interiores', 'Micrómetro o medidor de interiores', 'Medidor de tres contactos con anillo patrón']],
    ['comparar', 'Variación contra un patrón', ['Indicador de carátula con base', 'Indicador de lectura fina con base rígida', 'Indicador digital de 0.001 mm con bloques patrón']]], sig: 'Confirmamos el rango, el modelo y la disponibilidad antes de cotizar.' },
  calibracion: { n: 'Calibración o reparación', q1: '¿Qué pasa con su instrumento?', q2: '¿Qué instrumento es?', c: ['Calibrador', 'Micrómetro', 'Indicador', 'Otro'], s: [
    ['cero', 'No regresa a cero', ['Suciedad en guías o caras de contacto', 'Desgaste por uso', 'Mecanismo o referencia fuera de ajuste']],
    ['golpe', 'Se cayó o recibió un golpe', ['Caras de contacto desalineadas', 'Mecanismo interno dañado', 'Pérdida de ajuste, aunque se vea bien']],
    ['certificado', 'Venció su certificado', ['Marca, modelo y número de serie', 'Rango y puntos que necesita calibrar', 'Requisitos de su auditoría o cliente'], 'Tenga a la mano']], sig: 'Hacemos el diagnóstico y gestionamos la calibración con laboratorios acreditados.' },
  motores: { n: 'Motores electromecánicos', q1: '¿Qué le pasa a su motor?', q2: '¿Qué potencia tiene?', c: ['Hasta 5 HP', '5 a 25 HP', 'Más de 25 HP', 'No lo sé'], s: [
    ['calor', 'Se calienta demasiado', ['Ventilación obstruida', 'Sobrecarga o voltaje desbalanceado', 'Rodamientos con fricción']],
    ['ruido', 'Hace ruido o vibra', ['Rodamientos gastados', 'Eje desalineado', 'Base o acoplamiento flojos']],
    ['parado', 'No arranca', ['Falla en alimentación o conexiones', 'Devanado dañado', 'Eje o carga bloqueados']]], sig: 'Evaluamos el motor antes de proponer la reparación. No lo abra ni lo revise conectado.' },
};
// ---------- Catálogos: enlaces oficiales revisados el 26 de diciembre de 2026. Mahr y Norton, por confirmar.
const FAM = { med: 'Medición', cor: 'Corte y sujeción', abr: 'Abrasivos', man: 'Herramienta manual' };
const OSG = 'https://www.osgroyco.com.mx/webpage/views/pdfs/', TM = 'https://www.toolmex.com/customer/docs/', AU = 'https://www.austromex.com.mx/download/';
const VD = (v, d) => [['Ver', v], ['Descargar', d]], PDF = u => [['Ver o descargar PDF', u]];
const LIB = [
  ['Mahr', 'med', 'Instrumentos de medición', 'Distribuidor autorizado'],
  ['Mitutoyo', 'med', 'Instrumentos de medición', 'Español, 2026', VD('https://heyzine.com/flip-book/ee5b1e3d8c.html', 'https://cdnm.heyzine.com/flip-book/pdf/ee5b1e3d8c6d17f51979105e158635bbd81f2dcc-1.pdf')],
  ['Renishaw', 'med', 'Puntas y accesorios', 'Inglés, 13 MB', VD('https://www.renishaw.com/resourcecentre/en/details/--84826', 'https://www.renishaw.com/resourcecentre/download?data=116614&lang=en&userLanguage=en')],
  ['Bowers', 'med', 'Instrumentos de medición', 'Inglés, 75 MB', PDF('https://s3.eu-west-1.amazonaws.com/bowersgroup/assets/supportportal/Export-Catalogue-Web.pdf')],
  ['Sylvac', 'med', 'Instrumentos digitales', 'Español, 2026, 29 MB', PDF('https://www.sylvac.ch/wp-content/uploads/2026/07/Catalogue_Sylvac_E13.2_2026_ES_compressed.pdf')],
  ['Vermont Gage', 'med', 'Calibres patrón', 'Inglés, 2027', [['Ver catálogo', 'https://issuu.com/vermontgage/docs/961012027_r0_12-1-26_issuu']]],
  ['ZCC', 'cor', 'Catálogo general', 'Inglés, 2026, 120 MB', VD('https://www.zccct-europe.com/data/main-catalogue_2026/EN/', 'https://www.zccct-europe.com/wp-content/uploads/2026/07/Main_Catalogue_2026_EN_w.pdf')],
  ['OSG Royco', 'cor', 'Brocas y fresas', '2025-2026, 90 y 124 MB', [['Brocas', OSG + 'Drilling%202025-2026.pdf'], ['Fresas', OSG + 'Milling%202025-2026.pdf']]],
  ['SGS', 'cor', 'Carburo sólido', 'Inglés, 2026, 17 MB', VD('https://www.flipsnack.com/kyoceracatalog/sgs-global-catalog-v26-1/full-view.html', 'https://s3.us-west-2.amazonaws.com/catsy.739/SGS_Global_Catalog_v26.1.pdf')],
  ['TMX', 'cor', 'Sujeción de piezas', 'Inglés, 8 MB', PDF(TM + 'tmxworkholding/TMX_WorkholdingCatalog.pdf')],
  ['Toolmex', 'cor', 'Herramienta de corte', 'Inglés, 2015, 10 MB', PDF(TM + 'Tooling/2015_TMXCTCatalogIndexableRound_LoRes.pdf')],
  ['Austromex', 'abr', 'Existencias', 'Español, 2027, 49 MB', VD(AU + 'v/catalogos/Catalogo2027_low.pdf', AU + 'd/catalogos/Catalogo2027_low.pdf')],
  ['Norton', 'abr', 'Abrasivos', 'Edición por confirmar'],
  ['Urrea', 'man', 'Catálogo por familias', 'Español, 2026', [['Ver los 16 PDF', 'https://urrea.com/catalogo']]],
  ['Snap-on', 'man', 'Herramienta profesional', 'PDF en inglés, 157 MB', VD('https://viewer.ipaper.io/sna-europe/snap-on-industrial/gcat3-spanish/', 'https://public.snapon.com/PDFCatalog/1500_US-Full_PDF.pdf')],
];
const fuera = 'target="_blank" rel="noopener noreferrer"';
$('#lista').innerHTML = LIB.map(([m, k, t, d, l]) => { const cara = `<span class="hoja" aria-hidden="true"></span><span class="tapa"><b>${m}</b><span>${t}</span></span>`;
  return `<li data-m="${m}" data-k="${k}"><div class="ej ${k}">${l ? `<a class="libro" href="${l[0][1]}" ${fuera} tabindex="-1" aria-hidden="true">${cara}</a>` : `<div class="libro">${cara}</div>`}<h3>${m}</h3><p>${d}</p><div class="bts">${l ? l.map(([x, u]) => `<a class="bt" href="${u}" ${fuera} aria-label="${x}: ${m}, abre en otra pestaña">${x}</a>`).join('') : `<button class="bt" data-pedir="Catálogo de ${m}">Pedir catálogo</button>`}</div></div></li>`; }).join('');
$('#fam').innerHTML = [['', 'Todos'], ...Object.entries(FAM)].map(([k, n]) => `<button class="op" data-f="${k}" aria-pressed="${!k}">${n}</button>`).join('');
let fam = '';
const filtrar = anim => { const q = $('#busca').value.trim().toLowerCase(), v = $$('#lista li').filter(x => !(x.hidden = !(x.dataset.m.toLowerCase().includes(q) && (!fam || x.dataset.k === fam)))); $('#nada').hidden = v.length > 0; $('#nada button').dataset.pedir = 'Catálogo de ' + ($('#busca').value.trim() || 'otra marca');
  if (anim && !quieto) gsap.fromTo(v.map(x => x.firstElementChild), { opacity: 0, scale: .94 }, { opacity: 1, scale: 1, duration: .35, stagger: .025, ease: 'power2.out', overwrite: true, clearProps: 'transform,opacity' }); ScrollTrigger.refresh(); };
$('#busca').addEventListener('input', () => filtrar());
$$('[data-f]').forEach(b => b.addEventListener('click', () => { fam = b.dataset.f; $$('[data-f]').forEach(x => x.setAttribute('aria-pressed', x === b)); filtrar(true); }));

// ---------- Equipo: la necesidad señala a la persona
const GEN = { saul: ['Ing. Saúl García Gil', 'Revisa su aplicación y le recomienda qué cotizar.', 'Saúl'], emiliano: ['Ing. Emiliano García Silva', 'Da seguimiento a su solicitud, entrega o reposición.', 'Emiliano'], carolina: ['Lic. Carolina Silva Escoto', 'Atiende proyectos y acuerdos con su empresa.', 'Carolina'] };
const persona = k => { $$('[data-p]').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === k)); $$('.gente figure').forEach(x => x.classList.toggle('sel', x.dataset.q === k)); const [n, t, c] = GEN[k]; $('#quien b').textContent = n; $('#quien p').textContent = t; const b = $('#quien button'); b.textContent = 'Escribir a ' + c; b.dataset.pedir = 'Atención: ' + n; };
$$('[data-p]').forEach(b => b.addEventListener('click', () => persona(b.dataset.p))); $$('.gente figure').forEach(x => x.addEventListener('click', () => persona(x.dataset.q))); persona('saul');

// ---------- Cómo trabajamos: la solicitud se llena con cada paso
const EST = ['Recibida', 'En revisión', 'Cotizada', 'Entregada'];
const etapa = n => { $$('.pasos li').forEach((x, i) => x.classList.toggle('on', quieto || i === n)); $$('.ficha [data-e]').forEach(x => x.classList.toggle('on', +x.dataset.e <= n)); $('#etapa').textContent = EST[n]; };
let lenis; const ir = t => { const e = $(t); lenis ? lenis.scrollTo(e, { offset: /^(inicio|necesidad)$/.test(e.id) ? 0 : -84, duration: 1.3 }) : e.scrollIntoView(); };
document.addEventListener('click', e => {
  const c = e.target.closest('[data-pedir]'); if (c) { const v = f.detalle.value.replace(/^Atención: .*\n?/m, c.dataset.pedir.startsWith('Atención') ? '' : '$&').trim(); if (!v.includes(c.dataset.pedir)) f.detalle.value = (v ? v + '\n' : '') + c.dataset.pedir; ir('#cotizar'); }
  const a = e.target.closest('a[href^="#"]'); if (a && lenis) { e.preventDefault(); ir(a.getAttribute('href')); }
});
f.addEventListener('submit', e => { e.preventDefault(); const d = new FormData(f), v = k => d.get(k) || 'Sin especificar', s = $('#sal'); s.textContent = `Así llegaría la solicitud al vendedor (demo, no se envió nada):\n\n${d.get('nombre')}${d.get('empresa') ? ', ' + d.get('empresa') : ''}\nContacto: ${v('contacto')}\n\n${pedido.length ? pedido.map((x, i) => `${i + 1}. ${x.t}. ${x.d}`).join('\n') : `Necesita: ${v('necesidad')}\nMarca o parte: ${v('parte')}\nMedida: ${v('medida')}`}\n\nPara cuándo: ${v('urgencia')}\nCantidad: ${v('cantidad')}\nDetalles: ${v('detalle')}`; s.hidden = false; ScrollTrigger.refresh(); });

// ---------- Lectura del calibrador
const PZ = { fresa: ['Fresa', 20], broca: ['Broca', 12.5], barra: ['Barra', 32], buje: ['Buje', 28] };
const S = { mm: 52, ex: 0, px: 0, py: 0, giro: 0, uso: false }; let pz = 'fresa', nec = 'corte', escena;
const medir = v => { const dentro = pz === 'buje'; S.mm = dentro ? Math.max(0, Math.min(PZ[pz][1], v)) : Math.min(80, Math.max(PZ[pz][1], v)); const s = S.mm.toFixed(2), toca = Math.abs(S.mm - PZ[pz][1]) < .005; $('#num').textContent = s; $('#rango').value = S.mm; $('#rango').setAttribute('aria-valuetext', s + ' milímetros'); const t = toca ? `Contacto: ${PZ[pz][0].toLowerCase()} de ${s} mm` : 'Cierre la mordaza hasta tocar la pieza'; if ($('#estado').textContent !== t) $('#estado').textContent = t; $('#lectura').classList.toggle('toca', toca); };
const cerrar = (de, dur = 1.5) => { gsap.killTweensOf(S, 'mm'); if (quieto) return medir(PZ[pz][1]); S.mm = de; gsap.to(S, { mm: PZ[pz][1], duration: dur, ease: 'power2.inOut', onUpdate: () => medir(S.mm) }); };
const usar = () => { gsap.killTweensOf(S, 'mm'); S.uso = true; };
$('#rango').addEventListener('input', e => { usar(); medir(+e.target.value); });
const poner = k => { if (pz === k) return; usar(); pz = k; $$('[data-pz]').forEach(x => x.setAttribute('aria-pressed', x.dataset.pz === k)); escena?.poner(k); cerrar(k === 'buje' ? 8 : PZ[k][1] + 18, 1); };
$$('[data-pz]').forEach(b => b.addEventListener('click', () => poner(b.dataset.pz)));
$('#usar').addEventListener('click', () => { agregar('medida-' + pz, `${PZ[pz][0]} de ${S.mm.toFixed(2)} mm`, 'Medida con el calibrador de la página'); ir('#cotizar'); });

// ---------- Diagnóstico en tres toques
const DG = Object.fromEntries(Object.keys(NEC).map(k => [k, { s: null, c: null }]));
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
const efecto = () => { const s = DG[nec].s; const id = s === null ? null : NEC[nec].s[s][0]; if (nec === 'medicion') poner(id === 'interior' ? 'buje' : 'barra'); escena?.fx(id); escena?.ver(id === 'comparar' ? 'calibracion' : id === 'acabado' ? 'acabado' : id === 'interior' ? 'interior' : nec); };
const dibujar = foco => {
  const N = NEC[nec], d = DG[nec], p = $('#panel'), paso = d.s === null ? 1 : d.c === null ? 2 : 3, cab = el('div', 'cab'); cab.append(el('span', '', `Paso ${paso} de 3`));
  if (paso > 1) { const a = el('button', 'lk', paso === 3 ? 'Cambiar respuesta' : 'Atrás'); a.onclick = () => { paso === 3 ? d.c = null : d.s = null; efecto(); dibujar(true); }; cab.append(a); }
  const h = el('h3'); h.tabIndex = -1; const x = [cab, h];
  if (paso < 3) { h.textContent = paso === 1 ? N.q1 : N.q2; const o = el('div', paso === 1 ? 'ops' : 'ops dosc'); (paso === 1 ? N.s.map(s => s[1]) : N.c).forEach((t, i) => { const b = el('button', 'op', t); b.onclick = () => { paso === 1 ? d.s = i : d.c = i; if (paso === 1) efecto(); dibujar(true); }; o.append(b); }); x.push(o); }
  else {
    const s = N.s[d.s], med = nec === 'medicion', cond = N.c[d.c]; x.push(el('p', 'resumen', `${s[1]}. ${cond}.`));
    if (med) { h.textContent = d.c === 3 ? 'Definamos primero su tolerancia' : s[2][d.c]; x.push(el('p', '', d.c === 3 ? 'Con el plano o una pieza de muestra, un técnico le ayuda a elegir el instrumento.' : 'Es un punto de partida según lo que necesita medir y su tolerancia.')); }
    else { h.textContent = s[3] || 'Posibles causas por revisar'; const u = el('ul'); s[2].forEach(t => u.append(el('li', '', t))); x.push(u); }
    x.push(el('p', 'sig', N.sig)); const ac = el('div', 'acc'), a = el('button', 'btn', 'Agregar a mi solicitud'), c = el('button', 'lk', 'Cotizar ahora');
    const add = () => agregar('diag-' + nec, N.n, `${s[1]}. ${cond}.` + (med && d.c < 3 ? ` Sugerido: ${s[2][d.c].toLowerCase()}.` : '')); a.onclick = () => { add(); a.textContent = 'Agregado'; setTimeout(() => a.textContent = 'Agregar a mi solicitud', 2000); }; c.onclick = () => { add(); ir('#cotizar'); }; ac.append(a, c); x.push(ac);
  }
  p.replaceChildren(...x); if (foco) h.focus({ preventScroll: true });
};
const elegir = (k, foco) => { nec = k; $$('[role=tab]').forEach(t => { const on = t.dataset.k === k; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; if (on && foco) t.focus(); }); $('#panel').setAttribute('aria-labelledby', 't-' + k); dibujar(); efecto(); };
$$('[data-giro]').forEach(b => b.addEventListener('click', () => escena?.girar(+b.dataset.giro)));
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
    acabado: { p: [X.cor - 13, 19, 20], t: [X.cor, -1.6, 0], d: [.2, 0], mp: [X.cor - 25, 42, 50], mt: [X.cor, -.6, 0], md: [0, .16] },
    interior: { p: [-4, 9, 17], t: [3.4, 3.4, 0], d: [.2, 0], mp: [-7, 18, 46], mt: [4.6, 1.6, 0], md: [0, .15] },
    dentro: { p: [X.ind - 22, 6, 17], t: [X.ind, -.6, 0], d: [.13, -.02], mp: [X.ind - 45, 12, 34], mt: [X.ind, -.6, 0], md: [0, .15] },
  };
  const K = { x: 0, y: 0, z: 30, tx: 0, ty: 0, tz: 0, dx: 0, dy: 0 }; let W, H, vista = 'inicio', movil;
  const ACT = { inicio: 'cal', medicion: 'cal', interior: 'cal', corte: 'cor', acabado: 'cor', calibracion: 'ind', dentro: 'ind', motores: 'mot' }, G = { x: 0, y: 0 };
  const FX = { desgaste: 0, vibra: 0, acabado: 0, cero: 0, golpe: 0, certificado: 0, calor: 0, ruido: 0, parado: 0 }; const fx = id => gsap.to(FX, { ...Object.fromEntries(Object.keys(FX).map(k => [k, k === id ? 1 : 0])), duration: quieto ? 0 : .7, ease: 'power2.out', overwrite: true });
  const lim = v => ACT[vista] === 'cal' ? T.MathUtils.clamp(v, -.6, .6) : v, girar = d => { gsap.killTweensOf(G); gsap.to(G, { y: lim(G.y + d * .6), duration: quieto ? 0 : .6, ease: 'power3.out' }); };
  const dest = n => { const v = V[n], [p, t, d] = movil ? [v.mp, v.mt, v.md] : [v.p, v.t, v.d]; return { x: p[0], y: p[1], z: p[2], tx: t[0], ty: t[1], tz: t[2], dx: d[0], dy: d[1] }; };
  const ver = (n, ya) => { if (ACT[n] !== ACT[vista]) { gsap.killTweensOf(G); gsap.to(G, { x: 0, y: 0, duration: quieto ? 0 : .8 }); } vista = n; gsap.to(K, { ...dest(n), duration: ya || quieto ? 0 : 1.35, ease: 'power3.inOut', overwrite: true }); sucio = true; };
  let dpr = Math.min(devicePixelRatio, cel ? 1.6 : 1.75), sucio = true;
  const medida = () => { W = innerWidth; H = lz.clientHeight; movil = W < 900 || W / H < 1; R.setPixelRatio(dpr); R.setSize(W, H, false); C.aspect = W / H; ver(vista, true); };
  medida(); let aw = W; addEventListener('resize', () => { if (innerWidth !== aw || !matchMedia('(pointer:coarse)').matches) { aw = innerWidth; medida(); } });

  // Arrastrar la mordaza
  const rc = new T.Raycaster(), P = new T.Vector2(), pl = new T.Plane(), pt = new T.Vector3(), nm = new T.Vector3(); let arr = null, rot = null;
  const punto = e => { P.set(e.clientX / W * 2 - 1, -(e.clientY / H) * 2 + 1); rc.setFromCamera(P, C); };
  const local = () => { nm.set(0, 0, 1).applyQuaternion(cal.g.quaternion); pl.setFromNormalAndCoplanarPoint(nm, cal.g.position); return rc.ray.intersectPlane(pl, pt) ? cal.g.worldToLocal(pt.clone()).x : null; };
  const sobre = e => { punto(e); return ACT[vista] === 'cal' && rc.intersectObject(cal.movil, true).length > 0; };
  lz.addEventListener('pointerdown', e => { if (!sobre(e)) { gsap.killTweensOf(G); rot = { x: e.clientX, y: e.clientY, gx: G.x, gy: G.y, v: 0 }; lz.setPointerCapture(e.pointerId); lz.style.cursor = 'grabbing'; return; } const x = local(); if (x === null) return; usar(); arr = { x, mm: S.mm }; lz.setPointerCapture(e.pointerId); lz.style.cursor = 'grabbing'; });
  lz.addEventListener('pointermove', e => { if (rot) { const y = lim(rot.gy + (e.clientX - rot.x) * .008); rot.v = y - G.y; G.y = y; if (e.pointerType === 'mouse') G.x = T.MathUtils.clamp(rot.gx + (e.clientY - rot.y) * .005, -.45, .45); } else if (arr) { punto(e); const x = local(); if (x !== null) medir(arr.mm + (x - arr.x) * 10); } else if (e.pointerType === 'mouse') lz.style.cursor = sobre(e) ? 'ew-resize' : 'grab'; });
  ['pointerup', 'pointercancel'].forEach(n => lz.addEventListener(n, () => { if (rot && !quieto && Math.abs(rot.v) > .004) gsap.to(G, { y: lim(G.y + rot.v * 9), duration: .9, ease: 'power3.out' }); arr = rot = null; lz.style.cursor = ''; }));
  if (!quieto && matchMedia('(pointer:fine)').matches) addEventListener('pointermove', e => gsap.to(S, { px: e.clientX / innerWidth - .5, py: e.clientY / innerHeight - .5, duration: .9, ease: 'power2.out', overwrite: 'auto' }));

  // Etiquetas unidas a las piezas
  const et = $$('[data-parte]').map(el => { const o = new T.Object3D(); const [n, x, y] = el.dataset.parte.split(','); o.position.set(+x, +y, 0); ind.P[n].add(o); return { el, o }; }), q = new T.Vector3();
  const rojo = new T.Color('#d2331c'); let ang = 0, visible = true, lento = 0, n = 0; new IntersectionObserver(([e]) => { visible = e.isIntersecting; lz.style.visibility = visible ? '' : 'hidden'; }).observe($('#escenario'));
  const cuadro = (t, dt) => {
    if (!visible) return; const s = quieto ? 0 : t;
    cal.movil.position.x = S.mm / 10; cal.rueda.rotation.y = -S.mm * .24; cal.leer(S.mm);
    const gi = n => ACT[vista] === n ? G : { x: 0, y: 0 }, tm = quieto ? 0 : 1, gc = gi('cal'), gr = gi('cor'), gn = gi('ind'), gm = gi('mot');
    cal.g.rotation.set(S.py * .1 + gc.x, -.1 + S.px * .16 + gc.y, -.035 + Math.sin(s * .6) * .008); cal.g.position.y = 2.6 + Math.sin(s * .8) * .1;
    cor.giro.rotation.y = -s * 1.5; cor.g.rotation.set(gr.x, S.px * .2 + gr.y, 0); cor.giro.position.x = Math.sin(s * 74) * .07 * FX.vibra; cor.giro.rotation.z = Math.sin(s * 61) * .012 * FX.vibra; cor.desgaste(FX.desgaste); cor.marcas.visible = FX.acabado > .02; cor.marcas.scale.set(1, 1, Math.max(.01, FX.acabado));
    ang += tm * dt * .0024 * (1 - FX.parado); mot.eje.rotation.x = ang; mot.g.rotation.set(gm.x, S.px * .2 + gm.y, 0); mot.cuerpo.position.y = Math.sin(s * 68) * .035 * FX.ruido; const lat = .55 + Math.sin(s * 3) * .2; for (const k in mot.Z) { mot.Z[k].emissiveIntensity = FX[k] * lat * .55; mot.Z[k].color.lerpColors(mot.Z[k].userData.base, rojo, FX[k]); }
    ind.separar(S.ex); ind.g.rotation.set(S.py * .1 + gn.x, S.px * .14 + gn.y, -.1 * FX.golpe); const lib = 1 - Math.max(FX.cero, FX.golpe, FX.certificado); ind.ag.rotation.z = (-.9 + Math.sin(s * .9) * .55) * lib + FX.cero * (-.42 + Math.sin(s * 9) * .012) + FX.golpe * (.75 + Math.sin(s * 31) * .02); ind.P.bisel.rotation.set(.05 * FX.golpe, .13 * FX.golpe, 0); ind.P.cristal.rotation.y = .13 * FX.golpe; ind.gs.forEach(g => g.rotation.z = Math.sin(s * .9) * g.userData.v * .7);
    C.position.set(K.x, K.y, K.z); C.setViewOffset(W, H, -K.dx * W, K.dy * H, W, H); C.lookAt(K.tx, K.ty, K.tz); sol.target.position.set(K.tx, 0, 0); sol.position.set(K.tx - 11, 24, 16); R.render(E, C);
    et.forEach(({ el, o }) => { o.getWorldPosition(q).project(C); el.style.transform = `translate(${((q.x + 1) / 2 * W).toFixed(1)}px,${((1 - q.y) / 2 * H).toFixed(1)}px)`; });
    // Si el equipo va lento, baja la resolución una sola vez
    if (n++ > 40 && dpr > 1) { lento = lento * .95 + dt * .05; if (lento > 30) { dpr = 1; R.setPixelRatio(1); R.setSize(W, H, false); } }
  };
  gsap.ticker.add(cuadro); lz.addEventListener('webglcontextlost', e => { e.preventDefault(); gsap.ticker.remove(cuadro); document.documentElement.classList.add('sin3d'); });
  return { ver, fx, girar, G, FX, foto: () => { R.render(E, C); return lz.toDataURL('image/webp', .9); }, poner: k => Object.entries(piezas).forEach(([n, o]) => o.visible = n === k), R, E, C, info: () => ({ dpr, llamadas: R.info.render.calls, tri: R.info.render.triangles, vista }) };
}

dibujar(); pintar();
(async () => {
  try { await Promise.all([document.fonts.load('700 40px Archivo'), document.fonts.load('400 16px Instrument')]); } catch {}
  escena = montar(); document.documentElement.classList.add('listo'); window.__silva = { escena, S };
  medir(S.mm); cerrar(52, 2);
  if (!quieto) { lenis = new Lenis(); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
  const tx = $$('.paso'), fase = p => { const i = p < .22 ? 0 : p < .72 ? 1 : 2; tx.forEach((x, j) => x.classList.toggle('on', j === i)); $('#dentro').classList.toggle('abierto', S.ex > .72); };
  ScrollTrigger.create({ trigger: '#necesidad', start: 'top 55%', onEnter: () => efecto(), onLeaveBack: () => { escena?.fx(null); escena?.ver('inicio'); if (pz === 'buje') poner('fresa'); } });
  ScrollTrigger.create({ trigger: '#dentro', start: 'top 50%', onEnter: () => { escena?.fx(null); escena?.ver('dentro'); }, onLeaveBack: () => efecto() });
  etapa(quieto ? 3 : 0);
  if (!quieto) {
    const px = (x, de, a, tr) => gsap.fromTo(x, { yPercent: de }, { yPercent: a, ease: 'none', scrollTrigger: { trigger: tr, start: 'top bottom', end: 'bottom top', scrub: true } });
    const LIN = matchMedia('(max-width:900px)').matches ? '78%' : '62%';
    $$('.pasos li').forEach((x, i) => ScrollTrigger.create({ trigger: x, start: 'top ' + LIN, end: 'bottom ' + LIN, onEnter: () => etapa(i), onEnterBack: () => etapa(i) }));
    gsap.fromTo('.avance', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.pasos', start: 'top ' + LIN, end: 'bottom ' + LIN, scrub: true } });
    gsap.fromTo('.copia', { yPercent: 7, rotation: 5 }, { yPercent: -5, rotation: -3, ease: 'none', scrollTrigger: { trigger: '.pasos', start: 'top bottom', end: 'bottom top', scrub: true } });
    px('.regla', 0, -28, '#como');
    $$('.gente figure').forEach((x, i) => { px(x, [14, 5, 24][i], [-9, -3, -15][i], '.gente'); px(x.querySelector('img'), -5, 5, x); }); px('.telon', 22, -22, '.gente');
    if (matchMedia('(min-width:1101px)').matches) $$('#lista li').forEach((x, i) => px(x, [2, 7, 4, 9, 3][i % 5], [-2, -7, -4, -9, -3][i % 5], '#lista'));
  }
  if (quieto || !escena) { document.documentElement.classList.add('fijo3d'); S.ex = 1; $('#dentro').classList.add('abierto'); return; }
  gsap.timeline({ scrollTrigger: { trigger: '#dentro', start: 'top top', end: 'bottom bottom', scrub: .5, onUpdate: t => fase(t.progress) }, onUpdate() { fase(this.progress()); } }).to(S, { ex: 1, duration: 4, ease: 'power1.inOut' }, 1).to(S, { ex: 0, duration: 2.4, ease: 'power2.inOut' }, 7).to({}, { duration: .6 });
  gsap.to('.titular', { yPercent: -28, opacity: 0, ease: 'none', scrollTrigger: { trigger: '#inicio', start: '25% top', end: '85% top', scrub: true } });
})();
