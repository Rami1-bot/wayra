"""Genera la versión web de Wayra (carpeta docs/) a partir de la versión completa.

La versión web funciona sin servidor en GitHub Pages: usa el pronóstico de la demo ya calculado
y el asistente con reglas en JavaScript. Correr desde la raíz del proyecto, con el venv activo:

    python herramientas/exportar_web.py

Vuelve a generarla cada vez que cambies static/, asistente.py o los modelos.
"""
import json, os, re, shutil, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.join(RAIZ, 'docs')
HERR = os.path.join(RAIZ, 'herramientas')
sys.path.insert(0, RAIZ)
os.chdir(RAIZ)

import pandas as pd  # noqa: E402
import asistente as A  # noqa: E402
import server  # noqa: E402


def exportar_datos():
    destino = os.path.join(DOCS, 'data', 'dia')
    shutil.rmtree(os.path.join(DOCS, 'data'), ignore_errors=True)
    os.makedirs(destino)
    json.dump(server.meta(), open(os.path.join(DOCS, 'data', 'meta.json'), 'w'), separators=(',', ':'))
    d = server.demo_all()
    loc = pd.to_datetime(pd.Series(d['t']), format='%Y%m%d%H') - pd.Timedelta(hours=5)
    n = 0
    for dia in sorted(set(loc.dt.strftime('%Y-%m-%d'))):
        a = (pd.Timestamp(dia) + pd.Timedelta(hours=5)).strftime('%Y%m%d%H')
        b = (pd.Timestamp(dia) + pd.Timedelta(days=1, hours=5)).strftime('%Y%m%d%H')
        k = (d['t'] >= a) & (d['t'] < b)
        j = server.empaquetar(d['P'][k], d['t'][k], d['X'][k], 'demo')
        del j['aviso']
        json.dump(j, open(os.path.join(destino, f'{dia}.json'), 'w'), separators=(',', ':'))
        n += 1
    print(f'  datos: {n} días')


def exportar_asistente():
    datos = dict(ELEMENTOS=A.ELEMENTOS, GLOSARIO=[[p, t] for p, _, t in A.GLOSARIO], REGLAS={n: p for n, p, _ in A.REGLAS},
                 INYECCION=A.INYECCION.pattern, TEMA=A.TEMA.pattern, SALUDO=A.SALUDO.pattern, FUERA=A.FUERA,
                 CLAVES=sorted(A.CLAVES_CONTEXTO), CLAVES_INF=sorted(A.CLAVES_INFORME))
    js = open(os.path.join(HERR, 'asistente_local.plantilla.js'), encoding='utf-8').read()
    open(os.path.join(DOCS, 'asistente_local.js'), 'w', encoding='utf-8').write(js.replace('__DATOS__', json.dumps(datos, ensure_ascii=False)))
    shutil.copy(os.path.join(HERR, 'estatico.js'), os.path.join(DOCS, 'estatico.js'))
    print(f'  asistente: {len(A.REGLAS)} reglas, {len(A.GLOSARIO)} términos')


def exportar_pantalla():
    shutil.rmtree(os.path.join(DOCS, 'vendor'), ignore_errors=True)
    shutil.copytree(os.path.join(RAIZ, 'static', 'vendor'), os.path.join(DOCS, 'vendor'))
    shutil.copy(os.path.join(RAIZ, 'static', 'style.css'), os.path.join(DOCS, 'style.css'))
    app = open(os.path.join(RAIZ, 'static', 'app.js'), encoding='utf-8').read()
    app = app.replace("from '/static/vendor/OrbitControls.js'", "from './vendor/OrbitControls.js'")
    open(os.path.join(DOCS, 'app.js'), 'w', encoding='utf-8').write(app)
    h = open(os.path.join(RAIZ, 'static', 'index.html'), encoding='utf-8').read()
    h = h.replace('href="/static/style.css"', 'href="style.css"')
    h = h.replace('"three": "/static/vendor/three.module.min.js"', '"three": "./vendor/three.module.min.js"')
    h = h.replace('<script src="/static/vendor/deck.min.js" defer></script>',
                  '<script src="asistente_local.js"></script>\n<script src="estatico.js"></script>\n<script src="vendor/deck.min.js" defer></script>')
    h = h.replace('<script type="module" src="/static/app.js"></script>', '<script type="module" src="app.js"></script>')
    h = re.sub(r'(<footer class="foot">)(.*?)(</footer>)',
               r'\1\2 · Versión web con la demo de julio 2024 · <a href="LEEME.html" style="color:var(--terracota)">Documentación</a>\3', h, flags=re.S)
    assert '/static/' not in h and '/static/' not in app, 'quedaron rutas absolutas'
    open(os.path.join(DOCS, 'index.html'), 'w', encoding='utf-8').write(h)
    open(os.path.join(DOCS, '.nojekyll'), 'w').close()
    print('  pantalla: index.html, app.js, style.css, vendor/')


if __name__ == '__main__':
    os.makedirs(DOCS, exist_ok=True)
    print('Generando docs/ …')
    exportar_pantalla(); exportar_asistente(); exportar_datos()
    print('Listo. Publica con Settings → Pages → main / docs')
