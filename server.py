"""Wayra · servidor: corre los modelos y entrega el pronóstico a 3 km a la pantalla."""
import os, time, threading

# Claves desde el archivo .env (junto a este archivo), si existe. No reemplaza variables ya definidas.
_env = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.env')
if os.path.exists(_env):
    for _l in open(_env, encoding='utf-8'):
        _l = _l.strip()
        if _l and not _l.startswith('#') and '=' in _l:
            _k, _v = _l.split('=', 1)
            os.environ.setdefault(_k.strip(), _v.strip().strip('"').strip("'"))
import numpy as np, pandas as pd
from fastapi import FastAPI, Request
from pydantic import BaseModel
import asistente
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
import motor as M

app = FastAPI(title='Wayra')
app.add_middleware(GZipMiddleware, minimum_size=1000)
_demo = {}; _vivo = {'t': 0, 'data': None}; _lock = threading.Lock()

def demo_all():
    if not _demo:
        z = np.load(f'{M.MOD}/demo_pred.npz'); X, t = M.gfs_demo()
        _demo.update(P=M.suavizar_arranque(z['P'].astype(np.float32), z['times'].astype(str)), t=z['times'].astype(str), X=X)
    return _demo

def empaquetar(P, t, X, fuente, aviso=None):
    loc = pd.to_datetime(pd.Series(t), format='%Y%m%d%H') - pd.Timedelta(hours=5)
    ws = np.hypot(X[..., 2], X[..., 3])
    return dict(fuente=fuente, aviso=aviso, n=len(t), times=[x.strftime('%Y-%m-%dT%H:00') for x in loc],
                T=np.round((P[..., 1] - 273.15) * 10).astype(int).ravel().tolist(),
                RH=np.round(P[..., 0]).astype(int).ravel().tolist(),
                U=np.round(P[..., 2] * 10).astype(int).ravel().tolist(),
                V=np.round(P[..., 3] * 10).astype(int).ravel().tolist(),
                gfs=dict(T=np.round((X[..., 1] - 273.15) * 10).astype(int).ravel().tolist(),
                         RH=np.round(X[..., 0]).astype(int).ravel().tolist(),
                         WS=np.round(ws * 10).astype(int).ravel().tolist()))

def demo_ventana(inicio):
    d = demo_all(); a = (pd.Timestamp(inicio) + pd.Timedelta(hours=5)).strftime('%Y%m%d%H')
    b = (pd.Timestamp(inicio) + pd.Timedelta(days=3, hours=5)).strftime('%Y%m%d%H')
    m = (d['t'] >= a) & (d['t'] < b)
    return d['P'][m], d['t'][m], d['X'][m]

@app.get('/api/meta')
def meta():
    d = demo_all()
    dias = sorted({pd.Timestamp(x[:8]).strftime('%Y-%m-%d') for x in d['t']})[1:-2]
    return dict(dem=np.round(M.DEM).astype(int).ravel().tolist(), lats=M.WLAT.round(4).tolist(), lons=M.WLON.round(4).tolist(),
                glats=M.GLAT.tolist(), glons=M.GLON.tolist(), dias_demo=dias)

@app.get('/api/pronostico')
def pronostico(fuente: str = 'demo', inicio: str = '2024-07-21'):
    if fuente == 'vivo':
        with _lock:
            if _vivo['data'] is None or time.time() - _vivo['t'] > 3 * 3600:
                try:
                    X, t = M.gfs_open_meteo(3)
                    now = pd.Timestamp.now('UTC').tz_localize(None) - pd.Timedelta(hours=5)
                    idx = np.where(t >= (now.normalize() + pd.Timedelta(hours=5)).strftime('%Y%m%d%H'))[0][:72]
                    P = M.suavizar_arranque(M.downscale(X, t, idx), t[idx])
                    _vivo.update(t=time.time(), data=empaquetar(P, t[idx], X[idx], 'vivo'))
                except Exception as e:
                    print('[Wayra] Falló el modo En vivo:', repr(e), flush=True)
                    P, t, X = demo_ventana('2024-07-21')
                    return empaquetar(P, t, X, 'demo', f'No se pudo descargar el pronóstico en vivo ({type(e).__name__}). Mostrando la demo de julio 2024.')
            return _vivo['data']
    P, t, X = demo_ventana(inicio)
    return empaquetar(P, t, X, 'demo')

class Pregunta(BaseModel):
    pregunta: str = ''
    contexto: dict = {}

@app.post('/api/asistente')
def preguntar(q: Pregunta, request: Request):
    return asistente.responder(q.pregunta, q.contexto, request.client.host if request.client else '?')

@app.get('/api/asistente/estado')
def estado_ia():
    return asistente.estado()

class PedidoInforme(BaseModel):
    datos: dict = {}

@app.post('/api/informe')
def informe(q: PedidoInforme, request: Request):
    return asistente.informe(q.datos, request.client.host if request.client else '?')

app.mount('/static', StaticFiles(directory='static'), name='static')

@app.get('/')
def index():
    return FileResponse('static/index.html')
