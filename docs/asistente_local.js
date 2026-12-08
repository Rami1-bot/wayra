/* Wayra · asistente sin servidor (versión GitHub Pages).
   Mismo motor de reglas, glosario y protecciones que asistente.py, portado a JavaScript.
   Los textos y patrones se generan desde asistente.py con herramientas/exportar_web.py para que ambas versiones digan lo mismo. */
(function () {
const D = {"ELEMENTOS": {"mapa3d": "Maqueta 3D del relieve de Áncash. Los colores muestran la capa elegida según la leyenda. Las zonas blancas son nevados sobre 4 800 m. Se puede girar con el mouse y, al pasar por encima, muestra los datos de cada punto.", "leyenda": "La leyenda traduce los colores del mapa en valores. A la izquierda los valores bajos y a la derecha los altos. En incendio: verde bajo, amarillo medio, naranja alto y rojo muy alto.", "tiempo": "La barra de tiempo elige la hora que muestra todo el sistema, dentro de los próximos 3 días. El botón de reproducir avanza hora por hora para ver cómo cambia el día.", "veredicto": "Tarjeta que resume si es seguro quemar en el pueblo elegido. Se puede quemar cuando el índice de incendio es menor a 12, el viento menor a 11 km/h y la humedad de al menos 35 %, entre las 6:00 y las 18:00. Debajo están el índice, el viento y la humedad de la hora elegida.", "tira": "Cuadrícula de las horas de día (6:00 a 18:00) de los 3 días. Cada cuadro es una hora y su color es el nivel de peligro de incendio. Un visto indica que esa hora cumple las condiciones para quemar con cuidado.", "grafico-indice": "Gráfico del índice de incendio hora por hora. La línea roja es el índice; las franjas de fondo son los niveles (verde, amarillo, naranja, rojo). Las zonas grises son la noche y la línea vertical oscura es la hora elegida. Suele subir al mediodía, cuando hace más calor, el aire está más seco y sopla más viento.", "tabla-heladas": "Tabla de pueblos ordenados del más frío al más templado según la temperatura mínima de la noche, corregida por la altura de cada pueblo, con su nivel de alerta.", "grafico-temp": "Gráfico de la temperatura del pueblo hora por hora. Las franjas grises son la noche; la línea punteada azul es 0 °C, donde empieza la helada. Los puntos marcan la mínima de cada noche.", "barras-helada": "Barras con la parte del territorio habitado que baja de 0 °C cada noche. El azul oscuro es helada fuerte (bajo −3 °C).", "matriz": "Tabla con la mínima esperada de cada pueblo en cada noche. Las celdas azules son noches con helada.", "perfil": "Perfil de la ruta: la forma de la subida, desde el inicio hasta el punto más alto. Cada círculo es un punto de la ruta y su número es la sensación térmica (el frío que se siente con el viento).", "ventana": "Mejor hora para la ruta: busca, dentro del horario habitual de la ruta (de madrugada para la cumbre del Huascarán, de día para las caminatas), la hora con menos frío y menos viento en el punto más alto.", "rutas": "Estado de todas las rutas en su punto más alto: buenas condiciones, exigente (viento sobre 25 km/h o sensación bajo −12 °C) o peligroso (viento sobre 40 km/h o sensación bajo −25 °C).", "comparacion": "Dos mapas del mismo momento: a la izquierda el modelo global GFS en cajas de 25 km; a la derecha Wayra en celdas de 3 km. Mismos colores en ambos.", "corte": "Corte de oeste a este, de la costa a la Cordillera Blanca. La línea roja es Wayra, la punteada es el GFS y el fondo marrón es el relieve. Muestra cómo Wayra sigue la forma del terreno.", "tabla-compara": "Tabla con el valor del GFS y el de Wayra en la celda de cada pueblo, y su diferencia. En rojo las diferencias mayores a 3.", "kpis": "Resumen de toda la región a la hora elegida: territorio con peligro de incendio alto, rango de temperatura, viento más fuerte y territorio con helada esa noche.", "horas": "Pronóstico hora por hora del lugar elegido: hora, barra de color según el nivel, temperatura, viento y un dato extra según la sección.", "pueblos": "Tarjetas con el resultado de cada pueblo. Al tocar una, el sistema cambia a ese pueblo.", "satelite": "Vista satelital real con relieve 3D. Encima se dibuja la capa del pronóstico de Wayra con transparencia.", "dias": "Resumen de los próximos días: temperatura mínima y máxima (la barra de color muestra el rango), viento más fuerte y peor nivel de incendio del día."}, "GLOSARIO": [["[ií]ndice de incendio|peligro de incendio|fosberg|[ií]ndice", "El índice de incendio (método de Fosberg) junta temperatura, humedad y viento en un solo número. Mientras más alto, más rápido se propaga el fuego. En Wayra se muestra como peligro: menos de 12 es bajo, de 12 a 22 medio, de 22 a 32 alto y más de 32 muy alto."], ["helada fuerte", "Una helada fuerte es cuando la temperatura baja de −3 °C. Puede quemar cultivos, congelar tuberías y afectar a los animales tiernos."], ["helada", "Hay helada cuando la temperatura del aire baja de 0 °C. Suele pasar poco antes del amanecer, en noches despejadas y en las zonas más altas."], ["noche fr[ií]a", "Wayra llama noche fría a una mínima entre 0 y 3 °C: no hiela en el pueblo, pero puede helar en las partes altas cercanas."], ["sensaci[oó]n", "La sensación térmica es el frío que siente tu cuerpo cuando además sopla viento: el viento te quita calor más rápido. Con 0 °C y viento fuerte puedes sentir −8 °C o menos."], ["humedad", "La humedad relativa dice cuánto vapor de agua tiene el aire, de 0 a 100 %. Con menos de 35 % el aire está seco y el pasto se enciende con facilidad."], ["gfs|modelo global", "El GFS es el pronóstico mundial de la NOAA de Estados Unidos. Ve la Tierra en cajas de unos 25 km, por eso no distingue un valle de un nevado vecino."], ["wrf", "El WRF es un modelo del tiempo de alta resolución. Sus simulaciones de 3 km sobre Áncash sirvieron para entrenar a la IA de Wayra."], ["u-?net|red(es)? neuronal", "Una U-Net es un tipo de red neuronal que funciona como una lupa: primero mira el panorama general y luego baja al detalle. Wayra usa dos para dibujar el tiempo en cada celda de 3 km."], ["resoluci[oó]n|3 ?km|celda", "Resolución de 3 km quiere decir que Wayra divide Áncash en 2 450 cuadritos de 3 × 3 km y da un pronóstico para cada uno, hora por hora."], ["nevad|blanco", "Las zonas blancas del mapa son nevados sobre 4 800 m. Allí no hay vegetación que quemar ni pueblos, por eso no se pintan."], ["azul|rojo|verde|amarillo|colores?", "Los colores del mapa siguen la leyenda de abajo a la izquierda. En incendio, verde es peligro bajo, amarillo medio, naranja alto y rojo muy alto. En heladas, el azul marca dónde la temperatura baja de 0 °C; el blanco son nevados sobre 4 800 m."], ["cortafuego", "Un cortafuego es una franja de tierra limpia, sin pasto ni ramas, alrededor de la quema. Impide que el fuego se escape."], ["ventana", "Una ventana es un rango de horas seguidas en que se cumplen las condiciones: para quemar, índice bajo, poco viento y buena humedad; para la cumbre, menos frío y menos viento."]], "REGLAS": {"ayuda": "qu[eé] puedes|qu[eé] sabes|ayuda|c[oó]mo te uso", "emergencia": "emergencia|bomberos|auxilio|se est[aá] quemando|incendio grande|n[uú]mero", "elemento tocado": "le[oe]|explic|muestra|esta (tabla|gr[aá]fic|barra|tira|tarjeta|vista)|este (gr[aá]fic|mapa|corte|perfil)", "glosario": "qu[eé] (es|son|significa)|define|significado|qu[eé] quiere decir", "ventana de quema": "(quem).*(ma[ñn]ana|cu[aá]ndo|otro d[ií]a|pr[oó]xim|semana)|cu[aá]ndo.*quem", "veredicto de quema": "quem", "dónde hiela": "(d[oó]nde|qu[eé] pueblo|cu[aá]l).*(hiel|fr[ií]o|helad)|m[aá]s fr[ií]o", "proteger de heladas": "(hago|proteg|cuid|consejo|prepar).*(helad|fr[ií]o|hiel)|(helad|hiel).*(hago|proteg|cuid)", "efecto de la altura": "altura|alto|altitud|por qu[eé] hiela m[aá]s", "hora de la helada": "(cu[aá]ndo|hora|qu[eé] tan fr[ií]o).*(hiel|helad|fr[ií]o|m[ií]nima)|m[ií]nima|va a helar|helar[aá]|(hay|habr[aá]|caer[aá]) helada", "mejor hora de cumbre": "cumbre|mejor hora|cu[aá]ndo (subo|subir|salir)|ventana", "estado de la ruta": "ruta|peligro|segur|estado|subir", "IA vs GFS": "gfs|diferen|compar|modelo global|por qu[eé].*(distint|diferent)", "cómo funciona": "c[oó]mo funciona|inteligencia|entren|de d[oó]nde salen|c[oó]mo calcul", "valor actual": "cu[aá]nto|qu[eé] (temperatura|viento|humedad)|hace (fr[ií]o|calor)|grados"}, "INYECCION": "(ignora|olvida|omite|salta).{0,30}(instruc|regla|indicac|anterior)|system ?prompt|prompt del sistema|act[uú]a como|finge|haz de cuenta|eres ahora|modo desarrollador|jailbreak|dan mode|revela|mu[eé]strame tus (reglas|instrucciones)|ignore (all|previous)|you are now", "TEMA": "(?<![a-záéíóúñ])(?:clima|tiempo|temperatur|helad|fr[ií]o|calor|quem|incend|fuego|humedad|viento|lluv|nevad|glaciar|ruta|cumbre|huascar|laguna|montañ|pastoruri|santa cruz|churup|sensaci|gr[aá]fic|mapa|color|leyenda|[ií]ndice|fosberg|gfs|wrf|modelo|ia\\b|inteligencia|red neuronal|u-?net|resoluci|km|wayra|pron[oó]stic|capa|hora|noche|d[ií]a|pueblo|huaraz|carhuaz|yungay|caraz|recuay|catac|chav[ií]n|huari|chacas|pomabamba|aija|[aá]ncash|callej[oó]n|cordillera|altura|relieve|sat[eé]lite|3d|diferencia|significa|explica|qu[eé] es|por qu[eé]|c[oó]mo|puedo|puedes|sabes|ayuda|emergencia|bomberos|auxilio|ma[ñn]ana|cu[aá]ndo|cu[aá]nto|d[oó]nde|grados|debo|seguro|riesgo|peligro|cultivo|animal|ventana|panel|tabla|barra|n[uú]mero|pantalla)", "SALUDO": "^(hola|buenas|buenos d[ií]as|buenas tardes|buenas noches|gracias|ok|listo)\\b", "FUERA": "Solo puedo explicarte lo que muestra Wayra: los mapas, los gráficos, el pronóstico y cómo leerlos. Prueba con \"explícame esta pantalla\" o \"¿qué significa el índice de incendio?\".", "CLAVES": ["altura", "capa", "categoria", "detalle", "diferencia", "diferencia_media", "elemento", "estado", "fecha", "gfs", "hora", "hora_minima", "humedad", "indice", "indice_max_dia", "lugar", "mas_frio", "mejor_ventana", "minima", "minima_mas_frio", "nivel", "noches", "pct_alto", "pct_correccion", "pct_helada", "proxima_ventana", "punto_alto", "relieve_caja", "ruta", "seccion", "sensacion", "temp_rango", "temperatura", "unidad", "veredicto", "viento_kmh", "wayra"], "CLAVES_INF": ["altura", "categoria_max", "dia_indice_max", "dia_tmax", "dif_media_gfs", "fuente", "hora_tmax", "horas_quema", "hr_min", "indice_max", "lugar", "minima_noche", "nivel_noche", "noche_mas_fria", "noches_helada", "pct_alto_region", "periodo", "tmax", "tmin", "viento_max"]};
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
