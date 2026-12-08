/* Wayra · versión web sin servidor (GitHub Pages).
   La pantalla pide datos a /api/...; aquí esas peticiones se responden desde archivos ya calculados
   (data/) y desde el asistente en JavaScript (asistente_local.js). El resto de la app no cambia. */
(function () {
  window.WAYRA_ESTATICO = true;
  const real = window.fetch.bind(window);
  const BASE = new URL('.', document.currentScript.src).href;
  const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json' } });
  const sumarDias = (d, k) => { const [y, m, dd] = d.split('-').map(Number); return new Date(Date.UTC(y, m - 1, dd + k)).toISOString().slice(0, 10); };
  const cacheDia = {};

  async function dia(d) {
    if (!(d in cacheDia)) cacheDia[d] = real(BASE + 'data/dia/' + d + '.json').then(r => r.ok ? r.json() : null).catch(() => null);
    return cacheDia[d];
  }
  async function pronostico(url) {
    const fuente = url.searchParams.get('fuente') || 'demo';
    const inicio = fuente === 'vivo' ? '2024-07-21' : (url.searchParams.get('inicio') || '2024-07-21');
    const partes = (await Promise.all([0, 1, 2].map(k => dia(sumarDias(inicio, k))))).filter(Boolean);
    if (!partes.length) return json({ detail: 'Sin datos para esa fecha' }, 404);
    const out = { fuente: 'demo', n: 0, times: [], T: [], RH: [], U: [], V: [], gfs: { T: [], RH: [], WS: [] },
      aviso: fuente === 'vivo' ? 'El modo En vivo descarga el pronóstico de hoy y lo procesa con los modelos de IA, por eso necesita el servidor de Wayra. En esta versión web se muestra la demo de julio de 2024.' : null };
    for (const p of partes) {
      out.n += p.n; out.times.push(...p.times);
      for (const k of ['T', 'RH', 'U', 'V']) out[k].push(...p[k]);
      for (const k of ['T', 'RH', 'WS']) out.gfs[k].push(...p.gfs[k]);
    }
    return json(out);
  }

  window.fetch = async function (input, init = {}) {
    const raw = typeof input === 'string' ? input : input.url;
    if (!raw.startsWith('/api/')) return real(input, init);
    const url = new URL(raw, 'http://wayra.local');
    const cuerpo = () => { try { return JSON.parse(init.body || '{}'); } catch { return {}; } };
    switch (url.pathname) {
      case '/api/meta': return real(BASE + 'data/meta.json');
      case '/api/pronostico': return pronostico(url);
      case '/api/asistente': { const b = cuerpo(); return json(window.WayraLocal.responder(b.pregunta, b.contexto)); }
      case '/api/asistente/estado': return json([]);
      case '/api/informe': return json(window.WayraLocal.informe(cuerpo().datos));
      default: return json({ detail: 'No disponible en la versión web' }, 404);
    }
  };
})();
