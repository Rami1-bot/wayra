/* Wayra · asistente sin servidor (versión GitHub Pages).
   Mismo motor de reglas, glosario y protecciones que asistente.py, portado a JavaScript.
   Los textos y patrones se generan desde asistente.py con herramientas/exportar_web.py para que ambas versiones digan lo mismo. */
(function () {
const D = __DATOS__;
const re = p => new RegExp(p, 'i');
const INY = re(D.INYECCION), TEMA = re(D.TEMA), SALUDO = re(D.SALUDO);
const R = Object.fromEntries(Object.entries(D.REGLAS).map(([k, p]) => [k, re(p)]));
const G = D.GLOSARIO.map(([p, t]) => [re(p), t]);
const has = (c, k) => c[k] !== undefined && c[k] !== null;
const g = (c, k, d = '') => has(c, k) ? c[k] : d;
const n = (v, d = 0) => { const x = Number(v); return isNaN(x) ? String(v) : x.toFixed(d).replace('.', ',').replace('-', '−'); };

function glosario(q, c) {
  for (const [p, t] of G) if (p.test(q)) {
    let extra = '';
    if (t.slice(0, 20).includes('índice') && has(c, 'indice')) extra = ` Ahora en ${g(c, 'lugar', 'el lugar')} vale ${n(c.indice)} (${g(c, 'categoria')}).`;
    else if (t.startsWith('La sensación') && has(c, 'sensacion')) extra = ` En ${g(c, 'punto_alto', 'la cumbre')}, a las ${g(c, 'hora')}, la sensación es de ${n(c.sensacion)} °C.`;
    else if (t.startsWith('La humedad') && has(c, 'humedad')) extra = ` Ahora en ${g(c, 'lugar', 'el lugar')} es de ${n(c.humedad)} %.`;
    return t + extra;
  }
  return null;
}
const comoFunciona = () => 'Wayra toma el pronóstico mundial GFS, que ve los Andes en bloques de 25 km, y lo afina con dos redes neuronales entrenadas con simulaciones de 3 km. Con eso calcula, hora por hora durante 3 días, el peligro de incendio, las heladas y las condiciones en las rutas de montaña.';
const cumbre = (q, c) => has(c, 'mejor_ventana') ? `Para ${g(c, 'ruta', 'esta ruta')}, la mejor hora para estar en ${g(c, 'punto_alto', 'la cumbre')} es ${c.mejor_ventana}: es la hora con menos frío y menos viento dentro del horario habitual de la ruta. Consulta siempre a tu guía y a la Casa de Guías antes de salir.` : null;
const rutaEstado = (q, c) => has(c, 'estado') ? `A las ${g(c, 'hora')}, en ${g(c, 'punto_alto', 'la cumbre')} (${n(c.altura)} m) la condición es "${c.estado}": sensación de ${n(c.sensacion)} °C y viento de ${n(c.viento_kmh)} km/h. Peligroso es viento sobre 40 km/h o sensación bajo −25 °C; exigente, viento sobre 25 km/h o sensación bajo −12 °C.` : null;
const compara = (q, c) => !has(c, 'gfs')
  ? 'El GFS ve Áncash en cajas de 25 km; Wayra lo afina a celdas de 3 km con inteligencia artificial, guiándose por el relieve. Así separa el valle del nevado. Mira la pestaña "IA vs GFS" para verlo lado a lado.'
  : `Para ${g(c, 'capa', 'esta variable')} en ${g(c, 'lugar', 'el pueblo')}, el GFS dice ${n(c.gfs, 1)} y Wayra ${n(c.wayra, 1)} ${g(c, 'unidad')}. La razón es el relieve: dentro de la misma caja del GFS hay alturas entre ${g(c, 'relieve_caja')} m y el GFS usa un solo valor para todas. En promedio Wayra corrige ${n(c.diferencia_media, 1)} ${g(c, 'unidad')}.`;

const F = {
  'ayuda': () => 'Puedo explicarte, entre otras cosas: si puedes quemar hoy o cuándo, qué significa el índice de incendio, dónde y a qué hora helará, qué es la sensación térmica, cuál es la mejor hora para la cumbre, cómo leer cada gráfico y por qué Wayra se diferencia del GFS.',
  'emergencia': () => 'Si hay un incendio o una emergencia, llama a los Bomberos al 116, a la Policía al 105 o al SAMU al 106. Aléjate del fuego en dirección contraria al viento y sigue las indicaciones de INDECI y de tu municipalidad.',
  'elemento tocado': (q, c) => {
    const el = D.ELEMENTOS[g(c, 'elemento')]; if (!el) return null;
    const lugar = g(c, 'lugar', 'el lugar');
    const dato = { quemas: ` Ahora mismo en ${lugar}: índice ${n(c.indice)} (${g(c, 'categoria')}).`, heladas: ` En ${lugar} se espera una mínima de ${n(c.minima, 1)} °C.`, montana: ` En ${g(c, 'punto_alto', 'la cumbre')}: sensación ${n(c.sensacion)} °C.` }[g(c, 'seccion')] || '';
    return el + (has(c, 'indice') || has(c, 'minima') || has(c, 'sensacion') ? dato : '');
  },
  'ventana de quema': (q, c) => has(c, 'proxima_ventana') && c.proxima_ventana
    ? `Según el pronóstico, la próxima ventana para quemar en ${g(c, 'lugar', 'tu pueblo')} es ${c.proxima_ventana}. Fuera de esas horas el viento, la sequedad o el índice lo desaconsejan.`
    : `En los próximos días no hay una ventana segura para quemar en ${g(c, 'lugar', 'tu pueblo')}: siempre falla el viento, la humedad o el índice. Mejor espera.`,
  'veredicto de quema': (q, c) => has(c, 'veredicto') ? `${c.veredicto}. ${g(c, 'detalle')} Ahora el índice es ${n(c.indice)} (${g(c, 'categoria')}), el viento ${n(c.viento_kmh)} km/h y la humedad ${n(c.humedad)} %. Para quemar se necesita a la vez índice menor a 12, viento menor a 11 km/h y humedad de al menos 35 %. Avisa a tus vecinos y no dejes el fuego solo.` : null,
  'dónde hiela': (q, c) => has(c, 'mas_frio') ? `La noche del ${g(c, 'fecha')}, el pueblo más frío será ${c.mas_frio}, con ${n(c.minima_mas_frio, 1)} °C. Cerca del ${n(c.pct_helada)} % del territorio habitado bajará de 0 °C, sobre todo en las pampas y partes altas.` : null,
  'proteger de heladas': () => 'Ante una helada: cubre cultivos y almácigos con mantas o plástico antes de que oscurezca, riega ligeramente por la tarde (el suelo húmedo guarda calor), guarda bajo techo a los animales tiernos, protege tuberías y abriga a niños y adultos mayores.',
  'efecto de la altura': () => 'En los Andes, el aire se enfría unos 6,5 °C por cada 1 000 m que subes. Por eso los pueblos y pampas más altos hielan antes, y Wayra corrige la temperatura de cada pueblo según su altitud real.',
  'hora de la helada': (q, c) => {
    if (!has(c, 'minima')) return null;
    const ini = c.minima >= 0
      ? `En ${g(c, 'lugar', 'tu pueblo')} no se espera helada esa noche: la mínima será ${n(c.minima, 1)} °C hacia las ${g(c, 'hora_minima')}. `
      : `En ${g(c, 'lugar', 'tu pueblo')} helará: la temperatura más baja llegará hacia las ${g(c, 'hora_minima')}, con ${n(c.minima, 1)} °C (${g(c, 'nivel')}). `;
    return ini + 'El momento más frío suele ser poco antes del amanecer.' + (c.noches ? ` Las próximas noches: ${c.noches}.` : '');
  },
  'mejor hora de cumbre': cumbre,
  'estado de la ruta': rutaEstado,
  'glosario': glosario,
  'IA vs GFS': compara,
  'cómo funciona': comoFunciona,
  'valor actual': (q, c) => {
    const lugar = g(c, 'lugar', g(c, 'punto_alto', 'el lugar')), hora = g(c, 'hora');
    if (/viento/.test(q) && has(c, 'viento_kmh')) return `En ${lugar}, a las ${hora}, el viento sopla a ${n(c.viento_kmh)} km/h.` + (c.viento_kmh > 25 ? ' Es viento fuerte: cuidado con el fuego y en altura.' : '');
    if (/temperatura|calor|fr[ií]o|grados/.test(q) && has(c, 'temperatura')) return `En ${lugar}, a las ${hora}, la temperatura es de ${n(c.temperatura, 1)} °C.`;
    if (/humedad|seco/.test(q) && has(c, 'humedad')) return `En ${lugar}, a las ${hora}, la humedad es de ${n(c.humedad)} %.` + (c.humedad < 35 ? ' El aire está seco.' : '');
    return null;
  },
};
function resumen(q, c) {
  const s = g(c, 'seccion'), lugar = g(c, 'lugar', 'este lugar'), hora = g(c, 'hora'), fecha = g(c, 'fecha');
  if (s === 'quemas') return `En ${lugar}, el ${fecha} a las ${hora}, el índice de incendio es ${n(c.indice)}, nivel ${g(c, 'categoria')}; viento ${n(c.viento_kmh)} km/h y humedad ${n(c.humedad)} %. Veredicto: ${g(c, 'veredicto')}. ${g(c, 'detalle')} En el mapa, verde es peligro bajo y rojo extremo.`;
  if (s === 'heladas') return `La noche del ${fecha}, en ${lugar} se espera una mínima de ${n(c.minima, 1)} °C hacia las ${g(c, 'hora_minima')} (${g(c, 'nivel')}). El pueblo más frío será ${g(c, 'mas_frio')} con ${n(c.minima_mas_frio, 1)} °C. En el mapa, el azul marca dónde hiela.`;
  if (s === 'montana') return (rutaEstado(q, c) || '') + ' ' + (cumbre(q, c) || '');
  if (s === 'compara') return compara(q, c);
  if (s === 'satelite') return `Esta vista pone el pronóstico de Wayra sobre una imagen satelital real. En ${lugar}, a las ${hora}: ${n(c.temperatura, 1)} °C, humedad ${n(c.humedad)} % y viento ${n(c.viento_kmh)} km/h.`;
  if (s === 'inicio') {
    const partes = [`En ${lugar}: ${g(c, 'veredicto')}. ${g(c, 'detalle')}`];
    if (has(c, 'minima')) partes.push(`Esa noche la mínima será ${n(c.minima, 1)} °C hacia las ${g(c, 'hora_minima')} (${g(c, 'nivel')}).`);
    if (has(c, 'estado')) partes.push(`En ${g(c, 'ruta', 'la ruta')}, la condición en la cumbre es "${c.estado}" y la mejor hora es ${g(c, 'mejor_ventana')}.`);
    return partes.join(' ');
  }
  if (s === 'informe') return `El informe resume las próximas 72 horas en ${lugar}: empieza con un resumen y cifras clave, sigue con gráficos de temperatura, humedad, viento e incendio, tablas por día y por noche, dos mapas, recomendaciones y el método. Las franjas grises de los gráficos son la noche.`;
  return comoFunciona();
}
function reglas(p, c) {
  const q = p.toLowerCase();
  for (const nombre of Object.keys(R)) if (R[nombre].test(q)) { const t = F[nombre](q, c); if (t) return [t, nombre]; }
  const t = glosario(q, c); if (t) return [t, 'glosario'];
  return [resumen(q, c), 'resumen de pantalla'];
}
function limpiar(ctx) {
  const out = {};
  for (const [k, v] of Object.entries(ctx || {})) {
    if (!D.CLAVES.includes(k)) continue;
    if (typeof v === 'number') out[k] = Math.round(v * 10) / 10;
    else if (typeof v === 'string') out[k] = v.replace(/[<>{}\[\]`]/g, '').slice(0, 160);
  }
  return out;
}
let uso = [];
function responder(pregunta, contexto) {
  const ahora = Date.now(); uso = uso.filter(t => ahora - t < 600000);
  if (uso.length >= 25) return { respuesta: 'Hiciste muchas preguntas seguidas. Espera unos minutos y vuelve a intentar.', fuente: 'limite', bloqueado: true };
  uso.push(ahora);
  const p = String(pregunta || '').replace(/\s+/g, ' ').trim().slice(0, 400);
  if (!p) return { respuesta: 'Escribe una pregunta sobre lo que ves en pantalla.', fuente: 'validacion', bloqueado: true };
  if (INY.test(p)) return { respuesta: D.FUERA, fuente: 'guardrail', bloqueado: true };
  if (SALUDO.test(p) && p.split(' ').length <= 3) return { respuesta: 'Hola. Soy el asistente de Wayra: te explico en palabras sencillas los mapas, los gráficos y los resultados de esta pantalla. ¿Qué quieres entender?', fuente: 'reglas', proveedor: 'Wayra (reglas)', modelo: 'regla: saludo', bloqueado: false };
  if (!TEMA.test(p) && p.split(' ').length > 2) return { respuesta: D.FUERA, fuente: 'guardrail', bloqueado: true };
  const [t, regla] = reglas(p, limpiar(contexto));
  return { respuesta: t, fuente: 'reglas', proveedor: 'Wayra (reglas)', modelo: `regla: ${regla}`, regla, fallidos: [], bloqueado: false };
}
function informe(d0) {
  const d = {}; for (const [k, v] of Object.entries(d0 || {})) if (D.CLAVES_INF.includes(k)) d[k] = typeof v === 'number' ? Math.round(v * 10) / 10 : String(v).slice(0, 60);
  const p1 = `Durante el periodo del ${g(d, 'periodo')}, en ${g(d, 'lugar', 'el lugar')} (${n(d.altura)} m) la temperatura oscilará entre ${n(d.tmin, 1)} °C y ${n(d.tmax, 1)} °C; el valor más alto se espera el ${g(d, 'dia_tmax')} hacia las ${g(d, 'hora_tmax')}. La humedad bajará hasta ${n(d.hr_min)} % y el viento alcanzará ${n(d.viento_max)} km/h.`;
  const p2 = `El índice de incendio llegará a ${n(d.indice_max)}, nivel ${g(d, 'categoria_max')}, el ${g(d, 'dia_indice_max')}. Hay ${n(d.horas_quema)} horas en las que la quema sería posible con cuidado. ` + ((d.noches_helada || 0) > 0
    ? `Se esperan ${n(d.noches_helada)} noches con helada; la más fría será la del ${g(d, 'noche_mas_fria')}, con ${n(d.minima_noche, 1)} °C.`
    : `No se esperan heladas en el pueblo; la noche más fría será la del ${g(d, 'noche_mas_fria')}, con ${n(d.minima_noche, 1)} °C.`);
  const p3 = 'Se recomienda realizar quemas solo en las ventanas indicadas, con aviso a los vecinos y vigilancia permanente, y proteger cultivos y animales en las noches frías. Este informe es una orientación; ante una emergencia se deben seguir los avisos de SENAMHI, INDECI y las autoridades locales.';
  return { texto: [p1, p2, p3].join('\n\n'), fuente: 'local', proveedor: 'Wayra local', modelo: 'plantillas', fallidos: [] };
}
window.WayraLocal = { responder, informe };
})();
