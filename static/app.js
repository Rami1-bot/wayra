import * as THREE from 'three';
import { OrbitControls } from '/static/vendor/OrbitControls.js';

/* ───────── Datos fijos ───────── */
const NR = 70, NC = 35, N = NR * NC, GR = 17, GC = 13, GN = GR * GC;
const PUEBLOS = [
  ['Huaraz', -9.528, -77.528, 3052], ['Carhuaz', -9.282, -77.646, 2638], ['Yungay', -9.139, -77.744, 2458],
  ['Caraz', -9.049, -77.810, 2256], ['Recuay', -9.722, -77.456, 3394], ['Catac', -9.800, -77.430, 3540],
  ['Chavín de Huántar', -9.587, -77.177, 3150], ['Huari', -9.348, -77.171, 3149], ['Chacas', -9.162, -77.365, 3360],
  ['Pomabamba', -8.820, -77.460, 2950], ['Aija', -9.780, -77.611, 3420],
].map(([n, lat, lon, z]) => ({ n, lat, lon, z }));
const RUTAS = [
  { n: 'Huascarán · ruta normal', pts: [['Campo base', -9.143, -77.656, 4200], ['Campo 1', -9.136, -77.635, 5300], ['La Garganta', -9.125, -77.612, 6000], ['Cumbre sur', -9.122, -77.604, 6768]] },
  { n: 'Laguna 69', pts: [['Cebollapampa', -9.056, -77.621, 3900], ['Laguna 69', -9.012, -77.611, 4600]] },
  { n: 'Trek Santa Cruz', pts: [['Cashapampa', -8.961, -77.811, 2900], ['Llamacorral', -8.930, -77.730, 3800], ['Taullipampa', -8.905, -77.640, 4250], ['Punta Unión', -8.900, -77.622, 4750]] },
  { n: 'Laguna Churup', pts: [['Pitec', -9.500, -77.450, 3850], ['Laguna Churup', -9.484, -77.424, 4450]] },
  { n: 'Nevado Pastoruri', pts: [['Centro de visitantes', -9.900, -77.190, 4600], ['Glaciar', -9.917, -77.183, 5000]] },
].map(r => ({ n: r.n, v: r.n.startsWith('Huascarán') ? [2, 10] : [6, 15], pts: r.pts.map(([n, lat, lon, z]) => ({ n, lat, lon, z })) }));
const enVentana = (r, h) => h >= r.v[0] && h <= r.v[1];

const CAT = [
  { n: 'Bajo', max: 12, c: '#6F9A5E' }, { n: 'Medio', max: 22, c: '#D9A441' },
  { n: 'Alto', max: 32, c: '#E07B39' }, { n: 'Muy alto', max: 1e9, c: '#B23A22' },
];
const catOf = f => CAT.find(c => f < c.max);
const NIVEL = [
  { n: 'Helada fuerte', max: -3, bg: '#2F5E86', fg: '#fff' }, { n: 'Helada', max: 0, bg: '#3F7EA6', fg: '#fff' },
  { n: 'Noche fría', max: 3, bg: '#CFE1EC', fg: '#24496B' }, { n: 'Sin helada', max: 1e9, bg: '#EFE7D8', fg: '#7A6A58' },
];
const nivelOf = t => NIVEL.find(l => t < l.max);

const CAPAS = {
  fuego: { t: 'Peligro de incendio', u: '', stops: [[0, '#6F9A5E'], [8, '#9DBA77'], [12, '#E3C068'], [22, '#E39548'], [32, '#C4552D'], [50, '#7E2A1C']], cats: true, nieve: true },
  helada: { t: 'Temperatura mínima de la noche', u: '°C', stops: [[-8, '#24496B'], [-3, '#3F7EA6'], [0, '#8DB8D3'], [3, '#D4E4EC'], [6, '#EEE7D6'], [12, '#EBCF9A'], [18, '#E2A160']], nieve: true },
  temp: { t: 'Temperatura', u: '°C', stops: [[-12, '#2F5E86'], [-4, '#5D93BC'], [2, '#A9C9DC'], [8, '#EDE6D2'], [14, '#EFCB8B'], [20, '#E39548'], [28, '#C4552D']] },
  hum: { t: 'Humedad relativa', u: '%', stops: [[5, '#C9893A'], [25, '#E3C068'], [50, '#EFE9D8'], [75, '#9CC3B4'], [100, '#3F7EA6']] },
  viento: { t: 'Viento', u: 'km/h', stops: [[0, '#F2ECDE'], [8, '#D2DDB9'], [16, '#97B57F'], [28, '#5E7D4F'], [45, '#2F4A2A']] },
};
const SECCION = {
  quemas: { capa: 'fuego', t: 'Peligro de incendio en 3D', s: 'Colores = índice de incendio a la hora elegida. Arrastra para girar, rueda para acercar.' },
  heladas: { capa: 'helada', t: 'Heladas de la noche', s: 'Colores = temperatura mínima esperada entre las 18:00 y las 08:00. Blanco = nevados.' },
  montana: { capa: 'temp', t: 'Rutas de la Cordillera Blanca', s: 'La ruta elegida se dibuja sobre el relieve. Colores = temperatura a la hora elegida.' },
  satelite: { capa: 'fuego', t: 'Satélite 3D', s: 'Imagen satelital real con el pronóstico encima. Ctrl + arrastrar para inclinar y girar.' },
  compara: { capa: 'temp', t: 'IA vs modelo global', s: 'El mismo instante visto por el modelo global (izquierda) y por Wayra (derecha).' },
};

/* ───────── Estado ───────── */
const S = { sec: 'inicio', capa: 'fuego', h: 14, pueblo: 0, ruta: 1, dia: 0, fuente: 'demo', inicio: '2024-07-21', play: null };
try { const g = JSON.parse(localStorage.getItem('wayraPref') || '{}'); if (g.pueblo >= 0) S.pueblo = g.pueblo; if (g.ruta >= 0) S.ruta = g.ruta; } catch {}
const guardarPref = () => { try { localStorage.setItem('wayraPref', JSON.stringify({ pueblo: S.pueblo, ruta: S.ruta })); } catch {} };
let META, D;
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = (v, d = 0) => (Math.round(v * 10 ** d) / 10 ** d).toLocaleString('es-PE', { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−');

/* ───────── Física ───────── */
function ffwi(Tc, RH, ws) {
  const Tf = Tc * 9 / 5 + 32, H = clamp(RH, 0, 100), w = ws * 2.23694;
  const m = H < 10 ? 0.03229 + 0.281073 * H - 0.000578 * H * Tf
    : H < 50 ? 2.22749 + 0.160107 * H - 0.01478 * Tf
    : 21.0606 + 0.005565 * H * H - 0.00035 * H * Tf - 0.483199 * H;
  const r = m / 30, eta = 1 - 2 * r + 1.5 * r * r - 0.5 * r * r * r;
  return clamp(eta * Math.sqrt(1 + w * w) / 0.3002, 0, 100);
}
function sensacion(Tc, ws) {
  const v = ws * 3.6;
  return Tc <= 10 && v >= 4.8 ? 13.12 + 0.6215 * Tc - 11.37 * v ** 0.16 + 0.3965 * Tc * v ** 0.16 : Tc;
}
const puedeQuemar = p => p.F < 12 && p.WS < 3 && p.RH >= 35;

/* ───────── Tiempo ───────── */
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
const parseT = s => ({ y: +s.slice(0, 4), m: +s.slice(5, 7), d: +s.slice(8, 10), h: +s.slice(11, 13), date: s.slice(0, 10) });
const fdia = date => { const [y, m, d] = date.split('-').map(Number); return `${DIAS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${d} ${MESES[m - 1]}`; };
const hh = h => String(h).padStart(2, '0') + ':00';
const prevDate = date => { const [y, m, d] = date.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10); };
const nocheDe = t => { const p = parseT(t); return p.h >= 18 ? p.date : p.h <= 8 ? prevDate(p.date) : null; };

/* ───────── Rejilla ───────── */
let LAT0, DLAT, LON0, DLON;
const cellOf = (lat, lon) => [clamp(Math.round((lat - LAT0) / DLAT), 0, NR - 1), clamp(Math.round((lon - LON0) / DLON), 0, NC - 1)];
function bil(a, rf, cf, off = 0) {
  rf = clamp(rf, 0, NR - 1); cf = clamp(cf, 0, NC - 1);
  const r0 = Math.min(Math.floor(rf), NR - 2), c0 = Math.min(Math.floor(cf), NC - 2), fr = rf - r0, fc = cf - c0, i = off + r0 * NC + c0;
  return (a[i] * (1 - fc) + a[i + 1] * fc) * (1 - fr) + (a[i + NC] * (1 - fc) + a[i + NC + 1] * fc) * fr;
}

/* Lectura en un punto (con corrección por altura real si se da z) */
function punto(h, lat, lon, z, ruta = false) {
  const [r, c] = cellOf(lat, lon), i = h * N + r * NC + c, dem = META.dem[r * NC + c];
  let T = D.T[i], RH = D.RH[i], WS = D.WS[i];
  if (z != null) { const dz = (z - dem) / 1000; T -= 6.5 * dz; if (ruta) WS *= Math.max(0.5, 1 + 0.1 * dz); }
  return { T, RH, WS, F: ffwi(T, RH, WS), SC: sensacion(T, WS), dem };
}

/* Campo de la capa en la hora h */
const cacheMin = {};
function tminCampo(key, src = 'ia') {
  const k = src + key; if (cacheMin[k]) return cacheMin[k];
  const n = src === 'ia' ? N : GN, A = src === 'ia' ? D.T : D.gT, out = new Float32Array(n).fill(99);
  D.times.forEach((t, h) => { if (nocheDe(t) === key) for (let j = 0; j < n; j++) out[j] = Math.min(out[j], A[h * n + j]); });
  return (cacheMin[k] = out);
}
function nocheClave(h) {
  const k = nocheDe(D.times[h]) || parseT(D.times[h]).date;
  return D.times.some(t => nocheDe(t) === k) ? k : nocheDe(D.times[D.n - 1]);
}
function campo(capa, h, src = 'ia') {
  const n = src === 'ia' ? N : GN, o = h * n, T = src === 'ia' ? D.T : D.gT, RH = src === 'ia' ? D.RH : D.gRH, WS = src === 'ia' ? D.WS : D.gWS;
  if (capa === 'temp') return T.subarray(o, o + n);
  if (capa === 'hum') return RH.subarray(o, o + n);
  if (capa === 'viento') { const a = new Float32Array(n); for (let j = 0; j < n; j++) a[j] = WS[o + j] * 3.6; return a; }
  if (capa === 'helada') return tminCampo(nocheClave(h), src);
  if (src === 'ia') return D.F.subarray(o, o + n);
  const a = new Float32Array(n); for (let j = 0; j < n; j++) a[j] = ffwi(T[o + j], RH[o + j], WS[o + j]); return a;
}

/* ───────── Color ───────── */
const hex = s => [parseInt(s.slice(1, 3), 16) / 255, parseInt(s.slice(3, 5), 16) / 255, parseInt(s.slice(5, 7), 16) / 255];
const LUT = {};
for (const [k, c] of Object.entries(CAPAS)) {
  const st = c.stops, lo = st[0][0], hi = st[st.length - 1][0], srgb = new Uint8ClampedArray(256 * 3), lin = new Float32Array(256 * 3), col = new THREE.Color();
  for (let i = 0; i < 256; i++) {
    const v = lo + (hi - lo) * i / 255; let j = 0; while (j < st.length - 2 && v > st[j + 1][0]) j++;
    const t = clamp((v - st[j][0]) / (st[j + 1][0] - st[j][0]), 0, 1), a = hex(st[j][1]), b = hex(st[j + 1][1]);
    const rgb = a.map((x, q) => x + (b[q] - x) * t);
    rgb.forEach((x, q) => srgb[i * 3 + q] = x * 255);
    col.setRGB(rgb[0], rgb[1], rgb[2], THREE.SRGBColorSpace); lin[i * 3] = col.r; lin[i * 3 + 1] = col.g; lin[i * 3 + 2] = col.b;
  }
  LUT[k] = { lo, hi, srgb, lin };
}
const lutIdx = (L, v) => clamp(Math.round((v - L.lo) / (L.hi - L.lo) * 255), 0, 255) * 3;
const SNOW_LIN = new THREE.Color('#F4F5F3'), SKIRT_TOP = new THREE.Color('#B89E7C'), SKIRT_BOT = new THREE.Color('#8E7759');

/* ───────── Relieve 3D (Three.js) ───────── */
const K = 10, EX = 3, BASE = -0.32, UP = 3;
let R3 = null;
function initThree() {
  const host = $('#three');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.5 : 2)); host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#F3ECDF', 38, 75);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 200);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.maxPolarAngle = 1.32; controls.minDistance = 3; controls.maxDistance = 45;
  controls.autoRotate = true; controls.autoRotateSpeed = 0.35;
  controls.addEventListener('start', () => { controls.autoRotate = false; R3.anim = null; });

  scene.add(new THREE.HemisphereLight('#FFF6E6', '#A48C6C', 1.45));
  const sun = new THREE.DirectionalLight('#FFEFD6', 2.3); sun.position.set(-9, 13, -7); scene.add(sun);

  const lonC = LON0 + DLON * (NC - 1) / 2, latC = LAT0 + DLAT * (NR - 1) / 2;
  const wx = lon => (lon - lonC) * K, wz = lat => -(lat - latC) * K, wy = m => m / 1000 / 111 * K * EX;
  const R = (NR - 1) * UP + 1, C = (NC - 1) * UP + 1, nv = R * C;
  const pos = new Float32Array(nv * 3), colA = new Float32Array(nv * 3), demV = new Float32Array(nv), rfA = new Float32Array(nv), cfA = new Float32Array(nv);
  for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) {
    const v = i * C + j, rf = i / UP, cf = j / UP, z = bil(META.dem, rf, cf);
    rfA[v] = rf; cfA[v] = cf; demV[v] = z;
    pos[v * 3] = wx(LON0 + cf * DLON); pos[v * 3 + 1] = wy(z); pos[v * 3 + 2] = wz(LAT0 + rf * DLAT);
  }
  const idx = [];
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) { const a = i * C + j, b = a + 1, c = a + C, d = c + 1; idx.push(a, b, c, b, d, c); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(colA, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  const terrain = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  scene.add(terrain);

  // Paredes de la maqueta
  const ring = [];
  for (let j = 0; j < C; j++) ring.push(j);
  for (let i = 1; i < R; i++) ring.push(i * C + C - 1);
  for (let j = C - 2; j >= 0; j--) ring.push((R - 1) * C + j);
  for (let i = R - 2; i >= 0; i--) ring.push(i * C);
  const sp = [], sc = [];
  for (let k = 0; k < ring.length - 1; k++) {
    const a = ring[k], b = ring[k + 1], A = [pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2]], B = [pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]];
    const Ab = [A[0], BASE, A[2]], Bb = [B[0], BASE, B[2]];
    sp.push(...A, ...Ab, ...B, ...B, ...Ab, ...Bb);
    for (const top of [1, 0, 1, 1, 0, 0]) { const c = top ? SKIRT_TOP : SKIRT_BOT; sc.push(c.r, c.g, c.b); }
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3)); sg.computeVertexNormals();
  scene.add(new THREE.Mesh(sg, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  const W = (C - 1) / UP * DLON * K, Dp = (R - 1) / UP * DLAT * K;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(W + 0.9, 0.14, Dp + 0.9), new THREE.MeshLambertMaterial({ color: '#E3D8C5' }));
  plinth.position.y = BASE - 0.07; scene.add(plinth);
  const sh = document.createElement('canvas'); sh.width = sh.height = 128; const g = sh.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 10, 64, 64, 64); grd.addColorStop(0, 'rgba(70,50,30,.28)'); grd.addColorStop(1, 'rgba(70,50,30,0)'); g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.9, Dp * 1.35), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sh), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = BASE - 0.16; scene.add(shadow);

  const home = { cam: new THREE.Vector3(-8.5, 14.5, 17), tgt: new THREE.Vector3(0, 0.4, 0.5) };
  camera.position.copy(home.cam); controls.target.copy(home.tgt);
  R3 = { renderer, scene, camera, controls, terrain, geo, colA, demV, rfA, cfA, nv, wx, wy, wz, home, routeGroup: null, anim: null, ray: new THREE.Raycaster() };

  const ro = new ResizeObserver(() => {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
  });
  ro.observe(host);
  R3.vis = true;
  new IntersectionObserver(es => { R3.vis = es[0].isIntersecting; }).observe(host);

  // Lectura al pasar el mouse
  let pend = null;
  renderer.domElement.addEventListener('pointermove', e => { pend = e; });
  renderer.domElement.addEventListener('pointerleave', () => { pend = null; $('#tip').hidden = true; });
  const v3 = new THREE.Vector3();
  (function loop() {
    requestAnimationFrame(loop);
    if (R3.anim) {
      const a = R3.anim; a.t = Math.min(1, a.t + 0.035); const k = 1 - (1 - a.t) ** 3;
      camera.position.lerpVectors(a.c0, a.c1, k); controls.target.lerpVectors(a.t0, a.t1, k); if (a.t >= 1) R3.anim = null;
    }
    if (!R3.vis || document.hidden || $('#layout').hidden || host.hidden) return;
    controls.update(); renderer.render(scene, camera);
    $('#compass svg').style.transform = `rotate(${controls.getAzimuthalAngle() * 180 / Math.PI}deg)`;
    if (S.sec !== 'satelite' && S.sec !== 'compara') {
      const w = host.clientWidth, h = host.clientHeight;
      for (const el of document.querySelectorAll('#labels .pin')) {
        v3.set(+el.dataset.x, +el.dataset.y, +el.dataset.z).project(camera);
        const vis = v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05;
        el.style.display = vis ? '' : 'none';
        if (vis) el.style.transform = `translate(${(v3.x + 1) / 2 * w}px, ${(1 - v3.y) / 2 * h}px) translate(-50%, -100%)`;
      }
    }
    if (pend) { tooltip(pend); pend = null; }
  })();
}
function tooltip(e) {
  const rect = R3.renderer.domElement.getBoundingClientRect();
  const m = new THREE.Vector2((e.clientX - rect.left) / rect.width * 2 - 1, -(e.clientY - rect.top) / rect.height * 2 + 1);
  R3.ray.setFromCamera(m, R3.camera);
  const hit = R3.ray.intersectObject(R3.terrain)[0], tip = $('#tip');
  if (!hit) { tip.hidden = true; return; }
  const lon = hit.point.x / K + LON0 + DLON * (NC - 1) / 2, lat = -hit.point.z / K + LAT0 + DLAT * (NR - 1) / 2;
  const [r, c] = cellOf(lat, lon), p = punto(S.h, lat, lon), j = r * NC + c;
  const extra = S.capa === 'helada' ? `<div class="r">Mínima de la noche<em>${fmt(campo('helada', S.h)[j], 1)} °C</em></div>` : '';
  tip.innerHTML = `<b>${fmt(p.dem)} m</b> <span class="muted">· ${fmt(-lat, 2)}° S, ${fmt(-lon, 2)}° O</span>
    <div class="r">Incendio<em>${fmt(p.F)} · ${catOf(p.F).n}</em></div><div class="r">Temperatura<em>${fmt(p.T, 1)} °C</em></div>
    <div class="r">Humedad<em>${fmt(p.RH)} %</em></div><div class="r">Viento<em>${fmt(p.WS * 3.6)} km/h</em></div>${extra}`;
  tip.hidden = false;
  const vw = $('#view').clientWidth;
  tip.style.left = Math.min(e.clientX - rect.left + 16, vw - 200) + 'px'; tip.style.top = (e.clientY - rect.top + 12) + 'px';
}
function pintarRelieve() {
  if (!R3) return;
  const f = campo(S.capa, S.h), L = LUT[S.capa], nieve = CAPAS[S.capa].nieve, { colA, demV, rfA, cfA, nv } = R3;
  for (let v = 0; v < nv; v++) {
    if (nieve && demV[v] > 4800) { const t = clamp((demV[v] - 4800) / 300, 0, 1), q = lutIdx(L, bil(f, rfA[v], cfA[v]));
      colA[v * 3] = L.lin[q] + (SNOW_LIN.r - L.lin[q]) * t; colA[v * 3 + 1] = L.lin[q + 1] + (SNOW_LIN.g - L.lin[q + 1]) * t; colA[v * 3 + 2] = L.lin[q + 2] + (SNOW_LIN.b - L.lin[q + 2]) * t; continue; }
    const q = lutIdx(L, bil(f, rfA[v], cfA[v]));
    colA[v * 3] = L.lin[q]; colA[v * 3 + 1] = L.lin[q + 1]; colA[v * 3 + 2] = L.lin[q + 2];
  }
  R3.geo.attributes.color.needsUpdate = true;
}
const superficie = (lat, lon) => R3.wy(bil(META.dem, (lat - LAT0) / DLAT, (lon - LON0) / DLON));
function volarA(tgt, off) {
  R3.controls.autoRotate = false;
  R3.anim = { t: 0, c0: R3.camera.position.clone(), t0: R3.controls.target.clone(), t1: tgt, c1: tgt.clone().add(off) };
}
function dibujarRuta() {
  if (!R3) return;
  if (R3.routeGroup) { R3.scene.remove(R3.routeGroup); R3.routeGroup.traverse(o => o.geometry && o.geometry.dispose()); R3.routeGroup = null; }
  if (S.sec !== 'montana') return;
  const r = RUTAS[S.ruta], pts = [], grp = new THREE.Group();
  r.pts.forEach((p, k) => {
    if (k === 0) return; const a = r.pts[k - 1];
    for (let s = 0; s <= 24; s++) { const t = s / 24, lat = a.lat + (p.lat - a.lat) * t, lon = a.lon + (p.lon - a.lon) * t; pts.push(new THREE.Vector3(R3.wx(lon), superficie(lat, lon) + 0.05, R3.wz(lat))); }
  });
  grp.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.035, 8), new THREE.MeshLambertMaterial({ color: '#C4552D' })));
  for (const p of r.pts) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14), new THREE.MeshLambertMaterial({ color: '#FFFDF8' })); m.position.set(R3.wx(p.lon), superficie(p.lat, p.lon) + 0.06, R3.wz(p.lat)); grp.add(m); }
  R3.scene.add(grp); R3.routeGroup = grp;
  const lat = r.pts.reduce((s, p) => s + p.lat, 0) / r.pts.length, lon = r.pts.reduce((s, p) => s + p.lon, 0) / r.pts.length;
  volarA(new THREE.Vector3(R3.wx(lon), superficie(lat, lon), R3.wz(lat)), new THREE.Vector3(-3.6, 5.2, 6.4));
}
function etiquetas() {
  const box = $('#labels'); box.innerHTML = '';
  if (!R3 || S.sec === 'satelite' || S.sec === 'compara') return;
  const items = S.sec === 'montana'
    ? RUTAS[S.ruta].pts.filter((_, k, all) => k === 0 || k === all.length - 1).map(p => ({ n: `${p.n} · ${fmt(p.z)} m`, lat: p.lat, lon: p.lon, cls: 'ruta', dy: 0.14 }))
    : PUEBLOS.map((p, k) => ({ n: p.n, lat: p.lat, lon: p.lon, cls: k === S.pueblo ? 'on' : '', k, dy: 0.05 }));
  for (const it of items) {
    const b = document.createElement('button'); b.className = 'pin ' + it.cls;
    b.dataset.x = R3.wx(it.lon); b.dataset.y = superficie(it.lat, it.lon) + it.dy; b.dataset.z = R3.wz(it.lat);
    b.innerHTML = `<span>${it.n}</span><i></i>`;
    if (it.k != null) b.onclick = () => { S.pueblo = it.k; render(); };
    box.appendChild(b);
  }
}

/* ───────── Pintado 2D (comparación y satélite) ───────── */
let HS;
function sombreado() {
  HS = new Float32Array(N); const L = [-0.542, 0.542, 0.643], dx = 3000;
  for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) {
    const z = (rr, cc) => META.dem[clamp(rr, 0, NR - 1) * NC + clamp(cc, 0, NC - 1)];
    const gx = (z(r, c + 1) - z(r, c - 1)) / (2 * dx) * 2.2, gy = (z(r + 1, c) - z(r - 1, c)) / (2 * dx) * 2.2, n = Math.hypot(gx, gy, 1);
    HS[r * NC + c] = Math.max(0, (-gx * L[0] - gy * L[1] + L[2]) / n);
  }
}
function pintarCanvas(cv, capa, h, src, alphaNieve = 1) {
  const W = NC * 8, H = NR * 8; cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), img = g.createImageData(W, H), f = campo(capa, h, src), L = LUT[capa], nieve = CAPAS[capa].nieve;
  const glat0 = META.glats[0], glon0 = META.glons[0];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const rf = (H - y - 0.5) / H * NR - 0.5, cf = (x + 0.5) / W * NC - 0.5;
    let v;
    if (src === 'ia') v = bil(f, rf, cf);
    else { const lat = LAT0 + rf * DLAT, lon = LON0 + cf * DLON, gi = clamp(Math.round((glat0 - lat) / 0.25), 0, GR - 1), gj = clamp(Math.round((lon - glon0) / 0.25), 0, GC - 1); v = f[gi * GC + gj]; }
    const s = 0.62 + 0.55 * bil(HS, rf, cf), q = lutIdx(L, v), o = (y * W + x) * 4, z = bil(META.dem, rf, cf);
    let r = L.srgb[q], gg = L.srgb[q + 1], b = L.srgb[q + 2], a = 255;
    if (nieve && z > 4800) { const t = clamp((z - 4800) / 300, 0, 1); r += (244 - r) * t; gg += (245 - gg) * t; b += (243 - b) * t; a = 255 * (1 - t * alphaNieve); }
    img.data[o] = r * s; img.data[o + 1] = gg * s; img.data[o + 2] = b * s; img.data[o + 3] = a;
  }
  g.putImageData(img, 0, 0);
  return cv;
}
function pintarCompara() {
  pintarCanvas($('#cvGfs'), S.capa, S.h, 'gfs'); pintarCanvas($('#cvIa'), S.capa, S.h, 'ia');
  const P = PUEBLOS[S.pueblo], [r, c] = cellOf(P.lat, P.lon), fi = campo(S.capa, S.h, 'ia'), fg = campo(S.capa, S.h, 'gfs'), u = CAPAS[S.capa].u;
  const g = fg[clamp(Math.round((META.glats[0] - P.lat) / 0.25), 0, GR - 1) * GC + clamp(Math.round((P.lon - META.glons[0]) / 0.25), 0, GC - 1)], ia = fi[r * NC + c];
  $('#cmpInfo').innerHTML = `<div class="box"><small>${CAPAS[S.capa].t} en ${P.n}</small>
    <div class="vs"><span><small>GFS</small><b>${fmt(g, 1)}</b></span><span style="text-align:right"><small>Wayra</small><b style="color:var(--terracota)">${fmt(ia, 1)}</b></span></div>
    <p>${u ? 'en ' + u + ' · ' : ''}diferencia ${ia - g >= 0 ? '+' : ''}${fmt(ia - g, 1)}</p></div>
    <div class="box"><p><b style="font-size:15px;color:var(--ink)">Cómo leer</b><br>Ambos mapas usan los mismos colores. A la izquierda, cada bloque es una caja del modelo global. A la derecha, la IA dibuja valles, laderas y nevados.</p></div>
    <div class="box"><p>Cambia de pueblo en la tabla de la derecha o mueve la hora para comparar otro momento.</p></div>`;
}

/* ───────── Satélite 3D (deck.gl) ───────── */
let DK = null;
function bitmapCapa() {
  const cv = pintarCanvas(document.createElement('canvas'), S.capa, S.h, 'ia', 1);
  return new deck.BitmapLayer({ id: 'capa', image: cv, opacity: 0.62, bounds: [LON0 - DLON / 2, LAT0 - DLAT / 2, LON0 + DLON * (NC - 0.5), LAT0 + DLAT * (NR - 0.5)], extensions: [new deck._TerrainExtension()] });
}
function capasDeck() {
  return [
    new deck.TerrainLayer({
      id: 'relieve', minZoom: 0, maxZoom: 12, strategy: 'no-overlap', operation: 'terrain+draw', meshMaxError: 6,
      elevationDecoder: { rScaler: 256, gScaler: 1, bScaler: 1 / 256, offset: -32768 },
      onTileError: () => { $('#satAviso').hidden = false; },
      elevationData: 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
      texture: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    }),
    bitmapCapa(),
    new deck.TextLayer({
      id: 'pueblos', data: PUEBLOS, getPosition: d => [d.lon, d.lat], getText: d => d.n, getSize: 13, getColor: [43, 33, 24],
      fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 600, background: true, getBackgroundColor: [255, 253, 248, 235], backgroundPadding: [6, 3],
      characterSet: 'auto', getPixelOffset: [0, -14], extensions: [new deck._TerrainExtension()],
    }),
  ];
}
function initDeck() {
  if (DK || !window.deck) return;
  DK = new deck.Deck({
    parent: $('#deck'), controller: true,
    initialViewState: { longitude: -77.6, latitude: -9.35, zoom: 8.7, pitch: 58, bearing: 25, maxPitch: 80 },
    layers: capasDeck(),
  });
}
function actualizarDeck() { if (DK) DK.setProps({ layers: capasDeck() }); }

/* ───────── Gráficos SVG ───────── */
function grafico({ series, lo, hi, bandas = [], cero = false, unidad = '', marcas = [], W = 360, H = 150, hora = true }) {
  const L = 30, B = 20, T = 8, n = D.n, X = i => L + (W - L - 6) * i / (n - 1), Y = v => T + (H - T - B) * (1 - (clamp(v, lo, hi) - lo) / (hi - lo));
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}">`;
  D.times.forEach((t, i) => { const p = parseT(t); if (i < n - 1 && (p.h >= 18 || p.h < 6)) s += `<rect x="${X(i)}" y="${T}" width="${X(i + 1) - X(i) + 0.5}" height="${H - T - B}" fill="#EEF2F3"/>`; });
  for (const b of bandas) s += `<rect x="${L}" y="${Y(b[1])}" width="${W - L - 6}" height="${Y(b[0]) - Y(b[1])}" fill="${b[2]}" opacity=".16"/>`;
  for (let k = 0; k <= 4; k++) { const v = lo + (hi - lo) * k / 4; s += `<line x1="${L}" x2="${W - 6}" y1="${Y(v)}" y2="${Y(v)}" stroke="#E8DFCF" stroke-width=".7"/><text x="${L - 5}" y="${Y(v) + 3.5}" text-anchor="end">${fmt(v)}</text>`; }
  if (cero && lo < 0 && hi > 0) s += `<line x1="${L}" x2="${W - 6}" y1="${Y(0)}" y2="${Y(0)}" stroke="#3F7EA6" stroke-dasharray="3 3"/>`;
  D.times.forEach((t, i) => { const p = parseT(t); if (p.h === 0 || i === 0) s += `<text x="${X(i) + 3}" y="${H - 5}">${fdia(p.date)}</text><line x1="${X(i)}" x2="${X(i)}" y1="${T}" y2="${H - B}" stroke="#D9CDB8" stroke-width=".7"/>`; });
  for (const se of series) s += `<polyline fill="none" stroke="${se.c}" stroke-width="${se.w || 2}" stroke-linejoin="round" ${se.dash ? 'stroke-dasharray="4 3"' : ''} points="${se.v.map((v, i) => X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(' ')}"/>`;
  for (const m of marcas) s += `<circle cx="${X(m.i)}" cy="${Y(m.v)}" r="3.5" fill="${m.c}" stroke="#fff" stroke-width="1.5"/>`;
  if (hora) s += `<line x1="${X(S.h)}" x2="${X(S.h)}" y1="${T}" y2="${H - B}" stroke="#2B2118" stroke-width="1.2"/><circle cx="${X(S.h)}" cy="${Y(series[0].v[S.h])}" r="4.5" fill="#2B2118" stroke="#fff" stroke-width="2"/>`;
  return s + `<text x="${L}" y="${T - 1}" style="font-weight:600">${unidad}</text></svg>`;
}
const icon = (id, cls = '') => `<svg class="${cls}"><use href="#${id}"/></svg>`;


/* ───────── Contenido bajo el 3D ───────── */
const habitable = j => META.dem[j] <= 4800;
function cercano(j) {
  const lat = LAT0 + Math.floor(j / NC) * DLAT, lon = LON0 + (j % NC) * DLON;
  let best = null, bd = 1e9; for (const p of PUEBLOS) { const d = Math.hypot(p.lat - lat, p.lon - lon); if (d < bd) { bd = d; best = p; } }
  return bd < 0.2 ? `cerca de ${best.n}` : `a ${fmt(META.dem[j])} m de altura`;
}
function kpisRegion() {
  const o = S.h * N, tmin = campo('helada', S.h);
  let hab = 0, alto = 0, hel = 0, jT = -1, jt = -1, jw = -1;
  for (let j = 0; j < N; j++) {
    if (!habitable(j)) continue; hab++;
    if (D.F[o + j] >= 22) alto++; if (tmin[j] < 0) hel++;
    if (jT < 0 || D.T[o + j] > D.T[o + jT]) jT = j; if (jt < 0 || D.T[o + j] < D.T[o + jt]) jt = j; if (jw < 0 || D.WS[o + j] > D.WS[o + jw]) jw = j;
  }
  const k = (acc, ic, tit, val, un, txt) => `<div class="kpi" style="--acc:${acc}"><small>${icon(ic)}${tit}</small><b>${val}<em>${un}</em></b><p>${txt}</p></div>`;
  return `<div class="kpi4">
    ${k('#C4552D', 'i-llama', 'Peligro alto o extremo', fmt(alto / hab * 100), '%', 'del territorio habitado a esta hora')}
    ${k('#D9A441', 'i-termo', 'Temperatura', `${fmt(D.T[o + jt])} a ${fmt(D.T[o + jT])}`, '°C', `más calor ${cercano(jT)}`)}
    ${k('#5E7D4F', 'i-viento', 'Viento más fuerte', fmt(D.WS[o + jw] * 3.6), 'km/h', cercano(jw))}
    ${k('#3F7EA6', 'i-copo', 'Helada esta noche', fmt(hel / hab * 100), '%', `del territorio bajo 0 °C · noche del ${fdia(nocheClave(S.h))}`)}
  </div>`;
}
function horasLugar() {
  const top = RUTAS[S.ruta].pts[RUTAS[S.ruta].pts.length - 1], lug = S.sec === 'montana' ? { ...top, ruta: true } : PUEBLOS[S.pueblo];
  let s = '';
  for (let h = Math.max(0, S.h - 2); h < Math.min(D.n, S.h + 22); h++) {
    const p = punto(h, lug.lat, lug.lon, lug.z, !!lug.ruta), t = parseT(D.times[h]);
    const bar = S.sec === 'quemas' ? catOf(p.F).c : S.sec === 'heladas' ? nivelOf(p.T).bg : (() => { const L = LUT.temp, q = lutIdx(L, p.T); return `rgb(${L.srgb[q]},${L.srgb[q + 1]},${L.srgb[q + 2]})`; })();
    const extra = S.sec === 'quemas' ? `Índice ${fmt(p.F)}` : S.sec === 'montana' ? `Sens. ${fmt(p.SC)}°` : `${fmt(p.RH)} %`;
    s += `<div class="hour ${h === S.h ? 'now' : ''}" data-h="${h}"><small>${t.h === 0 ? fdia(t.date).slice(0, 6) : hh(t.h)}</small><i style="background:${bar}"></i><b>${fmt(p.T)}°</b><span>${fmt(p.WS * 3.6)} km/h</span><span>${extra}</span></div>`;
  }
  return `<div class="card"><div class="head-row"><h3>Hora a hora en ${lug.n}</h3><span class="muted">Toca una hora para verla en el mapa</span></div><div class="hours">${s}</div></div>`;
}
function veredictoDia(P, dia) {
  const hs = D.times.map((t, h) => [parseT(t), h]).filter(([p]) => p.date === dia && p.h >= 6 && p.h <= 18);
  const vals = hs.map(([p, h]) => ({ hr: p.h, ...punto(h, P.lat, P.lon, P.z) }));
  const ok = vals.filter(puedeQuemar).map(v => v.hr), Fmax = Math.max(...vals.map(v => v.F));
  if (!vals.length) return null;
  if (ok.length) { const w = []; for (const x of ok) { const l = w[w.length - 1]; if (l && x === l[1] + 1) l[1] = x; else w.push([x, x]); } w.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]));
    return { ok: true, txt: `de ${hh(w[0][0])} a ${hh(w[0][1] + 1)}`, a: w[0][0], b: w[0][1] + 1, Fmax }; }
  const n = f => vals.filter(f).length, r = [[n(v => v.WS >= 3), 'mucho viento'], [n(v => v.RH < 35), 'aire seco'], [n(v => v.F >= 12), 'índice alto']].sort((a, b) => b[0] - a[0]);
  return { ok: false, txt: r[0][1], Fmax };
}
function debajoQuemas() {
  const dia = parseT(D.times[S.h]).date;
  const cards = PUEBLOS.map((P, k) => {
    const v = veredictoDia(P, dia); if (!v) return '';
    const c = catOf(v.Fmax);
    return `<button class="tcard ${k === S.pueblo ? 'on' : ''}" data-pueblo="${k}"><div class="row"><strong>${P.n}</strong><span class="estado" style="background:${v.ok ? '#E5EEDD' : '#F6E0D6'};color:${v.ok ? '#3F5A33' : '#9A3B1C'}">${v.ok ? 'Se puede' : 'No quemar'}</span></div>
      <small>${v.ok ? 'Ventana ' + v.txt : 'Motivo: ' + v.txt}</small><div class="mini"><span>${icon('i-llama')}Índice máx. ${fmt(v.Fmax)}</span><span style="color:${c.c};font-weight:600">${c.n}</span></div></button>`;
  }).join('');
  return `${kpisRegion()}${horasLugar()}<div class="card"><div class="head-row"><h3>¿Se puede quemar el ${fdia(dia)}?</h3><span class="muted">Los 11 pueblos de un vistazo</span></div><div class="tgrid">${cards}</div></div>`;
}
function barrasHelada() {
  const noches = [...new Set(D.times.map(nocheDe).filter(Boolean))];
  const bars = noches.map(key => {
    const f = tminCampo(key); let hab = 0, a = 0, b = 0; for (let j = 0; j < N; j++) if (habitable(j)) { hab++; if (f[j] < -3) a++; else if (f[j] < 0) b++; }
    return `<div class="b"><span>${fdia(key)}</span><div class="track"><i style="width:${a / hab * 100}%;background:#2F5E86"></i><i style="width:${b / hab * 100}%;background:#8DB8D3"></i></div><span>${fmt((a + b) / hab * 100)} %</span></div>`;
  }).join('');
  return `<div class="card"><h3>Territorio con helada cada noche</h3><p class="muted">Área habitada (bajo 4 800 m) que baja de 0 °C. Azul oscuro: bajo −3 °C.</p><div class="bars">${bars}</div></div>`;
}
function debajoHeladas() {
  const noches = [...new Set(D.times.map(nocheDe).filter(Boolean))];
  const rows = PUEBLOS.map((P, k) => {
    const cells = noches.map(key => { let m = 99; D.times.forEach((t, h) => { if (nocheDe(t) === key) m = Math.min(m, punto(h, P.lat, P.lon, P.z).T); }); const l = nivelOf(m); return `<td class="v" style="background:${l.bg};color:${l.fg}">${fmt(m, 1)}°</td>`; }).join('');
    return `<tr data-pueblo="${k}"><td>${k === S.pueblo ? '<b>' + P.n + '</b>' : P.n}</td>${cells}</tr>`;
  }).join('');
  const bars = noches.map(key => {
    const f = tminCampo(key); let hab = 0, a = 0, b = 0; for (let j = 0; j < N; j++) if (habitable(j)) { hab++; if (f[j] < -3) a++; else if (f[j] < 0) b++; }
    return `<div class="b"><span>${fdia(key)}</span><div class="track"><i style="width:${a / hab * 100}%;background:#2F5E86"></i><i style="width:${b / hab * 100}%;background:#8DB8D3"></i></div><span>${fmt((a + b) / hab * 100)} %</span></div>`;
  }).join('');
  return `${kpisRegion()}${horasLugar()}
  <div class="card"><div class="head-row"><h3>Las próximas noches, pueblo por pueblo</h3><span class="muted">Mínima esperada, corregida por altura</span></div>
    <table class="matrix"><thead><tr><th>Pueblo</th>${noches.map(k => `<th>${fdia(k)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
    <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:10px;font-size:12px;color:var(--muted)">${NIVEL.map(l => `<span style="display:flex;gap:5px;align-items:center"><i style="width:10px;height:10px;border-radius:3px;background:${l.bg};border:1px solid var(--line2)"></i>${l.n}</span>`).join('')}</div></div>
`;
}
function estadoRuta(p) {
  const w = p.WS * 3.6;
  return w > 40 || p.SC < -25 ? ['Peligroso', '#F6E0D6', '#9A3B1C'] : w > 25 || p.SC < -12 ? ['Exigente', '#FBF0D9', '#7A5A12'] : ['Buenas condiciones', '#E5EEDD', '#3F5A33'];
}
function debajoMontana() {
  const cards = RUTAS.map((r, k) => {
    const t = r.pts[r.pts.length - 1], p = punto(S.h, t.lat, t.lon, t.z, true), e = estadoRuta(p);
    return `<button class="tcard ${k === S.ruta ? 'on' : ''}" data-ruta="${k}"><div class="row"><strong>${r.n}</strong></div><small>${t.n} · ${fmt(t.z)} m</small>
      <div class="row" style="margin-top:4px"><span class="estado" style="background:${e[1]};color:${e[2]}">${e[0]}</span></div>
      <div class="mini"><span>${icon('i-termo')}${fmt(p.SC)}° sens.</span><span>${icon('i-viento')}${fmt(p.WS * 3.6)} km/h</span></div></button>`;
  }).join('');
  return `${kpisRegion()}${horasLugar()}<div class="card"><div class="head-row"><h3>Todas las rutas ahora</h3><span class="muted">Condición en el punto más alto de cada ruta</span></div><div class="tgrid">${cards}</div>
    <p class="note">Peligroso: viento sobre 40 km/h o sensación bajo −25 °C. Exigente: viento sobre 25 km/h o sensación bajo −12 °C.</p></div>`;
}
function debajoSatelite() {
  const cards = PUEBLOS.map((P, k) => { const p = punto(S.h, P.lat, P.lon, P.z); return `<button class="tcard ${k === S.pueblo ? 'on' : ''}" data-pueblo="${k}" data-vuela="${k}"><div class="row"><strong>${P.n}</strong><small>${fmt(P.z)} m</small></div>
    <div class="mini"><span>${icon('i-termo')}${fmt(p.T, 1)}°</span><span>${icon('i-gota')}${fmt(p.RH)} %</span><span>${icon('i-viento')}${fmt(p.WS * 3.6)}</span></div></button>`; }).join('');
  return `${kpisRegion()}<div class="card"><div class="head-row"><h3>Pueblos</h3><span class="muted">Toca uno para volar hasta él</span></div><div class="tgrid">${cards}</div></div>`;
}
function debajoCompara() {
  const fi = campo(S.capa, S.h, 'ia'), fg = campo(S.capa, S.h, 'gfs'), u = CAPAS[S.capa].u || '';
  const gIdx = j => { const lat = LAT0 + Math.floor(j / NC) * DLAT, lon = LON0 + (j % NC) * DLON; return clamp(Math.round((META.glats[0] - lat) / 0.25), 0, GR - 1) * GC + clamp(Math.round((lon - META.glons[0]) / 0.25), 0, GC - 1); };
  let s = 0, n = 0, big = 0; for (let j = 0; j < N; j++) { if (!habitable(j)) continue; const d = Math.abs(fi[j] - fg[gIdx(j)]); s += d; n++; if (d > 3) big++; }
  const P = PUEBLOS[S.pueblo], [r, c] = cellOf(P.lat, P.lon), caja = gIdx(r * NC + c); let lo = 1e9, hi = -1e9, zlo = 1e9, zhi = -1e9, nc = 0;
  for (let j = 0; j < N; j++) if (gIdx(j) === caja) { nc++; lo = Math.min(lo, fi[j]); hi = Math.max(hi, fi[j]); zlo = Math.min(zlo, META.dem[j]); zhi = Math.max(zhi, META.dem[j]); }
  const k = (acc, ic, tit, val, un, txt) => `<div class="kpi" style="--acc:${acc}"><small>${icon(ic)}${tit}</small><b>${val}<em>${un}</em></b><p>${txt}</p></div>`;
  return `<div class="kpi4">
    ${k('#C4552D', 'i-capas', 'Diferencia media', fmt(s / n, 1), u, 'entre Wayra y el GFS en el área habitada')}
    ${k('#D9A441', 'i-alerta', 'Corrección grande', fmt(big / n * 100), '%', `de las celdas cambia más de 3 ${u || 'unidades'}`)}
    ${k('#3F7EA6', 'i-monte', `Relieve en la caja de ${P.n}`, `${fmt(zlo)}–${fmt(zhi)}`, 'm', `el GFS usa un solo valor para ${nc} celdas de 3 km`)}
    ${k('#5E7D4F', 'i-termo', 'Lo que el GFS no ve', `${fmt(lo, 1)} a ${fmt(hi, 1)}`, u, `rango real dentro de esa misma caja según Wayra`)}
  </div>
  <div class="card"><h3>Por qué importa</h3>
    <div class="grid3" style="margin-top:8px">
      <div><h3 style="font-size:15px">${icon('i-llama')}Quemas</h3><p>Una caja de 25 km mezcla valles secos y laderas húmedas. El riesgo real puede ser mucho mayor en el fondo del valle.</p></div>
      <div><h3 style="font-size:15px">${icon('i-copo')}Heladas</h3><p>A 3 km se separan las pampas altas, donde hiela, de los pueblos del valle, que siguen templados.</p></div>
      <div><h3 style="font-size:15px">${icon('i-monte')}Montaña</h3><p>Los nevados sobre 6 000 m no existen para el GFS. Wayra ve su frío y su viento.</p></div>
    </div></div>`;
}
const LUGARES = [
  { n: 'Huascarán', s: '6 768 m, el techo del Perú', v: { longitude: -77.62, latitude: -9.15, zoom: 11.3, pitch: 66, bearing: 40 } },
  { n: 'Callejón de Huaylas', s: 'El valle del río Santa', v: { longitude: -77.66, latitude: -9.28, zoom: 9.6, pitch: 55, bearing: 15 } },
  { n: 'Laguna Parón', s: 'Al pie del Artesonraju', v: { longitude: -77.68, latitude: -9.0, zoom: 11.6, pitch: 62, bearing: 60 } },
  { n: 'Pastoruri', s: 'Glaciar del sur', v: { longitude: -77.2, latitude: -9.9, zoom: 11.4, pitch: 60, bearing: 0 } },
  { n: 'Chavín de Huántar', s: 'Valle del Mosna', v: { longitude: -77.18, latitude: -9.59, zoom: 11.4, pitch: 58, bearing: -30 } },
  { n: 'Vista general', s: 'Toda la región', v: { longitude: -77.6, latitude: -9.35, zoom: 8.7, pitch: 58, bearing: 25 } },
];
function volarDeck(v) { if (DK) DK.setProps({ initialViewState: { ...v, maxPitch: 80, transitionDuration: 1800, transitionInterpolator: new deck.FlyToInterpolator() } }); }


function resumenDias() {
  const top = RUTAS[S.ruta].pts[RUTAS[S.ruta].pts.length - 1], lug = S.sec === 'montana' ? { ...top, ruta: true } : PUEBLOS[S.pueblo];
  const dias = [...new Set(D.times.map(t => t.slice(0, 10)))];
  const filas = dias.map(d => {
    const v = D.times.map((t, h) => [t, h]).filter(([t]) => t.startsWith(d)).map(([, h]) => punto(h, lug.lat, lug.lon, lug.z, !!lug.ruta));
    if (v.length < 6) return '';
    const mn = Math.min(...v.map(p => p.T)), mx = Math.max(...v.map(p => p.T)), w = Math.max(...v.map(p => p.WS)) * 3.6, f = Math.max(...v.map(p => p.F)), c = catOf(f);
    const Lt = LUT.temp, col = t => { const q = lutIdx(Lt, t); return `rgb(${Lt.srgb[q]},${Lt.srgb[q + 1]},${Lt.srgb[q + 2]})`; };
    const x0 = (mn + 10) / 40 * 100, x1 = (mx + 10) / 40 * 100;
    return `<tr><td style="white-space:nowrap"><b>${fdia(d)}</b></td><td class="n">${fmt(mn)}°</td><td style="width:38%"><div style="position:relative;height:8px;background:var(--soft);border-radius:4px"><i style="position:absolute;left:${clamp(x0, 0, 100)}%;width:${clamp(x1 - x0, 2, 100)}%;top:0;bottom:0;border-radius:4px;background:linear-gradient(90deg,${col(mn)},${col(mx)})"></i></div></td><td class="n">${fmt(mx)}°</td><td class="n" style="white-space:nowrap">${fmt(w)} km/h</td><td><span class="lvl" style="background:${c.c};color:#fff">${c.n}</span></td></tr>`;
  }).join('');
  return `<div class="card" data-explica="dias"><div class="kicker">${icon('i-reloj')} Próximos días</div><h3>${lug.n}</h3>
    <table class="tbl"><thead><tr><th>Día</th><th class="n">Mín.</th><th></th><th class="n">Máx.</th><th class="n">Viento</th><th>Incendio</th></tr></thead><tbody>${filas}</tbody></table></div>`;
}
function emergencias() {
  return `<div class="card"><div class="kicker">${icon('i-alerta')} En una emergencia</div>
    <div class="stats" style="margin-top:6px"><div class="stat"><small>Bomberos</small><b>116</b></div><div class="stat"><small>Policía</small><b>105</b></div><div class="stat"><small>SAMU</small><b>106</b></div></div>
    <p class="note">Sigue también los avisos de SENAMHI y de tu municipalidad.</p></div>`;
}

/* ───────── Panel: Quemas ───────── */
function panelQuemas() {
  const P = PUEBLOS[S.pueblo], serie = D.times.map((t, h) => punto(h, P.lat, P.lon, P.z)), now = serie[S.h], hoy = parseT(D.times[S.h]).date;
  const dias = [...new Set(D.times.map(t => t.slice(0, 10)))];
  const ventanas = dia => { const ok = []; D.times.forEach((t, h) => { const p = parseT(t); if (p.date === dia && p.h >= 6 && p.h <= 18 && puedeQuemar(serie[h])) ok.push(p.h); });
    const out = []; for (const x of ok) { const l = out[out.length - 1]; if (l && x === l[1] + 1) l[1] = x; else out.push([x, x]); } return out.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0])); };
  const vHoy = ventanas(hoy);
  let titulo, sub, color, ic;
  if (vHoy.length) { const [a, b] = vHoy[0]; titulo = 'Sí, con cuidado'; sub = `Mejor ventana el ${fdia(hoy)}: de ${hh(a)} a ${hh(b + 1)}.`; color = '#5E7D4F'; ic = 'i-check'; }
  else {
    const dHoras = D.times.map((t, h) => [parseT(t), serie[h]]).filter(([p]) => p.date === hoy && p.h >= 6 && p.h <= 18).map(x => x[1]);
    const n = k => dHoras.filter(k).length, razones = [[n(p => p.WS >= 3), 'hay viento'], [n(p => p.RH < 35), 'el aire está seco'], [n(p => p.F >= 12), 'el índice de incendio está alto']].sort((a, b) => b[0] - a[0]);
    const otro = dias.filter(d => d > hoy).map(d => [d, ventanas(d)]).find(x => x[1].length);
    titulo = 'Hoy no'; color = '#C4552D'; ic = 'i-x';
    sub = `Durante el día ${razones[0][1]}.` + (otro ? ` Mejor el ${fdia(otro[0])}, de ${hh(otro[1][0][0])} a ${hh(otro[1][0][1] + 1)}.` : ' No hay una ventana segura en los próximos días.');
  }
  const cat = catOf(now.F);
  let strip = '<div class="d"></div>' + Array.from({ length: 13 }, (_, k) => `<div class="hh">${k % 3 === 0 ? 6 + k : ''}</div>`).join('');
  for (const d of dias) {
    strip += `<div class="d">${fdia(d).slice(0, 7)}</div>`;
    for (let k = 6; k <= 18; k++) {
      const h = D.times.findIndex(t => t.slice(0, 10) === d && parseT(t).h === k);
      if (h < 0) { strip += '<div></div>'; continue; }
      const p = serie[h], c = catOf(p.F);
      strip += `<div class="c ${h === S.h ? 'now' : ''}" data-h="${h}" title="${hh(k)} · índice ${fmt(p.F)} (${c.n}) · viento ${fmt(p.WS * 3.6)} km/h · humedad ${fmt(p.RH)} %" style="background:${c.c}">${puedeQuemar(p) ? icon('i-check') : ''}</div>`;
    }
  }
  return `
  <div class="card">
    <div class="kicker">${icon('i-llama')} ¿Puedo quemar?</div>
    <select class="select" id="selPueblo">${PUEBLOS.map((p, k) => `<option value="${k}" ${k === S.pueblo ? 'selected' : ''}>${p.n} · ${fmt(p.z)} m</option>`).join('')}</select>
    <div class="verdict"><div class="badge" style="background:${color}">${icon(ic)}</div><div><h2>${titulo}</h2><p>${sub}</p></div></div>
    <div class="stats">
      <div class="stat"><small>${icon('i-llama')} Peligro</small><b style="color:${cat.c}">${fmt(now.F)}</b><small>${cat.n}</small></div>
      <div class="stat"><small>${icon('i-viento')} Viento</small><b>${fmt(now.WS * 3.6)}<em>km/h</em></b></div>
      <div class="stat"><small>${icon('i-gota')} Humedad</small><b>${fmt(now.RH)}<em>%</em></b></div>
    </div>
    <p class="note">Valores para las ${hh(parseT(D.times[S.h]).h)} del ${fdia(hoy)}.</p>
  </div>
  <div class="card">
    <h3>Horas de día, próximos 3 días</h3>
    <p class="muted">Color = nivel de peligro. La marca indica que la quema es posible.</p>
    <div class="strip">${strip}</div>
    <div class="legend-inline" style="display:flex;gap:12px;margin-top:10px;font-size:12px;color:var(--muted);flex-wrap:wrap">${CAT.map(c => `<span style="display:flex;gap:5px;align-items:center"><i style="width:10px;height:10px;border-radius:3px;background:${c.c}"></i>${c.n}</span>`).join('')}</div>
    <p class="note">Se puede quemar cuando el peligro es bajo (índice menor a 12), el viento menor a 11 km/h y la humedad de al menos 35 %.</p>
  </div>
  <div class="card">
    <h3>Peligro de incendio, hora a hora</h3>
    ${grafico({ series: [{ v: serie.map(p => p.F), c: '#C4552D' }], lo: 0, hi: Math.max(40, ...serie.map(p => p.F)), bandas: [[0, 12, '#6F9A5E'], [12, 22, '#D9A441'], [22, 32, '#E07B39'], [32, 100, '#B23A22']], unidad: 'Índice' })}
  </div>
  <div class="card">
    <h3>Si vas a quemar</h3>
    <ul class="tip-list"><li>Avisa a tus vecinos y a la autoridad local.</li><li>Limpia una franja sin pasto alrededor (cortafuego).</li><li>Ten agua y herramientas a la mano y no dejes el fuego solo.</li><li>Apaga todo si el viento empieza a soplar.</li></ul>
  </div>`;
}

/* ───────── Panel: Heladas ───────── */
function panelHeladas() {
  const key = nocheClave(S.h), horas = D.times.map((t, h) => nocheDe(t) === key ? h : -1).filter(h => h >= 0);
  const filas = PUEBLOS.map((p, k) => { let m = 99, hm = 0; for (const h of horas) { const t = punto(h, p.lat, p.lon, p.z).T; if (t < m) { m = t; hm = h; } } return { p, k, m, hm }; }).sort((a, b) => a.m - b.m);
  const P = PUEBLOS[S.pueblo], serie = D.times.map((t, h) => punto(h, P.lat, P.lon, P.z).T), sel = filas.find(f => f.k === S.pueblo), lv = nivelOf(sel.m);
  const noches = [...new Set(D.times.map(nocheDe).filter(Boolean))];
  const marcas = noches.map(k => { let m = 99, i = 0; D.times.forEach((t, h) => { if (nocheDe(t) === k && serie[h] < m) { m = serie[h]; i = h; } }); return { i, v: m, c: nivelOf(m).bg }; });
  const consejos = {
    'Helada fuerte': ['Cubre los cultivos con mantas o plástico antes del anochecer.', 'Guarda a los animales tiernos bajo techo.', 'Protege tuberías y tanques de agua.', 'Abriga a niños y adultos mayores.'],
    'Helada': ['Riega ligeramente por la tarde: el suelo húmedo guarda más calor.', 'Cubre almácigos y plantas pequeñas.', 'Revisa el abrigo de los animales.'],
    'Noche fría': ['Abrígate bien si sales temprano.', 'Vigila los cultivos sensibles en zonas altas.'],
    'Sin helada': ['No se esperan heladas en este pueblo esta noche.'],
  }[lv.n];
  const lo = Math.min(-4, Math.floor(Math.min(...serie) - 1)), hi = Math.ceil(Math.max(...serie) + 1);
  return `
  <div class="card">
    <div class="kicker">${icon('i-copo')} Noche del ${fdia(key)}</div>
    <h3>¿Dónde helará?</h3>
    <p class="muted">Temperatura mínima entre las 18:00 y las 08:00, corregida a la altura de cada pueblo.</p>
    <table class="tbl"><thead><tr><th>Pueblo</th><th class="n">Altura</th><th class="n">Mínima</th><th>Nivel</th></tr></thead><tbody>
    ${filas.map(f => { const l = nivelOf(f.m); return `<tr data-pueblo="${f.k}" class="${f.k === S.pueblo ? 'sel' : ''}"><td>${f.p.n}</td><td class="n">${fmt(f.p.z)} m</td><td class="n"><b>${fmt(f.m, 1)} °C</b></td><td><span class="lvl" style="background:${l.bg};color:${l.fg}">${l.n}</span></td></tr>`; }).join('')}
    </tbody></table>
  </div>
  <div class="card">
    <div class="kicker">${icon('i-termo')} ${P.n}</div>
    <div class="verdict"><div class="badge" style="background:${lv.bg};color:${lv.fg}">${icon('i-copo')}</div><div><h2>${fmt(sel.m, 1)} °C</h2><p>${lv.n} · mínima hacia las ${hh(parseT(D.times[sel.hm]).h)}</p></div></div>
    ${grafico({ series: [{ v: serie, c: '#3F7EA6' }], lo, hi, cero: true, marcas, unidad: '°C' })}
    <p class="note">Las franjas grises son la noche. Los puntos marcan la mínima de cada noche.</p>
  </div>
  <div class="card"><h3>Qué hacer</h3><ul class="tip-list">${consejos.map(c => `<li>${c}</li>`).join('')}</ul></div>` + barrasHelada();
}

/* ───────── Panel: Montaña ───────── */
const dist = (a, b) => { const R = 6371, dLat = (b.lat - a.lat) * Math.PI / 180, dLon = (b.lon - a.lon) * Math.PI / 180, x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLon / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
function panelMontana() {
  const r = RUTAS[S.ruta], vals = r.pts.map(p => punto(S.h, p.lat, p.lon, p.z, true)), top = r.pts[r.pts.length - 1];
  const serieTop = D.times.map((t, h) => punto(h, top.lat, top.lon, top.z, true));
  // perfil
  const xs = [0]; for (let k = 1; k < r.pts.length; k++) xs.push(xs[k - 1] + dist(r.pts[k - 1], r.pts[k]));
  const W = 360, H = 170, L = 34, B = 22, T = 26, zmin = Math.min(...r.pts.map(p => p.z)) - 250, zmax = Math.max(...r.pts.map(p => p.z)) + 150, xmax = Math.max(xs[xs.length - 1], 0.5);
  const X = d => L + (W - L - 40) * d / xmax, Y = z => T + (H - T - B) * (1 - (z - zmin) / (zmax - zmin)), Lt = LUT.temp;
  const col = t => { const q = lutIdx(Lt, t); return `rgb(${Lt.srgb[q]},${Lt.srgb[q + 1]},${Lt.srgb[q + 2]})`; };
  let prof = `<svg class="chart" viewBox="0 0 ${W} ${H}"><defs><linearGradient id="gm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9B79A"/><stop offset="1" stop-color="#EFE7D8"/></linearGradient></defs>`;
  prof += `<path d="M${X(0)},${H - B} ${r.pts.map((p, k) => `L${X(xs[k])},${Y(p.z)}`).join(' ')} L${X(xmax)},${H - B} Z" fill="url(#gm)"/>`;
  prof += `<polyline fill="none" stroke="#C4552D" stroke-width="2.2" points="${r.pts.map((p, k) => `${X(xs[k])},${Y(p.z)}`).join(' ')}"/>`;
  r.pts.forEach((p, k) => { const sc = vals[k].SC; prof += `<circle cx="${X(xs[k])}" cy="${Y(p.z)}" r="7" fill="${col(sc)}" stroke="#2B2118" stroke-width="1.2"/><text x="${X(xs[k])}" y="${Y(p.z) - 12}" text-anchor="middle" style="fill:#2B2118;font-weight:600">${fmt(sc)}°</text>`; });
  for (let k = 0; k <= 3; k++) { const z = zmin + (zmax - zmin) * k / 3; prof += `<text x="${L - 4}" y="${Y(z) + 3}" text-anchor="end">${fmt(z / 1000, 1)}k</text>`; }
  prof += `<text x="${X(xmax)}" y="${H - 6}" text-anchor="end">${fmt(xmax, 1)} km en línea recta</text></svg>`;
  // mejor ventana
  const dias = [...new Set(D.times.map(t => t.slice(0, 10)))], mejores = dias.map(d => {
    let best = null; D.times.forEach((t, h) => { const p = parseT(t); if (p.date === d && enVentana(r, p.h)) { const v = serieTop[h], sc = v.SC - 2 * v.WS; if (!best || sc > best.sc) best = { h, sc, v }; } }); return best; }).filter(Boolean);
  const top1 = mejores.slice().sort((a, b) => b.sc - a.sc)[0];
  return `
  <div class="card">
    <div class="kicker">${icon('i-monte')} Rutas</div>
    <div class="routes">${RUTAS.map((x, k) => `<button data-ruta="${k}" class="${k === S.ruta ? 'on' : ''}"><span>${x.n}</span><small>hasta ${fmt(Math.max(...x.pts.map(p => p.z)))} m</small></button>`).join('')}</div>
  </div>
  <div class="card">
    <h3>${r.n}</h3>
    <p class="muted">Sensación térmica en cada punto a las ${hh(parseT(D.times[S.h]).h)} del ${fdia(parseT(D.times[S.h]).date)}.</p>
    ${prof}
    <table class="tbl"><thead><tr><th>Punto</th><th class="n">Altura</th><th class="n">Temp.</th><th class="n">Viento</th><th class="n">Sensación</th></tr></thead><tbody>
    ${r.pts.map((p, k) => `<tr><td>${p.n}</td><td class="n">${fmt(p.z)} m</td><td class="n">${fmt(vals[k].T, 1)}°</td><td class="n">${fmt(vals[k].WS * 3.6)} km/h</td><td class="n"><b>${fmt(vals[k].SC, 1)}°</b></td></tr>`).join('')}
    </tbody></table>
  </div>
  <div class="card">
    <div class="kicker">${icon('i-reloj')} Mejor ventana para ${top.n}</div>
    ${top1 ? `<div class="window">${icon('i-reloj')}<div><b>${fdia(parseT(D.times[top1.h]).date)}, ${hh(parseT(D.times[top1.h]).h)}</b><p>Sensación ${fmt(top1.v.SC, 1)} °C · viento ${fmt(top1.v.WS * 3.6)} km/h</p></div></div>` : ''}
    <table class="tbl"><thead><tr><th>Día</th><th class="n">Hora</th><th class="n">Sensación</th><th class="n">Viento</th></tr></thead><tbody>
    ${mejores.map(m => `<tr data-h="${m.h}"><td>${fdia(parseT(D.times[m.h]).date)}</td><td class="n">${hh(parseT(D.times[m.h]).h)}</td><td class="n">${fmt(m.v.SC, 1)}°</td><td class="n">${fmt(m.v.WS * 3.6)} km/h</td></tr>`).join('')}
    </tbody></table>
    ${grafico({ series: [{ v: serieTop.map(p => p.SC), c: '#3F7EA6' }, { v: serieTop.map(p => p.T), c: '#C4552D', w: 1.4, dash: true }], lo: Math.floor(Math.min(...serieTop.map(p => p.SC)) - 1), hi: Math.ceil(Math.max(...serieTop.map(p => p.T)) + 1), cero: true, unidad: '°C' })}
    <p class="note">Línea azul: sensación térmica. Línea punteada: temperatura del aire. Se buscan horas entre las ${hh(r.v[0])} y las ${hh(r.v[1])}, el horario habitual de esta ruta.</p>
  </div>`;
}

/* ───────── Panel: Satélite ───────── */
function panelSatelite() {
  const P = PUEBLOS[S.pueblo], p = punto(S.h, P.lat, P.lon, P.z);
  return `
  <div class="card">
    <div class="kicker">${icon('i-globo')} Satélite 3D</div>
    <h3>El pronóstico sobre el terreno real</h3>
    <p class="muted">Relieve de AWS Terrain Tiles con imagen satelital de Esri. Encima, la capa elegida del pronóstico de Wayra a 3 km.</p>
    <ul class="tip-list"><li>Arrastra para moverte.</li><li>Ctrl + arrastrar (o dos dedos) para inclinar y girar.</li><li>Rueda para acercar a la Cordillera Blanca.</li></ul>
    <p class="note">Esta vista necesita internet para descargar el satélite. El relieve 3D de las otras secciones funciona sin conexión.</p>
  </div>
  <div class="card">
    <div class="kicker">${icon('i-monte')} Lugares para explorar</div>
    <div class="lugares">${LUGARES.map((l, k) => `<button data-lugar="${k}"><b>${l.n}</b><small>${l.s}</small></button>`).join('')}</div>
  </div>
  <div class="card">
    <div class="kicker">${icon('i-pin')} Lectura en un pueblo</div>
    <select class="select" id="selPueblo">${PUEBLOS.map((q, k) => `<option value="${k}" ${k === S.pueblo ? 'selected' : ''}>${q.n}</option>`).join('')}</select>
    <div class="stats">
      <div class="stat"><small>${icon('i-termo')} Temp.</small><b>${fmt(p.T, 1)}<em>°C</em></b></div>
      <div class="stat"><small>${icon('i-gota')} Humedad</small><b>${fmt(p.RH)}<em>%</em></b></div>
      <div class="stat"><small>${icon('i-viento')} Viento</small><b>${fmt(p.WS * 3.6)}<em>km/h</em></b></div>
    </div>
  </div>`;
}

/* ───────── Panel: IA vs GFS ───────── */
function panelCompara() {
  const capa = S.capa, fi = campo(capa, S.h, 'ia'), fg = campo(capa, S.h, 'gfs'), u = CAPAS[capa].u;
  const g = (lat, lon) => fg[clamp(Math.round((META.glats[0] - lat) / 0.25), 0, GR - 1) * GC + clamp(Math.round((lon - META.glons[0]) / 0.25), 0, GC - 1)];
  const filas = PUEBLOS.map(p => { const [r, c] = cellOf(p.lat, p.lon); return { p, ia: fi[r * NC + c], gfs: g(p.lat, p.lon) }; });
  // corte oeste-este a la latitud de Huaraz
  const lat = PUEBLOS[S.pueblo].lat, r0 = (lat - LAT0) / DLAT, W = 360, H = 170, L = 32, B = 22, T = 12;
  const xs = Array.from({ length: 120 }, (_, k) => k / 119 * (NC - 1));
  const vi = xs.map(cf => bil(fi, r0, cf)), vg = xs.map(cf => g(lat, LON0 + cf * DLON)), zz = xs.map(cf => bil(META.dem, r0, cf));
  const lo = Math.floor(Math.min(...vi, ...vg)), hi = Math.ceil(Math.max(...vi, ...vg)) + 1, X = k => L + (W - L - 8) * k / 119, Y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo)), Z = z => H - B - (H - T - B) * 0.55 * z / 6000;
  let cut = `<svg class="chart" viewBox="0 0 ${W} ${H}"><path d="M${X(0)},${H - B} ${zz.map((z, k) => `L${X(k).toFixed(1)},${Z(z).toFixed(1)}`).join(' ')} L${X(119)},${H - B} Z" fill="#E9DFCC"/>`;
  for (let k = 0; k <= 4; k++) { const v = lo + (hi - lo) * k / 4; cut += `<text x="${L - 4}" y="${Y(v) + 3}" text-anchor="end">${fmt(v)}</text>`; }
  cut += `<polyline fill="none" stroke="#7A6A58" stroke-width="2" stroke-dasharray="5 3" points="${vg.map((v, k) => X(k).toFixed(1) + ',' + Y(v).toFixed(1)).join(' ')}"/>`;
  cut += `<polyline fill="none" stroke="#C4552D" stroke-width="2.2" points="${vi.map((v, k) => X(k).toFixed(1) + ',' + Y(v).toFixed(1)).join(' ')}"/>`;
  cut += `<text x="${L}" y="${H - 6}">Oeste · costa</text><text x="${W - 8}" y="${H - 6}" text-anchor="end">Este · Cordillera Blanca</text><text x="${L}" y="${T - 2}" style="font-weight:600">${u}</text></svg>`;
  return `
  <div class="card">
    <div class="kicker">${icon('i-capas')} Qué cambia</div>
    <h3>De cajas de 25 km a celdas de 3 km</h3>
    <p class="muted">El modelo global ve la zona como unas 4 × 8 cajas: el Callejón de Huaylas y los nevados caen en la misma. Wayra reconstruye 35 × 70 celdas guiada por el relieve, la hora del día y lo aprendido de simulaciones WRF.</p>
  </div>
  <div class="card">
    <h3>Corte oeste–este</h3>
    <p class="muted">${CAPAS[capa].t} a la latitud de ${PUEBLOS[S.pueblo].n}. En marrón, el relieve.</p>
    ${cut}
    <div style="display:flex;gap:14px;font-size:12px;color:var(--muted);margin-top:4px"><span style="display:flex;gap:6px;align-items:center"><i style="width:16px;height:2px;background:#C4552D"></i>Wayra IA</span><span style="display:flex;gap:6px;align-items:center"><i style="width:16px;border-top:2px dashed #7A6A58"></i>GFS global</span></div>
  </div>
  <div class="card">
    <h3>Pueblo por pueblo</h3>
    <table class="tbl"><thead><tr><th>Pueblo</th><th class="n">GFS</th><th class="n">Wayra</th><th class="n">Diferencia</th></tr></thead><tbody>
    ${filas.map((f, k) => `<tr data-pueblo="${k}" class="${k === S.pueblo ? 'sel' : ''}"><td>${f.p.n}</td><td class="n">${fmt(f.gfs, 1)}</td><td class="n"><b>${fmt(f.ia, 1)}</b></td><td class="n" style="color:${Math.abs(f.ia - f.gfs) > 3 ? '#C4552D' : 'inherit'}">${f.ia - f.gfs >= 0 ? '+' : ''}${fmt(f.ia - f.gfs, 1)}</td></tr>`).join('')}
    </tbody></table>
    <p class="note">Valores de la celda que contiene cada pueblo, en ${u || 'unidades del índice'}.</p>
  </div>`;
}

/* ───────── Cómo funciona ───────── */
function seccionComo() {
  return `
  <div class="card hero">
    <div>
      <div class="kicker">${icon('i-info')} Cómo funciona</div>
      <h2>Un pronóstico global, afinado por IA para cada quebrada de Áncash</h2>
      <p>Los modelos globales ven los Andes como bloques de 25 km. Wayra usa redes neuronales entrenadas con simulaciones de alta resolución (WRF, 3 km) para reconstruir lo que pasa en cada valle y cada ladera, hora por hora.</p>
    </div>
    <div class="kpis">
      <div><b>3 km</b><small>de resolución, 8 veces más fino que el GFS</small></div>
      <div><b>72 h</b><small>de pronóstico, actualizado cada día</small></div>
      <div><b>2 450</b><small>celdas sobre Áncash</small></div>
      <div><b>0,50966</b><small>puntaje final en el reto de Kaggle</small></div>
    </div>
  </div>
  <div class="pipe">
    <div class="card"><div class="num">1</div><h3>Modelo global</h3><p>Se descarga el pronóstico GFS de temperatura, humedad y viento, hora por hora, desde Open-Meteo.</p></div>
    <div class="card"><div class="num">2</div><h3>Contexto del terreno</h3><p>Se suma el relieve a 3 km, la pendiente, la orientación de las laderas, la hora del día y el clima típico de cada celda.</p></div>
    <div class="card"><div class="num">3</div><h3>Inteligencia artificial</h3><p>Dos redes U-Net con atención (24,6 y 11,3 millones de parámetros) reconstruyen el detalle. Una corrección por celda afina la hora de reinicio del modelo.</p></div>
    <div class="card"><div class="num">4</div><h3>Productos útiles</h3><p>Con los campos a 3 km se calculan el peligro de incendio, las heladas y las condiciones en las rutas de montaña.</p></div>
  </div>
  <div class="grid3">
    <div class="card"><h3>${icon('i-llama')}Índice de incendio</h3><p>Índice de Fosberg: combina temperatura, humedad y viento. Menos de 12 es bajo; más de 32, extremo. La quema se recomienda solo con índice bajo, viento menor a 11 km/h y humedad de al menos 35 %.</p></div>
    <div class="card"><h3>${icon('i-copo')}Heladas</h3><p>Se toma la temperatura mínima entre las 18:00 y las 08:00. Para cada pueblo se corrige por su altura real (−6,5 °C por cada 1 000 m). Las zonas sobre 4 800 m se muestran como nevados.</p></div>
    <div class="card"><h3>${icon('i-monte')}Montaña</h3><p>En cada punto de la ruta se ajusta la temperatura a su altura y se calcula la sensación térmica con el viento. La mejor ventana de cumbre busca la hora más templada y con menos viento.</p></div>
  </div>
  <div class="grid3">
    <div class="card"><h3>${icon('i-capas')}Datos</h3><ul><li>Entrada: GFS (NOAA) vía Open-Meteo.</li><li>Entrenamiento: simulaciones WRF de 3 km del Hackathon IA PUCP 2026.</li><li>Relieve: modelo digital de elevación del reto.</li></ul></div>
    <div class="card"><h3>${icon('i-globo')}Tecnología</h3><ul><li>Modelos: PyTorch.</li><li>Servidor: Python con FastAPI.</li><li>Pantalla: Three.js para el relieve y deck.gl para el satélite.</li></ul></div>
    <div class="card"><h3>${icon('i-alerta')}Buen uso</h3><p>Wayra orienta decisiones del día a día. Ante una emergencia, sigue las indicaciones de SENAMHI, INDECI y las autoridades locales.</p></div>
  </div>`;
}


/* ───────── Informes ───────── */
let INF = { clave: null };
function mostrarInforme() {
  const sec = $('#informeSec'), clave = `${S.pueblo}|${S.inicio}|${S.fuente}|${D.times[0]}`;
  if (!sec.querySelector('.inf-ctrl')) {
    sec.innerHTML = `<div class="card inf-ctrl">
      <div class="kicker">${icon('i-doc')} Informe meteorológico</div>
      <p class="muted" style="font-size:13px">Un documento formal y fácil de leer, con gráficos y recomendaciones para los próximos 3 días. Listo para imprimir o guardar en PDF.</p>
      <label>Lugar<select class="select" id="infPueblo">${PUEBLOS.map((p, k) => `<option value="${k}">${p.n} · ${fmt(p.z)} m</option>`).join('')}</select></label>
      <button class="btn pri" id="infGenerar">${icon('i-doc')}Generar informe</button>
      <button class="btn" id="infPdf">${icon('i-imprimir')}Descargar PDF o imprimir</button>
      <div><div class="kicker" style="margin-top:6px">Contenido</div><ol class="indice-doc"><li>Resumen ejecutivo</li><li>Temperatura</li><li>Humedad y viento</li><li>Peligro de incendio y quemas</li><li>Heladas</li><li>Mapas de la región</li><li>Detalle frente al modelo global</li><li>Recomendaciones</li><li>Método y alcance</li></ol></div>
    </div><div id="doc"></div>`;
    $('#infPueblo').addEventListener('change', e => { S.pueblo = +e.target.value; construirInforme(); });
    $('#infGenerar').addEventListener('click', () => construirInforme());
    $('#infPdf').addEventListener('click', () => window.print());
  }
  $('#infPueblo').value = S.pueblo;
  if (INF.clave !== clave) construirInforme();
}
function mapaInforme(capa, h, P, titulo) {
  const cv = pintarCanvas(document.createElement('canvas'), capa, h, 'ia'), g = cv.getContext('2d');
  const [r, c] = cellOf(P.lat, P.lon), x = (c + 0.5) / NC * cv.width, y = cv.height - (r + 0.5) / NR * cv.height;
  g.beginPath(); g.arc(x, y, 7, 0, 7); g.fillStyle = '#FFFDF8'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#2B2118'; g.stroke();
  g.font = '600 15px Inter, sans-serif'; const w = g.measureText(P.n).width;
  g.fillStyle = 'rgba(255,253,248,.92)'; g.fillRect(x + 11, y - 11, w + 10, 22); g.fillStyle = '#2B2118'; g.fillText(P.n, x + 16, y + 5);
  const L = CAPAS[capa], grad = L.stops.map(([v, col]) => `${col} ${((v - L.stops[0][0]) / (L.stops[L.stops.length - 1][0] - L.stops[0][0]) * 100).toFixed(0)}%`).join(',');
  return `<div class="mapa"><img src="${cv.toDataURL('image/png')}" alt="${titulo}"><div style="width:100%;max-width:250px;height:8px;border-radius:4px;margin-top:8px;background:linear-gradient(90deg,${grad})"></div>
    <div style="width:100%;max-width:250px;display:flex;justify-content:space-between;font-size:10.5px;color:var(--muted)"><span>${fmt(L.stops[0][0])}</span><span>${L.u || 'índice'}</span><span>${fmt(L.stops[L.stops.length - 1][0])}</span></div></div>`;
}
async function construirInforme() {
  const P = PUEBLOS[S.pueblo], n = D.n, serie = D.times.map((t, h) => punto(h, P.lat, P.lon, P.z));
  const [r0, c0] = cellOf(P.lat, P.lon), j0 = r0 * NC + c0, gi = clamp(Math.round((META.glats[0] - P.lat) / 0.25), 0, GR - 1) * GC + clamp(Math.round((P.lon - META.glons[0]) / 0.25), 0, GC - 1);
  INF.clave = `${S.pueblo}|${S.inicio}|${S.fuente}|${D.times[0]}`;
  const T = serie.map(p => p.T), RH = serie.map(p => p.RH), W = serie.map(p => p.WS * 3.6), F = serie.map(p => p.F);
  const argmax = a => a.reduce((b, v, i) => v > a[b] ? i : b, 0), argmin = a => a.reduce((b, v, i) => v < a[b] ? i : b, 0);
  const iTx = argmax(T), iTn = argmin(T), iF = argmax(F), iW = argmax(W), iH = argmin(RH);
  const pt = i => parseT(D.times[i]), cuando = i => `${fdia(pt(i).date)} a las ${hh(pt(i).h)}`;
  const dias = [...new Set(D.times.map(t => t.slice(0, 10)))].filter(d => D.times.filter(t => t.startsWith(d)).length >= 6);
  const diario = dias.map(d => {
    const hs = D.times.map((t, h) => t.startsWith(d) ? h : -1).filter(h => h >= 0), v = hs.map(h => serie[h]);
    const ok = hs.filter(h => { const p = pt(h); return p.h >= 6 && p.h <= 18 && puedeQuemar(serie[h]); }).map(h => pt(h).h);
    const w = []; for (const x of ok) { const l = w[w.length - 1]; if (l && x === l[1] + 1) l[1] = x; else w.push([x, x]); } w.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]));
    return { d, mn: Math.min(...v.map(p => p.T)), mx: Math.max(...v.map(p => p.T)), hr: Math.min(...v.map(p => p.RH)), w: Math.max(...v.map(p => p.WS)) * 3.6, f: Math.max(...v.map(p => p.F)), horas: ok.length, ven: w[0] ? `${hh(w[0][0])} a ${hh(w[0][1] + 1)}` : 'Sin ventana segura' };
  });
  const noches = [...new Set(D.times.map(nocheDe).filter(Boolean))].map(k => {
    const hs = D.times.map((t, h) => nocheDe(t) === k ? h : -1).filter(h => h >= 0), i = hs.reduce((b, h) => T[h] < T[b] ? h : b, hs[0]);
    return { k, m: T[i], h: i, completa: hs.length >= 12 };
  }).filter(x => x.completa);
  const fria = noches.slice().sort((a, b) => a.m - b.m)[0] || { k: '', m: Math.min(...T), h: iTn };
  const conHelada = noches.filter(x => x.m < 0).length, horasQuema = diario.reduce((s, d) => s + d.horas, 0);
  const difGfs = D.times.reduce((s, _, h) => s + Math.abs(D.T[h * N + j0] - D.gT[h * GN + gi]), 0) / n;
  const o = iF * N; let hab = 0, alto = 0; for (let k = 0; k < N; k++) if (habitable(k)) { hab++; if (D.F[o + k] >= 22) alto++; }
  const periodo = `${fdia(pt(0).date)} al ${fdia(pt(n - 1).date)}`, catF = catOf(F[iF]), nivF = nivelOf(fria.m);
  const hoy = new Date(), emitido = `${hoy.getDate()} ${MESES[hoy.getMonth()]} ${hoy.getFullYear()}, ${String(hoy.getHours()).padStart(2, '0')}:${String(hoy.getMinutes()).padStart(2, '0')}`;
  const fuenteTxt = S.fuente === 'vivo' ? 'Pronóstico en vivo (GFS + IA Wayra)' : 'Demostración, julio de 2024';
  const lo = (a, m = 2) => Math.floor(Math.min(...a) - m), hi = (a, m = 2) => Math.ceil(Math.max(...a) + m);
  const gT = D.times.map((_, h) => D.gT[h * GN + gi]), cT = D.times.map((_, h) => D.T[h * N + j0]);
  const hNoche = D.times.findIndex(t => nocheDe(t) === fria.k);

  const rec = [];
  if (horasQuema) rec.push(`Realizar quemas solo dentro de las ventanas indicadas en la Tabla 1 (en total ${horasQuema} horas en el periodo), con aviso a los vecinos, cortafuego y vigilancia permanente.`);
  else rec.push('Evitar las quemas durante todo el periodo: ninguna hora reúne a la vez índice bajo, poco viento y humedad suficiente.');
  if (F[iF] >= 22) rec.push(`Extremar la precaución con fuego al mediodía y en la tarde; el ${cuando(iF)} el índice llegará a nivel ${catF.n.toLowerCase()}.`);
  if (conHelada) rec.push(`Proteger cultivos, almácigos y animales en ${conHelada === 1 ? 'la noche' : 'las ' + conHelada + ' noches'} con helada; la más fría será la del ${fdia(fria.k)}, con ${fmt(fria.m, 1)} °C hacia las ${hh(pt(fria.h).h)}.`);
  else if (fria.m < 3) rec.push(`Abrigarse y vigilar los cultivos sensibles la noche del ${fdia(fria.k)}, que será fría (${fmt(fria.m, 1)} °C).`);
  if (W[iW] > 30) rec.push(`Asegurar techos livianos y evitar trabajos en altura cuando el viento sea fuerte, sobre todo el ${cuando(iW)} (${fmt(W[iW])} km/h).`);
  if (RH[iH] < 25) rec.push(`La humedad bajará hasta ${fmt(RH[iH])} %: el pasto seco se encenderá con facilidad.`);
  rec.push('Revisar este informe a diario y seguir siempre los avisos de SENAMHI, INDECI y la municipalidad.');

  $('#doc').innerHTML = `<article class="doc">
    <div class="band" style="margin:0 0 22px"></div>
    <div class="membrete"><div><h1>Informe meteorológico local</h1><p>${P.n}, Áncash · próximas 72 horas</p></div>
      <div class="marca"><svg viewBox="0 0 48 48"><path d="M4 38 L17 16 L24 27 L31 12 L44 38 Z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/></svg>Wayra</div></div>
    <div class="meta"><div><small>Lugar</small>${P.n}</div><div><small>Altitud</small>${fmt(P.z)} m s. n. m.</div><div><small>Periodo</small>${periodo}</div>
      <div><small>Emitido</small>${emitido}</div><div><small>Datos</small>${fuenteTxt}</div><div><small>Resolución</small>3 km, hora por hora</div></div>

    <section class="rsec"><h2><span>1</span>Resumen ejecutivo</h2>
      <div class="kp"><div><small>Temperatura</small><b>${fmt(T[iTn])} a ${fmt(T[iTx])}<em>°C</em></b></div><div><small>Índice de incendio máx.</small><b style="color:${catF.c}">${fmt(F[iF])}</b><small>${catF.n}</small></div>
        <div><small>Noches con helada</small><b>${conHelada}<em>de ${noches.length}</em></b></div><div><small>Viento máximo</small><b>${fmt(W[iW])}<em>km/h</em></b></div><div><small>Horas aptas para quemar</small><b>${horasQuema}</b></div></div>
      <div class="resumen" id="infResumen"><p class="doc-espera">Redactando el resumen…</p></div></section>

    <section class="rsec"><h2><span>2</span>Temperatura</h2>
      <p class="t">La temperatura en ${P.n} variará entre <b>${fmt(T[iTn], 1)} °C</b> (${cuando(iTn)}) y <b>${fmt(T[iTx], 1)} °C</b> (${cuando(iTx)}). Como es habitual en los Andes, la diferencia entre el día y la noche es amplia: las horas más frías llegan poco antes del amanecer y las más cálidas a inicios de la tarde.</p>
      <figure>${grafico({ series: [{ v: T, c: '#C4552D' }], lo: lo(T), hi: hi(T), cero: true, unidad: '°C', W: 640, H: 190, hora: false })}<figcaption><b>Figura 1.</b> Temperatura del aire hora por hora, corregida a la altitud del pueblo. Las franjas grises indican la noche y la línea punteada azul marca 0 °C.</figcaption></figure></section>

    <section class="rsec"><h2><span>3</span>Humedad y viento</h2>
      <p class="t">La humedad relativa (cuánto vapor de agua tiene el aire) bajará hasta <b>${fmt(RH[iH])} %</b> el ${cuando(iH)}. Con menos de 35 %, la vegetación seca arde con facilidad. El viento más fuerte se espera el ${cuando(iW)}, con <b>${fmt(W[iW])} km/h</b>; sobre 11 km/h el fuego puede escaparse de control.</p>
      <div class="dos"><figure>${grafico({ series: [{ v: RH, c: '#3F7EA6' }], lo: 0, hi: 100, bandas: [[0, 35, '#C4552D']], unidad: '%', W: 320, H: 170, hora: false })}<figcaption><b>Figura 2.</b> Humedad relativa. En rojo, la zona de aire seco (menos de 35 %).</figcaption></figure>
        <figure>${grafico({ series: [{ v: W, c: '#5E7D4F' }], lo: 0, hi: hi(W, 4), bandas: [[11, 200, '#C4552D']], unidad: 'km/h', W: 320, H: 170, hora: false })}<figcaption><b>Figura 3.</b> Velocidad del viento. En rojo, viento que desaconseja quemar (más de 11 km/h).</figcaption></figure></div></section>

    <section class="rsec"><h2><span>4</span>Peligro de incendio y quemas</h2>
      <p class="t">El índice de incendio de Fosberg combina temperatura, humedad y viento en un solo número: mientras más alto, más rápido se propaga el fuego. En ${P.n} alcanzará <b>${fmt(F[iF])}</b> (nivel ${catF.n.toLowerCase()}) el ${cuando(iF)}. En ese momento, el ${fmt(alto / hab * 100)} % del territorio habitado de la región estará en peligro alto o extremo. Una quema solo es aceptable cuando el índice es menor a 12, el viento menor a 11 km/h y la humedad de al menos 35 %.</p>
      <figure>${grafico({ series: [{ v: F, c: '#C4552D' }], lo: 0, hi: Math.max(40, hi(F)), bandas: [[0, 12, '#6F9A5E'], [12, 22, '#D9A441'], [22, 32, '#E07B39'], [32, 100, '#B23A22']], unidad: 'Índice', W: 640, H: 190, hora: false })}<figcaption><b>Figura 4.</b> Índice de incendio hora por hora. Franjas de fondo: verde bajo, amarillo moderado, naranja alto y rojo extremo.</figcaption></figure>
      <table><thead><tr><th>Día</th><th class="n">Mín.</th><th class="n">Máx.</th><th class="n">Humedad mín.</th><th class="n">Viento máx.</th><th class="n">Índice máx.</th><th>Ventana para quemar</th></tr></thead><tbody>
      ${diario.map(d => `<tr><td>${fdia(d.d)}</td><td class="n">${fmt(d.mn, 1)} °C</td><td class="n">${fmt(d.mx, 1)} °C</td><td class="n">${fmt(d.hr)} %</td><td class="n">${fmt(d.w)} km/h</td><td class="n" style="color:${catOf(d.f).c};font-weight:600">${fmt(d.f)} · ${catOf(d.f).n}</td><td>${d.ven}</td></tr>`).join('')}</tbody></table>
      <p class="t" style="font-size:12px;color:var(--muted)"><b>Tabla 1.</b> Resumen diario y mejor ventana para quemar (horas de día, de 06:00 a 18:00).</p></section>

    <section class="rsec"><h2><span>5</span>Heladas</h2>
      <p class="t">Se considera helada cuando la temperatura baja de 0 °C. ${conHelada ? `En ${P.n} se esperan <b>${conHelada}</b> ${conHelada === 1 ? 'noche' : 'noches'} con helada.` : `En ${P.n} no se esperan heladas en el periodo.`} La noche más fría será la del <b>${fdia(fria.k)}</b>, con una mínima de <b>${fmt(fria.m, 1)} °C</b> hacia las ${hh(pt(fria.h).h)} (${nivF.n.toLowerCase()}). Las zonas más altas se enfrían más: el aire pierde unos 6,5 °C por cada 1 000 m de altura.</p>
      <table><thead><tr><th>Noche</th><th class="n">Mínima</th><th class="n">Hora</th><th>Nivel</th></tr></thead><tbody>
      ${noches.map(x => { const l = nivelOf(x.m); return `<tr><td>${fdia(x.k)}</td><td class="n"><b>${fmt(x.m, 1)} °C</b></td><td class="n">${hh(pt(x.h).h)}</td><td><span class="lvl" style="background:${l.bg};color:${l.fg}">${l.n}</span></td></tr>`; }).join('')}</tbody></table>
      <p class="t" style="font-size:12px;color:var(--muted)"><b>Tabla 2.</b> Temperatura mínima de cada noche (de 18:00 a 08:00), corregida a la altitud del pueblo.</p></section>

    <section class="rsec"><h2><span>6</span>Mapas de la región</h2>
      <p class="t">Los mapas muestran a ${P.n} en el contexto de la región, con el detalle de 3 km. Las zonas en blanco son nevados por encima de 4 800 m.</p>
      <div class="dos"><figure>${mapaInforme('fuego', iF, P, 'Índice de incendio')}<figcaption><b>Figura 5.</b> Índice de incendio el ${cuando(iF)}, momento de mayor peligro en ${P.n}.</figcaption></figure>
        <figure>${hNoche >= 0 ? mapaInforme('helada', hNoche, P, 'Mínima de la noche') : ''}<figcaption><b>Figura 6.</b> Temperatura mínima de la noche del ${fdia(fria.k)}, la más fría del periodo.</figcaption></figure></div></section>

    <section class="rsec"><h2><span>7</span>Detalle frente al modelo global</h2>
      <p class="t">El modelo global GFS describe la zona en cajas de 25 km, donde un valle y un nevado pueden compartir el mismo valor. Wayra afina ese pronóstico a celdas de 3 km con inteligencia artificial. En la celda de ${P.n}, la diferencia media de temperatura entre ambos es de <b>${fmt(difGfs, 1)} °C</b>, un cambio relevante para decidir sobre quemas y heladas.</p>
      <figure>${grafico({ series: [{ v: cT, c: '#C4552D' }, { v: gT, c: '#7A6A58', w: 1.6, dash: true }], lo: lo([...cT, ...gT]), hi: hi([...cT, ...gT]), unidad: '°C', W: 640, H: 180, hora: false })}<figcaption><b>Figura 7.</b> Temperatura de la celda de ${P.n}: Wayra a 3 km (línea continua) y GFS a 25 km (línea punteada).</figcaption></figure></section>

    <section class="rsec"><h2><span>8</span>Recomendaciones</h2><ul class="rec">${rec.map(x => `<li>${x}</li>`).join('')}</ul></section>

    <section class="rsec"><h2><span>9</span>Método y alcance</h2>
      <p class="t">Wayra toma el pronóstico global GFS y lo reduce a 3 km con dos redes neuronales U-Net entrenadas con simulaciones del modelo regional WRF (Hackathon IA PUCP 2026). Los valores del pueblo se corrigen por su altitud real. El índice de incendio sigue el método de Fosberg. Este documento es una orientación basada en un pronóstico y puede contener errores, en especial más allá de las primeras 24 horas. Ante cualquier emergencia, siga los avisos oficiales de SENAMHI, INDECI y las autoridades locales.</p></section>

    <div class="pie"><span>Wayra · Pronóstico de alta resolución para Áncash</span><span>Emergencias: Bomberos 116 · Policía 105 · SAMU 106</span></div>
  </article>`;

  const datos = { lugar: P.n, altura: P.z, periodo, fuente: fuenteTxt, tmin: T[iTn], tmax: T[iTx], hora_tmax: hh(pt(iTx).h), dia_tmax: fdia(pt(iTx).date), hr_min: RH[iH], viento_max: W[iW],
    indice_max: F[iF], categoria_max: catF.n, dia_indice_max: fdia(pt(iF).date), horas_quema: horasQuema, noches_helada: conHelada, minima_noche: fria.m, noche_mas_fria: fdia(fria.k), nivel_noche: nivF.n,
    dif_media_gfs: difGfs, pct_alto_region: alto / hab * 100 };
  const clave = INF.clave;
  try {
    const r = await (await fetch('/api/informe', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ datos }) })).json();
    if (INF.clave !== clave || !$('#infResumen')) return;
    const esc = s => s.replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[m]);
    const quien = r.fuente === 'local' ? 'Redactado automáticamente con plantillas de Wayra (sin IA conectada)' : `Redactado por ${r.proveedor} (${r.modelo}) a partir de las cifras del informe`;
    const resp = r.fallidos && r.fallidos.length ? ` · respaldo: ${r.fallidos.join(' y ')} no respondió` : '';
    $('#infResumen').innerHTML = r.texto.split(/\n\s*\n/).map(p => `<p>${esc(p.trim())}</p>`).join('') + `<div class="firma"><i style="background:${COLOR_PROV[r.fuente] || '#7A6A58'}"></i>${quien}${resp}</div>`;
  } catch { if ($('#infResumen')) $('#infResumen').innerHTML = '<p>No se pudo redactar el resumen. Las secciones siguientes contienen todas las cifras.</p>'; }
}

/* ───────── Leyenda y tiempo ───────── */
function leyenda() {
  const c = CAPAS[S.capa], L = LUT[S.capa], st = c.stops, lo = st[0][0], hi = st[st.length - 1][0];
  const grad = st.map(([v, col]) => `${col} ${((v - lo) / (hi - lo) * 100).toFixed(1)}%`).join(',');
  let tk = st.filter((_, i) => i % Math.ceil(st.length / 5) === 0 || i === st.length - 1).map(([v]) => `<span>${fmt(v)}</span>`).join('');
  let html = `<b>${c.t}</b>${c.u ? ` <span>(${c.u})</span>` : ''}<div class="bar" style="background:linear-gradient(90deg,${grad})"></div><div class="tk">${tk}</div>`;
  if (c.cats) html += `<div class="cats">${CAT.map(k => `<span><i style="background:${k.c}"></i>${k.n}</span>`).join('')}</div>`;
  if (c.nieve) html += `<div class="cats"><span><i style="background:#F4F5F3;border:1px solid #D9CDB8"></i>Nevados sobre 4 800 m</span></div>`;
  $('#legend').innerHTML = html; void L;
}
function tiempo() {
  const p = parseT(D.times[S.h]);
  $('#whenDay').textContent = fdia(p.date); $('#whenHour').textContent = `${hh(p.h)} · hora de Lima`;
  $('#hora').max = D.n - 1; $('#hora').value = S.h;
  $('#ticks').innerHTML = D.times.map((t, i) => parseT(t).h === 0 ? `<span style="left:${i / (D.n - 1) * 100}%">${fdia(t.slice(0, 10))}</span>` : '').join('');
}

/* ───────── Escuchar (lectura en voz alta) ───────── */
const VOZ = 'speechSynthesis' in window;
let hablandoBtn = null;
const paraVoz = t => t.replace(/−/g, 'menos ').replace(/(\d),(\d)/g, '$1 coma $2').replace(/°C/g, ' grados').replace(/km\/h/g, ' kilómetros por hora')
  .replace(/ %/g, ' por ciento').replace(/(\d)\s?m\b/g, '$1 metros').replace(/·/g, ',');
function hablar(texto, btn) {
  if (!VOZ) return;
  const misma = hablandoBtn === btn;
  speechSynthesis.cancel();
  if (hablandoBtn) { hablandoBtn.classList.remove('hablando'); hablandoBtn.lastChild.textContent = 'Escuchar'; hablandoBtn = null; }
  if (misma) return;
  const u = new SpeechSynthesisUtterance(paraVoz(texto)), voces = speechSynthesis.getVoices();
  u.lang = 'es-PE'; u.rate = 0.95;
  u.voice = voces.find(v => /es[-_](PE|419|MX|US|CO|AR|CL)/i.test(v.lang)) || voces.find(v => /^es/i.test(v.lang)) || null;
  u.onend = u.onerror = () => { if (hablandoBtn === btn) { btn.classList.remove('hablando'); btn.lastChild.textContent = 'Escuchar'; hablandoBtn = null; } };
  btn.classList.add('hablando'); btn.lastChild.textContent = 'Detener'; hablandoBtn = btn;
  speechSynthesis.speak(u);
}
const btnVoz = (txt, cls = '') => VOZ ? `<button type="button" class="${cls}" data-oir="${encodeURIComponent(txt)}">${icon('i-voz')}<span>Escuchar</span></button>` : '';

/* ───────── Horas y días en palabras ───────── */
function horaDicha(h) {
  h = ((h % 24) + 24) % 24;
  if (h === 0) return '12 de la noche';
  if (h < 12) return `${h} de la mañana`;
  if (h === 12) return '12 del mediodía';
  if (h < 19) return `${h - 12} de la tarde`;
  return `${h - 12} de la noche`;
}
function fechasPronostico() { return [...new Set(D.times.map(t => t.slice(0, 10)))].filter(d => D.times.filter(t => t.startsWith(d)).length >= 12).slice(0, 3); }
function nombreDia(i, d) { return S.fuente === 'vivo' ? ['Hoy', 'Mañana', 'Pasado mañana'][i] : fdia(d); }
function horaDelDia(d, h) {
  let best = -1, bd = 99; D.times.forEach((t, k) => { if (t.startsWith(d)) { const x = Math.abs(parseT(t).h - h); if (x < bd) { bd = x; best = k; } } });
  return best;
}

/* ───────── Inicio: respuestas directas ───────── */
function respQuemar(P, dias, di) {
  const d = dias[di], v = veredictoDia(P, d);
  if (!v) return null;
  const hs = D.times.map((t, h) => [t, h]).filter(([t]) => t.startsWith(d) && parseT(t).h >= 6 && parseT(t).h <= 18).map(([, h]) => h);
  const serie = hs.map(h => ({ h, hr: parseT(D.times[h]).h, ...punto(h, P.lat, P.lon, P.z) }));
  const max = serie.reduce((m, x) => x.F > m.F ? x : m, serie[0]), cMax = catOf(max.F);
  let titulo, det, sem, ic;
  if (v.ok) { titulo = 'Sí, con cuidado'; det = `Mejor horario: de ${horaDicha(v.a)} a ${horaDicha(v.b)}.`; sem = '#5E7D4F'; ic = 'i-check'; }
  else {
    const otro = dias.slice(di + 1).map(x => [x, veredictoDia(P, x)]).find(([, x]) => x && x.ok);
    titulo = 'Mejor no quemar'; sem = '#C4552D'; ic = 'i-x';
    det = `Durante el día hay ${v.txt}.` + (otro ? ` Podrías ${S.fuente === 'vivo' ? nombreDia(dias.indexOf(otro[0]), otro[0]).toLowerCase() : 'el ' + fdia(otro[0])}, de ${horaDicha(otro[1].a)} a ${horaDicha(otro[1].b)}.` : ' No hay un horario seguro en los próximos días.');
  }
  const sub = `Peligro de incendio más alto: ${cMax.n.toLowerCase()}, a las ${horaDicha(max.hr)}.`;
  const barra = serie.map(x => `<i title="${hh(x.hr)} · peligro ${catOf(x.F).n.toLowerCase()}" style="background:${catOf(x.F).c}">${puedeQuemar(x) ? icon('i-check') : ''}</i>`).join('');
  return { sem, ic, titulo, det, sub, barra, voz: `¿Puedo quemar en ${P.n}? ${titulo}. ${det} ${sub}`, h: max.h };
}
function respHelada(P, dias, di) {
  const d = dias[di], hs = D.times.map((t, h) => nocheDe(t) === d ? h : -1).filter(h => h >= 0);
  if (hs.length < 6) return { sem: '#B8AC98', ic: 'i-copo', titulo: 'Sin datos', det: 'El pronóstico no llega hasta esa noche.', sub: '', voz: 'No hay datos para esa noche.', h: hs[0] ?? 0 };
  let m = 99, hm = hs[0]; for (const h of hs) { const t = punto(h, P.lat, P.lon, P.z).T; if (t < m) { m = t; hm = h; } }
  const lv = nivelOf(m);
  const titulo = m < -3 ? 'Sí, helada fuerte' : m < 0 ? 'Sí, va a helar' : m < 3 ? 'No, pero hará frío' : 'No va a helar';
  const sem = m < -3 ? '#2F5E86' : m < 0 ? '#3F7EA6' : m < 3 ? '#7FA8C4' : '#5E7D4F';
  const det = `Mínima de ${fmt(m, 1)} °C hacia las ${horaDicha(parseT(D.times[hm]).h)}.`;
  const consejo = { 'Helada fuerte': 'Cubre los cultivos antes de que oscurezca y guarda a los animales tiernos.', 'Helada': 'Cubre almácigos y plantas pequeñas; riega ligeramente por la tarde.', 'Noche fría': 'Abrígate si sales temprano; en las partes altas sí puede helar.', 'Sin helada': 'Noche tranquila para los cultivos del pueblo.' }[lv.n];
  let frio = null; for (const Q of PUEBLOS) { let mm = 99; for (const h of hs) mm = Math.min(mm, punto(h, Q.lat, Q.lon, Q.z).T); if (!frio || mm < frio.m) frio = { n: Q.n, m: mm }; }
  const sub = consejo + (frio.n !== P.n ? ` El pueblo más frío será ${frio.n} (${fmt(frio.m, 1)} °C).` : '');
  return { sem, ic: 'i-copo', titulo, det, sub, voz: `¿Va a helar en ${P.n}? ${titulo}. ${det} ${sub}`, h: hm };
}
function respMontana(dias, di) {
  const r = RUTAS[S.ruta], top = r.pts[r.pts.length - 1], d = dias[di];
  const hs = D.times.map((t, h) => [t, h]).filter(([t]) => t.startsWith(d) && enVentana(r, parseT(t).h)).map(([, h]) => h);
  if (!hs.length) return { sem: '#B8AC98', ic: 'i-monte', titulo: 'Sin datos', det: 'El pronóstico no cubre esas horas.', sub: '', voz: 'No hay datos.', h: 0 };
  const best = hs.map(h => ({ h, ...punto(h, top.lat, top.lon, top.z, true) })).reduce((b, x) => (x.SC - 2 * x.WS) > (b.SC - 2 * b.WS) ? x : b);
  const e = estadoRuta(best), hora = horaDicha(parseT(D.times[best.h]).h);
  const titulo = e[0] === 'Buenas condiciones' ? `Sí, mejor a las ${hora}` : e[0] === 'Exigente' ? 'Con cuidado: frío y viento' : 'Mejor no subir';
  const sem = e[0] === 'Buenas condiciones' ? '#5E7D4F' : e[0] === 'Exigente' ? '#D9A441' : '#C4552D';
  const det = `En ${top.n} (${fmt(top.z)} m) se sentirán ${fmt(best.SC)} °C, con viento de ${fmt(best.WS * 3.6)} km/h.`;
  const sub = e[0] === 'Buenas condiciones' ? (r.v[0] < 5 ? 'Sal de madrugada y consulta siempre a tu guía.' : 'Lleva abrigo y agua; el clima cambia rápido en altura.') : e[0] === 'Exigente' ? `La mejor hora es a las ${hora}, pero ve bien abrigado y con guía.` : 'Viento o frío extremos incluso en la mejor hora. Consulta a la Casa de Guías.';
  return { sem, ic: e[0] === 'Peligroso' ? 'i-x' : 'i-monte', titulo, det, sub, voz: `¿Puedo subir a ${r.n}? ${titulo}. ${det} ${sub}`, h: best.h };
}
function tarjeta(q, iq, r, extra, ir) {
  return `<div class="card resp" style="--sem:${r.sem}" data-explica="${ir === 'quemas' ? 'veredicto' : ir === 'heladas' ? 'tabla-heladas' : 'rutas'}">
    <div class="q">${icon(iq)}${q}</div>${extra || ''}
    <div class="ans"><div class="luz">${icon(r.ic)}</div><h3>${r.titulo}</h3></div>
    <p class="det">${r.det}</p>${r.barra ? `<div class="barra">${r.barra}</div><div class="eje"><span>6 am</span><span>12 m</span><span>6 pm</span></div>` : ''}
    <p class="sub">${r.sub}</p>
    <div class="acc">${btnVoz(r.voz)}<button type="button" class="ir" data-ir="${ir}" data-irh="${r.h}">Ver detalle${icon('i-flecha')}</button></div>
  </div>`;
}
function seccionInicio() {
  const P = PUEBLOS[S.pueblo], dias = fechasPronostico(); S.dia = clamp(S.dia, 0, dias.length - 1);
  const d = dias[S.dia], hN = S.fuente === 'vivo' && S.dia === 0 ? S.h : horaDelDia(d, 14), ahora = punto(hN, P.lat, P.lon, P.z);
  const delDia = D.times.map((t, h) => t.startsWith(d) ? punto(h, P.lat, P.lon, P.z) : null).filter(Boolean);
  const tmin = Math.min(...delDia.map(p => p.T)), tmax = Math.max(...delDia.map(p => p.T));
  const q = respQuemar(P, dias, S.dia), hl = respHelada(P, dias, S.dia), mt = respMontana(dias, S.dia);
  const selRuta = `<select class="select" id="iniRuta">${RUTAS.map((x, k) => `<option value="${k}" ${k === S.ruta ? 'selected' : ''}>${x.n}</option>`).join('')}</select>`;
  return `
  <div class="ini-hero">
    <div class="card ini-lugar">
      <div class="kicker">${icon('i-pin')} Tu lugar</div>
      <h2>¿Qué tiempo hará en <em>${P.n}</em>?</h2>
      <div class="ini-fila">
        <select class="select" id="iniPueblo">${PUEBLOS.map((p, k) => `<option value="${k}" ${k === S.pueblo ? 'selected' : ''}>${p.n} · ${fmt(p.z)} m</option>`).join('')}</select>
        <button type="button" class="btn-geo" id="geo">${icon('i-ubic')}Usar mi ubicación</button>
      </div>
      <p class="geo-msg" id="geoMsg"></p>
      <div class="dias-ini">${dias.map((x, i) => `<button type="button" data-dia="${i}" class="${i === S.dia ? 'on' : ''}">${nombreDia(i, x)}${S.fuente === 'vivo' ? `<small>${fdia(x)}</small>` : ''}</button>`).join('')}</div>
    </div>
    <div class="card ahora" data-explica="dias">
      <div class="kicker">${icon('i-termo')} ${S.fuente === 'vivo' && S.dia === 0 ? 'Ahora' : nombreDia(S.dia, d) + ', a las ' + horaDicha(parseT(D.times[hN]).h)}</div>
      <div class="t">${fmt(ahora.T)}<small> °C</small></div>
      <div class="mm"><span>Mínima <b>${fmt(tmin)} °C</b></span><span>Máxima <b>${fmt(tmax)} °C</b></span></div>
      <div class="mm"><span>${icon('i-viento').replace('<svg', '<svg style="width:15px;height:15px;display:inline;vertical-align:-3px"')} Viento <b>${fmt(ahora.WS * 3.6)} km/h</b></span><span>Humedad <b>${fmt(ahora.RH)} %</b></span></div>
    </div>
  </div>
  <div class="ini-cards">
    ${q ? tarjeta('¿Puedo quemar?', 'i-llama', q, '', 'quemas') : ''}
    ${tarjeta(S.dia === 0 && S.fuente === 'vivo' ? '¿Va a helar esta noche?' : '¿Va a helar esa noche?', 'i-copo', hl, '', 'heladas')}
    ${tarjeta('¿Puedo subir a la montaña?', 'i-monte', mt, selRuta, 'montana')}
  </div>
  <div class="ini-mas">
    <button type="button" data-ir="quemas">${icon('i-globo')}<span><b>Ver el mapa 3D</b><small>Áncash en relieve, hora por hora</small></span></button>
    <button type="button" data-ir="informe">${icon('i-doc')}<span><b>Informe de ${P.n}</b><small>Para imprimir o compartir en PDF</small></span></button>
    <button type="button" id="iniChat">${icon('i-chat')}<span><b>Pregúntale a Wayra</b><small>Te explica todo en palabras sencillas</small></span></button>
  </div>
  <p class="ini-nota">${S.fuente === 'vivo' ? 'Pronóstico de hoy, actualizado con el modelo global GFS y afinado con IA a 3 km.' : 'Estás viendo la demostración de julio de 2024. Elige "En vivo" arriba para el pronóstico de hoy.'} Wayra es una orientación: ante emergencias, sigue a SENAMHI e INDECI.</p>`;
}
function eventosInicio() {
  const sec = $('#inicioSec');
  sec.addEventListener('click', e => {
    const oir = e.target.closest('[data-oir]'); if (oir) { hablar(decodeURIComponent(oir.dataset.oir), oir); return; }
    const di = e.target.closest('[data-dia]'); if (di) { S.dia = +di.dataset.dia; speechSynthesis?.cancel?.(); render(); return; }
    const ir = e.target.closest('[data-ir]');
    if (ir) { S.sec = ir.dataset.ir; if (SECCION[S.sec]) S.capa = SECCION[S.sec].capa; if (ir.dataset.irh != null) S.h = +ir.dataset.irh; else { const ds = fechasPronostico(); S.h = Math.max(0, horaDelDia(ds[S.dia], 14)); } render(); scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (e.target.closest('#iniChat')) { abrirChat(); return; }
    if (e.target.closest('#geo')) {
      const m = $('#geoMsg');
      if (!navigator.geolocation) { m.textContent = 'Tu navegador no permite ubicar.'; return; }
      m.textContent = 'Buscando tu ubicación…';
      navigator.geolocation.getCurrentPosition(pos => {
        const { latitude: la, longitude: lo } = pos.coords;
        let k = 0, bd = 1e9; PUEBLOS.forEach((p, i) => { const dd = Math.hypot(p.lat - la, (p.lon - lo) * Math.cos(la * Math.PI / 180)); if (dd < bd) { bd = dd; k = i; } });
        const km = bd * 111;
        if (km > 60) { $('#geoMsg').textContent = `Estás a unos ${fmt(km)} km del pueblo más cercano de Wayra. Elige uno de la lista.`; return; }
        S.pueblo = k; guardarPref(); render(); $('#geoMsg').textContent = `Te ubicamos cerca de ${PUEBLOS[k].n} (a ${fmt(km)} km).`;
      }, () => { $('#geoMsg').textContent = 'No se pudo obtener tu ubicación. Elige tu pueblo de la lista.'; }, { timeout: 10000, maximumAge: 600000 });
    }
  });
  sec.addEventListener('change', e => {
    if (e.target.id === 'iniPueblo') { S.pueblo = +e.target.value; guardarPref(); render(); }
    if (e.target.id === 'iniRuta') { S.ruta = +e.target.value; guardarPref(); render(); }
  });
}
function barraDias() {
  const dias = fechasPronostico(), dActual = D.times[S.h].slice(0, 10);
  $('#diasBar').innerHTML = dias.map((x, i) => `<button type="button" data-d="${x}" class="${x === dActual ? 'on' : ''}">${nombreDia(i, x)}</button>`).join('');
}

/* ───────── Render general ───────── */
let ultimaSec = null, ultimaRuta = null;
function render() {
  const sec = S.sec, como = sec === 'como', inf = sec === 'informe', ini = sec === 'inicio';
  $('#layout').hidden = como || inf || ini; $('#como').hidden = !como; $('#informeSec').hidden = !inf; $('#inicioSec').hidden = !ini;
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.s === sec));
  if (!$('#chat').hidden) sugerencias();
  if (como) { $('#como').innerHTML = seccionComo(); return; }
  if (inf) { mostrarInforme(); return; }
  if (ini) { if (VOZ) speechSynthesis.cancel(); $('#inicioSec').innerHTML = seccionInicio(); return; }
  const info = SECCION[sec];
  $('#stageTitle').textContent = info.t; $('#stageSub').textContent = info.s;
  document.querySelectorAll('#capas button').forEach(b => b.classList.toggle('on', b.dataset.c === S.capa));
  $('#three').hidden = sec === 'satelite' || sec === 'compara'; $('#deck').hidden = sec !== 'satelite'; $('#compara').hidden = sec !== 'compara';
  $('#compass').hidden = sec === 'satelite' || sec === 'compara'; if (sec !== 'satelite') $('#satAviso').hidden = true; $('#tip').hidden = true;
  if (sec === 'satelite') { if (!DK) initDeck(); else actualizarDeck(); }
  else if (sec === 'compara') pintarCompara();
  else pintarRelieve();
  if (sec !== ultimaSec || S.ruta !== ultimaRuta) {
    dibujarRuta();
    if (sec !== 'montana' && ultimaSec === 'montana' && R3) volarA(R3.home.tgt.clone(), R3.home.cam.clone().sub(R3.home.tgt));
    ultimaSec = sec; ultimaRuta = S.ruta;
  }
  etiquetas(); leyenda(); tiempo(); barraDias();
  $('#below').innerHTML = { quemas: debajoQuemas, heladas: debajoHeladas, montana: debajoMontana, satelite: debajoSatelite, compara: debajoCompara }[sec]();
  $('#side').innerHTML = { quemas: panelQuemas, heladas: panelHeladas, montana: panelMontana, satelite: panelSatelite, compara: panelCompara }[sec]()
    + (sec === 'compara' ? '' : resumenDias()) + (sec === 'quemas' || sec === 'heladas' ? emergencias() : '');
  marcarExplicables();
}

/* ───────── Asistente ───────── */
function pctRegion() {
  const o = S.h * N, tmin = campo('helada', S.h); let hab = 0, alto = 0, hel = 0;
  for (let k = 0; k < N; k++) if (habitable(k)) { hab++; if (D.F[o + k] >= 22) alto++; if (tmin[k] < 0) hel++; }
  return { alto: alto / hab * 100, hel: hel / hab * 100 };
}
function contexto() {
  if (!D) return { seccion: S.sec };
  if (['quemas', 'heladas', 'montana', 'satelite', 'compara'].includes(S.sec) && !contexto.dentro) {
    const s0 = S.sec, base = {};
    contexto.dentro = true;
    try { for (const s of ['montana', 'heladas', 'quemas']) { S.sec = s; Object.assign(base, contexto()); } S.sec = s0; Object.assign(base, contexto()); }
    finally { S.sec = s0; contexto.dentro = false; }
    return { ...base, seccion: s0 };
  }
  const t = parseT(D.times[S.h]), c = { seccion: S.sec, fecha: fdia(t.date), hora: hh(t.h), capa: (CAPAS[S.capa] || {}).t }, P = PUEBLOS[S.pueblo], pr = pctRegion();
  if (S.sec === 'como') return { seccion: 'como' };
  if (S.sec === 'inicio') {
    const c0 = {}, h0 = S.h, ds = fechasPronostico(); S.h = S.fuente === 'vivo' && S.dia === 0 ? S.h : Math.max(0, horaDelDia(ds[S.dia], 14));
    contexto.dentro = true;
    try { for (const s of ['montana', 'heladas', 'quemas']) { S.sec = s; Object.assign(c0, contexto()); } } finally { S.sec = 'inicio'; S.h = h0; contexto.dentro = false; }
    return { ...c0, seccion: 'inicio' };
  }
  if (S.sec === 'informe') return { seccion: 'informe', lugar: P.n };
  if (S.sec === 'quemas' || S.sec === 'satelite') {
    const p = punto(S.h, P.lat, P.lon, P.z), v = veredictoDia(P, t.date) || { ok: false, txt: '', Fmax: p.F };
    Object.assign(c, { lugar: P.n, indice: p.F, categoria: catOf(p.F).n, viento_kmh: p.WS * 3.6, humedad: p.RH, temperatura: p.T, pct_alto: pr.alto,
      veredicto: v.ok ? 'Sí se puede quemar con cuidado' : 'Hoy no se recomienda quemar', detalle: v.ok ? `Mejor ventana ${v.txt}.` : `Motivo principal: ${v.txt}.`, indice_max_dia: v.Fmax });
    const prox = [...new Set(D.times.map(x => x.slice(0, 10)))].filter(d => d >= t.date).map(d => [d, veredictoDia(P, d)]).find(([, x]) => x && x.ok);
    if (prox) c.proxima_ventana = `el ${fdia(prox[0])}, ${prox[1].txt}`;
  } else if (S.sec === 'heladas') {
    const key = nocheClave(S.h), hs = D.times.map((x, h) => nocheDe(x) === key ? h : -1).filter(h => h >= 0);
    const mins = PUEBLOS.map(Q => { let m = 99, hm = hs[0]; for (const h of hs) { const v = punto(h, Q.lat, Q.lon, Q.z).T; if (v < m) { m = v; hm = h; } } return { Q, m, hm }; });
    const yo = mins[S.pueblo], frio = mins.slice().sort((a, b) => a.m - b.m)[0];
    const nn = [...new Set(D.times.map(nocheDe).filter(Boolean))].map(k => { let m = 99; D.times.forEach((x, h) => { if (nocheDe(x) === k) m = Math.min(m, punto(h, P.lat, P.lon, P.z).T); }); return `${fdia(k)} ${fmt(m, 1)} °C`; });
    c.noches = nn.join('; ');
    Object.assign(c, { fecha: fdia(key), lugar: P.n, minima: yo.m, nivel: nivelOf(yo.m).n, hora_minima: hh(parseT(D.times[yo.hm]).h), mas_frio: frio.Q.n, minima_mas_frio: frio.m, pct_helada: pr.hel });
  } else if (S.sec === 'montana') {
    const r = RUTAS[S.ruta], top = r.pts[r.pts.length - 1], p = punto(S.h, top.lat, top.lon, top.z, true);
    let best = null; D.times.forEach((x, h) => { const q = parseT(x); if (enVentana(r, q.h)) { const v = punto(h, top.lat, top.lon, top.z, true), sc = v.SC - 2 * v.WS; if (!best || sc > best.sc) best = { h, sc }; } });
    Object.assign(c, { ruta: r.n, punto_alto: top.n, altura: top.z, sensacion: p.SC, temperatura: p.T, viento_kmh: p.WS * 3.6, estado: estadoRuta(p)[0],
      mejor_ventana: best ? `${fdia(parseT(D.times[best.h]).date)} a las ${hh(parseT(D.times[best.h]).h)}` : '' });
  } else if (S.sec === 'compara') {
    const fi = campo(S.capa, S.h, 'ia'), fg = campo(S.capa, S.h, 'gfs');
    const gI = k => { const la = LAT0 + Math.floor(k / NC) * DLAT, lo = LON0 + (k % NC) * DLON; return clamp(Math.round((META.glats[0] - la) / 0.25), 0, GR - 1) * GC + clamp(Math.round((lo - META.glons[0]) / 0.25), 0, GC - 1); };
    let s = 0, n = 0, big = 0; for (let k = 0; k < N; k++) if (habitable(k)) { const d = Math.abs(fi[k] - fg[gI(k)]); s += d; n++; if (d > 3) big++; }
    const [r0, c0] = cellOf(P.lat, P.lon), j0 = r0 * NC + c0, caja = gI(j0); let zl = 1e9, zh = -1e9; for (let k = 0; k < N; k++) if (gI(k) === caja) { zl = Math.min(zl, META.dem[k]); zh = Math.max(zh, META.dem[k]); }
    Object.assign(c, { lugar: P.n, gfs: fg[caja], wayra: fi[j0], diferencia: fi[j0] - fg[caja], diferencia_media: s / n, pct_correccion: big / n * 100, relieve_caja: `${fmt(zl)} y ${fmt(zh)}`, unidad: CAPAS[S.capa].u });
  }
  return c;
}
const SUGERENCIAS = {
  quemas: ['Explícame esta pantalla', '¿Qué significa el índice de incendio?', '¿Por qué no puedo quemar ahora?', '¿Cómo leo los colores del mapa?'],
  heladas: ['Explícame esta pantalla', '¿Por qué hiela más en las alturas?', '¿Qué hago si hay helada?', '¿Qué significa el color azul?'],
  montana: ['Explícame esta ruta', '¿Qué es la sensación térmica?', '¿Cuál es la mejor hora para subir?'],
  satelite: ['Explícame esta vista', '¿Qué significa el índice de incendio?', '¿Por qué el GFS es diferente?'],
  compara: ['Explícame la comparación', '¿Por qué el GFS es diferente?', '¿Cómo funciona la IA de Wayra?'],
  inicio: ['¿Puedo quemar hoy?', '¿Va a helar esta noche?', '¿Cuándo subir a la montaña?', '¿Qué es el peligro de incendio?'],
  informe: ['¿Cómo leo este informe?', '¿Qué significa el índice de incendio?', '¿Por qué hiela más en las alturas?'],
  como: ['¿Cómo funciona Wayra?', '¿Qué es el GFS?', '¿Qué es una red U-Net?'],
};
function msg(txt, cls) { const d = document.createElement('div'); d.className = 'msg ' + cls; d.textContent = txt; $('#msgs').appendChild(d); $('#msgs').scrollTop = 1e6; return d; }
const COLOR_PROV = { grok: '#2B2118', gemini: '#3F7EA6', local: '#D9A441', reglas: '#D9A441', guardrail: '#C4552D', limite: '#C4552D', validacion: '#C4552D' };
function autoria(j) {
  if (j.bloqueado) return `<i style="background:#C4552D"></i>Protección activada · el asistente solo explica Wayra`;
  const base = j.fuente === 'reglas' ? `Respondió <b>Wayra (reglas)</b> · ${j.modelo}` : j.fuente === 'local' ? `<b>Wayra local</b>` : `Respondió <b>${j.proveedor}</b> · ${j.modelo}`;
  const resp = j.fallidos && j.fallidos.length ? ` · respaldo: ${j.fallidos.join(' y ')} no ${j.fallidos.length > 1 ? 'respondieron' : 'respondió'}` : '';
  return `<i style="background:${COLOR_PROV[j.fuente] || '#7A6A58'}"></i><span>${base}${resp}</span>`;
}
async function estadoIA() {
  try {
    const e = await (await fetch('/api/asistente/estado')).json();
    const algo = e.some(p => p.configurado);
    $('#iaEstado').innerHTML = e.map(p => `<span title="${p.modelo}"><i class="${p.configurado ? (p.disponible ? 'ok' : 'pausa') : ''}"></i>${p.nombre}${p.configurado ? (p.disponible ? '' : ' · en pausa') : ' · sin clave'}</span>`).join('')
      + `<span><i class="ok"></i>Reglas${algo ? ' · respaldo final' : ' · activo'}</span>`;
  } catch { $('#iaEstado').innerHTML = ''; }
}
const EXPLICA = {
  mapa3d: { t: 'el mapa 3D', q: ['¿Cómo leo este mapa?', '¿Qué significan los colores?'] },
  satelite: { t: 'la vista satelital', q: ['¿Qué muestra esta vista?', '¿Cómo leo los colores?'] },
  comparacion: { t: 'la comparación de mapas', q: ['¿Qué muestran estos dos mapas?', '¿Por qué el GFS se ve en bloques?'] },
  leyenda: { t: 'la leyenda', q: ['¿Cómo leo la leyenda?'] },
  tiempo: { t: 'la barra de tiempo', q: ['¿Cómo uso la barra de tiempo?'] },
  veredicto: { t: 'la tarjeta "¿Puedo quemar?"', q: ['¿Cómo se decide si puedo quemar?', '¿Qué significan estos tres números?'] },
  tira: { t: 'la tira de horas', q: ['¿Cómo leo la tira de horas?', '¿Qué significa la marca de visto?'] },
  'grafico-indice': { t: 'el gráfico del índice de incendio', q: ['¿Cómo leo este gráfico?', '¿Por qué sube al mediodía?'] },
  'tabla-heladas': { t: 'la tabla de heladas', q: ['¿Cómo leo esta tabla?', '¿Por qué unos pueblos hielan más?'] },
  'grafico-temp': { t: 'el gráfico de temperatura', q: ['¿Cómo leo este gráfico?', '¿Qué es la línea punteada?'] },
  'barras-helada': { t: 'las barras de territorio con helada', q: ['¿Qué muestran estas barras?'] },
  matriz: { t: 'la tabla de noches', q: ['¿Cómo leo esta tabla?'] },
  perfil: { t: 'el perfil de la ruta', q: ['¿Cómo leo el perfil?', '¿Qué es la sensación térmica?'] },
  ventana: { t: 'la mejor ventana de cumbre', q: ['¿Cómo se calcula la mejor hora?'] },
  rutas: { t: 'el estado de las rutas', q: ['¿Qué significa cada estado?'] },
  corte: { t: 'el corte oeste–este', q: ['¿Cómo leo este corte?', '¿Por qué las líneas son distintas?'] },
  'tabla-compara': { t: 'la tabla GFS contra Wayra', q: ['¿Qué significa la diferencia?'] },
  kpis: { t: 'el resumen de Áncash', q: ['¿Qué significan estas cifras?'] },
  horas: { t: 'el pronóstico hora a hora', q: ['¿Cómo leo esta tira?'] },
  pueblos: { t: 'las tarjetas de pueblos', q: ['¿Qué muestran estas tarjetas?'] },
  dias: { t: 'el resumen de próximos días', q: ['¿Cómo leo esta tabla?'] },
};
function marcarExplicables() {
  const v = $('#view'); v.dataset.explica = S.sec === 'satelite' ? 'satelite' : S.sec === 'compara' ? 'comparacion' : 'mapa3d';
  $('#legend').dataset.explica = 'leyenda'; document.querySelector('.timebar').dataset.explica = 'tiempo';
  const lado = { quemas: [[1, 'veredicto'], [2, 'tira'], [3, 'grafico-indice']], heladas: [[1, 'tabla-heladas'], [2, 'grafico-temp'], [4, 'barras-helada']],
    montana: [[2, 'perfil'], [3, 'ventana']], compara: [[2, 'corte'], [3, 'tabla-compara']] }[S.sec] || [];
  for (const [n, k] of lado) { const el = document.querySelector(`#side > .card:nth-child(${n})`); if (el) el.dataset.explica = k; }
  const b = $('#below');
  const k4 = b.querySelector('.kpi4'); if (k4) k4.dataset.explica = 'kpis';
  const hs = b.querySelector('.hours'); if (hs) hs.closest('.card').dataset.explica = 'horas';
  const tg = b.querySelector('.tgrid'); if (tg) tg.closest('.card').dataset.explica = S.sec === 'montana' ? 'rutas' : 'pueblos';
  const mx = b.querySelector('.matrix'); if (mx) mx.closest('.card').dataset.explica = 'matriz';
}
let ultimaExp = { k: null, t: 0 };
function proponer(k, el) {
  const e = EXPLICA[k]; if (!e) return;
  if (ultimaExp.k === k && Date.now() - ultimaExp.t < 6000) return; ultimaExp = { k, t: Date.now() };
  el.classList.remove('explica-flash'); void el.offsetWidth; el.classList.add('explica-flash');
  const d = msg(`Tocaste ${e.t}. ¿Quieres que te lo explique?`, 'bot');
  d.insertAdjacentHTML('beforeend', `<div class="chips-in">${e.q.map(q => `<button data-preg="${q}" data-el="${k}">${q}</button>`).join('')}</div>`);
  $('#msgs').scrollTop = 1e6;
}
function sugerencias() { $('#sug').innerHTML = (SUGERENCIAS[S.sec] || []).map(s => `<button type="button">${s}</button>`).join(''); }
async function preguntar(q, elemento) {
  q = q.trim(); if (!q) return; msg(q, 'yo'); $('#chatIn').value = '';
  const esp = msg('Pensando…', 'bot esc');
  try {
    const r = await fetch('/api/asistente', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ pregunta: q, contexto: { ...contexto(), ...(elemento ? { elemento } : {}) } }) });
    const j = await r.json(); esp.remove(); const d = msg(j.respuesta, 'bot' + (j.bloqueado ? ' bloq' : ''));
    d.insertAdjacentHTML('beforeend', `<div class="autor">${autoria(j)}</div>` + btnVoz(j.respuesta, 'oir')); $('#msgs').scrollTop = 1e6; estadoIA();
  } catch { esp.remove(); msg('No pude responder ahora. Revisa tu conexión e intenta otra vez.', 'bot bloq'); }
}
function abrirChat() {
  $('#chat').hidden = false; $('#fab').hidden = true; document.body.classList.add('chat-on'); sugerencias(); estadoIA();
  if (!$('#msgs').children.length) {
    msg('Hola. Te explico en palabras sencillas lo que ves: los mapas, los gráficos y los resultados. Elige una pregunta o escribe la tuya.', 'bot');
    msg('Consejo: mientras esté abierto, toca cualquier gráfico, mapa o tarjeta y te sugiero qué explicarte.', 'bot esc');
  }
  $('#chatIn').focus();
}

/* ───────── Recorrido guiado ───────── */
const PASOS = [
  { sec: 'inicio', sel: '.brand', t: 'Bienvenido a Wayra', x: 'Wayra toma el pronóstico mundial y lo afina con inteligencia artificial a 3 km, para ver cada valle y cada ladera de Áncash. Te muestro cómo usarlo en un minuto.' },
  { sec: 'inicio', sel: '.ini-lugar', t: 'Elige tu pueblo', x: 'Elige tu pueblo o usa tu ubicación; Wayra lo recuerda para la próxima vez. Luego elige el día: hoy, mañana o pasado.' },
  { sec: 'inicio', sel: '.ini-cards', t: 'Respuestas directas', x: 'Tres preguntas con respuesta clara y un color de semáforo: verde sí, amarillo con cuidado, rojo no. Toca Escuchar para oírla, o Ver detalle para el mapa.' },
  { sec: 'quemas', sel: '#tabs', t: 'Para ver más', x: 'Quemas, Heladas y Montaña tienen el detalle con mapa 3D. Satélite 3D e IA vs GFS muestran el relieve real. Informes arma un PDF y Cómo funciona explica el sistema.' },
  { sec: 'quemas', sel: '.source', t: 'Demo o en vivo', x: 'La demo usa julio de 2024. En vivo descarga el pronóstico de hoy y lo procesa con la IA. Elige también la fecha de inicio.' },
  { sec: 'quemas', sel: '#view', t: 'Áncash en 3D', x: 'Una maqueta del relieve real. Arrastra para girar y usa la rueda para acercar. Pasa el mouse por encima para ver el pronóstico de cualquier punto.' },
  { sec: 'quemas', sel: '#capas', t: 'Capas del mapa', x: 'Cambia lo que pintan los colores: peligro de incendio, heladas, temperatura, humedad o viento. La leyenda de abajo explica cada color.' },
  { sec: 'quemas', sel: '.timebar', t: 'Muévete en el tiempo', x: 'Elige el día con los botones, desliza para cualquier hora o presiona reproducir para ver cómo cambia el día.' },
  { sec: 'quemas', sel: '#side .card', t: '¿Puedo quemar?', x: 'Elige tu pueblo y Wayra te dice si es seguro quemar y en qué horario, según el viento, la humedad y el índice de incendio.' },
  { sec: 'quemas', sel: '.strip', t: 'Las horas de día', x: 'Cada cuadro es una hora. Verde es peligro bajo, rojo es extremo. La marca de visto indica que se puede quemar con cuidado.' },
  { sec: 'quemas', sel: '.kpi4', t: 'Áncash de un vistazo', x: 'El resumen de toda la región para la hora elegida: cuánto territorio está en peligro, el rango de temperatura y el viento más fuerte.' },
  { sec: 'heladas', sel: '#side .card', t: 'Heladas de la noche', x: 'Los pueblos ordenados del más frío al más templado, con la mínima esperada corregida por su altura y el nivel de alerta.' },
  { sec: 'heladas', sel: '.matrix', t: 'Varias noches a la vez', x: 'Para planificar: la mínima de cada pueblo en cada noche. Azul es helada.' },
  { sec: 'montana', sel: '.routes', t: 'Rutas de montaña', x: 'Elige una ruta de la Cordillera Blanca y se dibuja sobre el relieve.' },
  { sec: 'montana', sel: '#side .card:nth-child(2)', t: 'El perfil de la ruta', x: 'Cada punto muestra la sensación térmica: el frío que sientes con el viento. Más abajo, la mejor hora para hacer cumbre.' },
  { sec: 'compara', sel: '#compara', t: 'IA contra el modelo global', x: 'A la izquierda, el modelo mundial en cajas de 25 km. A la derecha, Wayra a 3 km. Así se ve lo que aporta la inteligencia artificial.' },
  { sec: 'compara', sel: '.kpi4', t: 'Cuánto corrige', x: 'Dentro de una sola caja del modelo global hay casi 3 000 m de diferencia de altura. Wayra separa el valle del nevado.' },
  { sec: 'informe', sel: '.inf-ctrl', t: 'Informes', x: 'Elige un pueblo y Wayra arma un informe formal y fácil de leer: resumen, gráficos, tablas, mapas y recomendaciones. Lo puedes guardar en PDF o imprimir.' },
  { sec: 'informe', sel: '#infResumen', t: 'Resumen escrito por IA', x: 'El resumen lo redacta Grok o Gemini usando solo las cifras del informe. Debajo se indica quién lo escribió. Sin conexión, se arma con plantillas.' },
  { sec: 'quemas', sel: '#fab', t: 'Pregúntale a Wayra', x: 'El asistente explica todo en palabras sencillas y te dice quién respondió: Grok, Gemini o el modo local. Con el asistente abierto, toca cualquier gráfico y te sugiere qué explicarte.' },
];
let TI = -1;
function ubicarTour() {
  if (TI < 0) return; const el = document.querySelector(PASOS[TI].sel); if (!el) return;
  const r = el.getBoundingClientRect(), hole = $('#tourHole'), card = $('#tourCard'), pad = 6;
  Object.assign(hole.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
  const cw = card.offsetWidth, ch = card.offsetHeight, vw = innerWidth, vh = innerHeight;
  let top = r.bottom + 16, left = clamp(r.left, 12, vw - cw - 12);
  if (top + ch > vh - 12) top = r.top - ch - 16;
  if (top < 12) { top = clamp(r.top + 20, 12, vh - ch - 12); left = r.right + 16 + cw < vw ? r.right + 16 : clamp(r.left - cw - 16, 12, vw - cw - 12); }
  Object.assign(card.style, { top: top + 'px', left: left + 'px' });
}
function pasoTour(i) {
  if (i < 0 || i >= PASOS.length) return cerrarTour();
  TI = i; const p = PASOS[i];
  if (S.sec !== p.sec) { S.sec = p.sec; S.capa = SECCION[p.sec] ? SECCION[p.sec].capa : S.capa; render(); }
  $('#chat').hidden = true; $('#fab').hidden = false;
  $('#tourHole').hidden = false; $('#tourCard').hidden = false;
  $('#tourCard').innerHTML = `<div class="paso">Paso ${i + 1} de ${PASOS.length}</div><h3>${p.t}</h3><p>${p.x}</p>
    <div class="dots">${PASOS.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div>
    <div class="acts"><button class="link" data-t="x">Salir</button><div>${i ? '<button data-t="-1">Anterior</button>' : ''}<button class="pri" data-t="1">${i === PASOS.length - 1 ? 'Terminar' : 'Siguiente'}</button></div></div>`;
  const el = document.querySelector(p.sel);
  if (el) { const r = el.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight - 40) el.scrollIntoView({ block: r.height > innerHeight * 0.7 ? 'start' : 'center', behavior: 'smooth' }); }
  ubicarTour(); setTimeout(ubicarTour, 380); setTimeout(ubicarTour, 750);
}
function cerrarTour() { TI = -1; $('#tourHole').hidden = true; $('#tourCard').hidden = true; try { localStorage.setItem('wayraTour', '1'); } catch {} }

/* ───────── Carga ───────── */
async function cargar() {
  $('#loading').hidden = false;
  const r = await fetch(`/api/pronostico?fuente=${S.fuente}&inicio=${S.inicio}`), j = await r.json();
  const n = j.n * N, gn = j.n * GN;
  D = { n: j.n, times: j.times, T: new Float32Array(n), RH: new Float32Array(n), WS: new Float32Array(n), F: new Float32Array(n), gT: new Float32Array(gn), gRH: new Float32Array(gn), gWS: new Float32Array(gn) };
  for (let i = 0; i < n; i++) { D.T[i] = j.T[i] / 10; D.RH[i] = j.RH[i]; D.WS[i] = Math.hypot(j.U[i], j.V[i]) / 10; D.F[i] = ffwi(D.T[i], D.RH[i], D.WS[i]); }
  for (let i = 0; i < gn; i++) { D.gT[i] = j.gfs.T[i] / 10; D.gRH[i] = j.gfs.RH[i]; D.gWS[i] = j.gfs.WS[i] / 10; }
  for (const k in cacheMin) delete cacheMin[k];
  const av = $('#aviso'); av.hidden = !j.aviso; av.textContent = j.aviso || '';
  if (j.fuente !== S.fuente) { S.fuente = j.fuente; marcarFuente(); }
  if (S.fuente === 'demo' && D.times.length && D.times[0].slice(0, 10) !== S.inicio) { S.inicio = D.times[0].slice(0, 10); $('#dia').value = S.inicio; }
  if (S.fuente === 'vivo') { const ahora = new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 13); S.h = Math.max(0, D.times.findIndex(t => t.slice(0, 13) === ahora)); }
  S.h = clamp(S.h, 0, D.n - 1);
  $('#loading').hidden = true;
  render();
}
function marcarFuente() {
  document.querySelectorAll('#fuente button').forEach(b => b.classList.toggle('on', b.dataset.v === S.fuente));
  $('#diaBox').hidden = S.fuente !== 'demo';
}

/* ───────── Eventos ───────── */
function eventos() {
  $('#tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.sec = b.dataset.s; if (SECCION[S.sec]) S.capa = SECCION[S.sec].capa; render(); });
  $('#capas').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.capa = b.dataset.c; render(); });
  $('#hora').addEventListener('input', e => { S.h = +e.target.value; render(); });
  $('#play').addEventListener('click', () => {
    if (S.play) { clearInterval(S.play); S.play = null; $('#play').innerHTML = icon('i-play'); return; }
    $('#play').innerHTML = icon('i-pausa');
    S.play = setInterval(() => { S.h = (S.h + 1) % D.n; render(); }, 420);
  });
  $('#fuente').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.dataset.v === S.fuente) return; S.fuente = b.dataset.v; marcarFuente(); cargar(); });
  $('#dia').addEventListener('change', e => { S.inicio = e.target.value; cargar(); });
  eventosInicio();
  $('#diasBar').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; const k = horaDelDia(b.dataset.d, parseT(D.times[S.h]).h); if (k >= 0) { S.h = k; render(); } });
  const clic = e => {
    const lg = e.target.closest('[data-lugar]'); if (lg) { volarDeck(LUGARES[+lg.dataset.lugar].v); return; }
    const t = e.target.closest('[data-h],[data-pueblo],[data-ruta]'); if (!t) return;
    if (t.dataset.vuela != null) { const P = PUEBLOS[+t.dataset.vuela]; volarDeck({ longitude: P.lon, latitude: P.lat - 0.04, zoom: 11.6, pitch: 60, bearing: 20 }); }
    if (t.dataset.h != null) S.h = +t.dataset.h; if (t.dataset.pueblo != null) S.pueblo = +t.dataset.pueblo; if (t.dataset.ruta != null) S.ruta = +t.dataset.ruta;
    if (t.dataset.pueblo != null || t.dataset.ruta != null) guardarPref();
    render();
  };
  $('#side').addEventListener('click', clic); $('#below').addEventListener('click', clic);
  $('#fab').addEventListener('click', abrirChat);
  $('#chatX').addEventListener('click', () => { $('#chat').hidden = true; $('#fab').hidden = false; document.body.classList.remove('chat-on'); });
  $('#msgs').addEventListener('click', e => {
    const o = e.target.closest('[data-oir]'); if (o) { hablar(decodeURIComponent(o.dataset.oir), o); return; }
    const b = e.target.closest('[data-preg]'); if (b) preguntar(b.dataset.preg, b.dataset.el);
  });
  document.addEventListener('click', e => {
    if ($('#chat').hidden || TI >= 0 || e.target.closest('#chat')) return;
    const el = e.target.closest('[data-explica]'); if (el) proponer(el.dataset.explica, el);
  });
  $('#chatForm').addEventListener('submit', e => { e.preventDefault(); preguntar($('#chatIn').value); });
  $('#sug').addEventListener('click', e => { const b = e.target.closest('button'); if (b) preguntar(b.textContent); });
  $('#btnTour').addEventListener('click', () => pasoTour(0));
  $('#tourCard').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; if (b.dataset.t === 'x') cerrarTour(); else pasoTour(TI + +b.dataset.t); });
  addEventListener('scroll', ubicarTour, { passive: true }); addEventListener('resize', ubicarTour);
  addEventListener('keydown', e => { if (TI < 0) return; if (e.key === 'Escape') cerrarTour(); if (e.key === 'ArrowRight') pasoTour(TI + 1); if (e.key === 'ArrowLeft') pasoTour(TI - 1); });
  $('#side').addEventListener('change', e => { if (e.target.id === 'selPueblo') { S.pueblo = +e.target.value; guardarPref(); render(); } });
}

(async function main() {
  META = await (await fetch('/api/meta')).json();
  LAT0 = META.lats[0]; DLAT = (META.lats[NR - 1] - LAT0) / (NR - 1); LON0 = META.lons[0]; DLON = (META.lons[NC - 1] - LON0) / (NC - 1);
  $('#dia').innerHTML = META.dias_demo.map(d => `<option value="${d}" ${d === S.inicio ? 'selected' : ''}>${fdia(d)} 2024</option>`).join('');
  sombreado(); eventos(); marcarFuente();
  try { initThree(); } catch (e) { console.error(e); $('#three').innerHTML = '<p class="muted" style="padding:20px">Tu navegador no permite gráficos 3D (WebGL).</p>'; }
  await cargar();
  let visto = false; try { visto = !!localStorage.getItem('wayraTour'); } catch {}
  if (!visto && !/notour/.test(location.search)) setTimeout(() => pasoTour(0), 1200);
})();
