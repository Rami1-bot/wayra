"""Motor de Wayra: GFS (27 km) → tus modelos (U-Net B3 + viento W + H0) → clima a 3 km en Áncash."""
import math, os, datetime as dt
import numpy as np, pandas as pd, torch, torch.nn as nn, torch.nn.functional as F

AQUI = os.path.dirname(os.path.abspath(__file__))
MOD = os.path.join(AQUI, 'modelos')
VARS = ['RH', 'T', 'U', 'V']
LAGS = [-6, -4, -3, -2, -1, 0, 1, 2, 3, 4, 6]
CAL = np.array([0.9, -0.2, 0.0, 0.0], np.float32)          # calibración medida en el leaderboard
H0_PESO = np.array([0.35, 0.85, 0.90, 0.90], np.float32)    # peso del modelo de las 00 UTC
torch.set_num_threads(max(1, os.cpu_count() or 1))

EX = np.load(os.path.join(MOD, 'extras.npz'))
DEM, WLAT, WLON, GLAT, GLON = EX['dem'], EX['wrf_lats'], EX['wrf_lons'], EX['gfs_lats'], EX['gfs_lons']

# ----------------------------------------------------------------- arquitectura (igual que en Kaggle)
class ResBlock(nn.Module):
    def __init__(s, cin, cout, tdim, p):
        super().__init__()
        s.n1, s.c1 = nn.GroupNorm(8, cin), nn.Conv2d(cin, cout, 3, padding=1)
        s.n2, s.c2 = nn.GroupNorm(8, cout), nn.Conv2d(cout, cout, 3, padding=1)
        s.film, s.drop = nn.Linear(tdim, 2 * cout), nn.Dropout2d(p)
        s.skip = nn.Conv2d(cin, cout, 1) if cin != cout else nn.Identity()
    def forward(s, x, e):
        h = s.c1(F.gelu(s.n1(x)))
        a, b = s.film(e)[..., None, None].chunk(2, 1)
        h = s.c2(s.drop(F.gelu(s.n2(h * (1 + a) + b))))
        return h + s.skip(x)

class Attn(nn.Module):
    def __init__(s, c):
        super().__init__(); s.n = nn.GroupNorm(8, c); s.a = nn.MultiheadAttention(c, 4, batch_first=True)
    def forward(s, x):
        B, C, H, W = x.shape
        q = s.n(x).flatten(2).transpose(1, 2)
        return x + s.a(q, q, q, need_weights=False)[0].transpose(1, 2).reshape(B, C, H, W)

class Net(nn.Module):
    def __init__(s, nl, nphys, nstatic, grid, nout, base=64, tdim=128):
        super().__init__()
        C = [base, base * 2, base * 4, base * 4]
        s.grid = grid
        s.temb = nn.Sequential(nn.Linear(4, tdim), nn.GELU(), nn.Linear(tdim, tdim))
        s.coarse = nn.Sequential(nn.Conv2d(4 * nl + 4, 64, 3, padding=1), nn.GELU(),
                                 nn.Conv2d(64, 64, 3, padding=1), nn.GELU(), nn.Conv2d(64, 64, 3, padding=1), nn.GELU())
        s.learned = nn.Parameter(torch.zeros(1, 8, 70, 35))
        s.stem = nn.Conv2d(4 * nl + nphys * nl + 64 + nstatic + 8 + 4, C[0], 3, padding=1)
        s.down = nn.ModuleList(); s.pool = nn.ModuleList()
        for i in range(4):
            s.down.append(nn.ModuleList([ResBlock(C[i - 1] if i else C[0], C[i], tdim, 0), ResBlock(C[i], C[i], tdim, 0)]))
            if i < 3: s.pool.append(nn.Conv2d(C[i], C[i], 3, stride=2, padding=1))
        s.attn = Attn(C[3])
        s.up = nn.ModuleList([nn.ModuleList([ResBlock(C[i + 1] + C[i], C[i], tdim, 0), ResBlock(C[i], C[i], tdim, 0)]) for i in (2, 1, 0)])
        s.head = nn.Sequential(nn.GroupNorm(8, C[0]), nn.GELU(), nn.Conv2d(C[0], nout, 1))
    def forward(s, up, co, clim, h, static):
        B = up.shape[0]; ang = 2 * math.pi * h / 24
        tf = torch.stack([torch.sin(ang), torch.cos(ang), torch.sin(2 * ang), torch.cos(2 * ang)], 1)
        e = s.temb(tf)
        c = s.coarse(torch.cat([co, tf[..., None, None].expand(-1, -1, 17, 13)], 1))
        c = F.grid_sample(c, s.grid.expand(B, -1, -1, -1), align_corners=True)
        x = torch.cat([up, c, static.expand(B, -1, -1, -1), s.learned.expand(B, -1, -1, -1), clim], 1)
        x = s.stem(F.pad(x, (0, 5, 0, 2), mode='replicate')); skips = []
        for i, (b1, b2) in enumerate(s.down):
            x = b2(b1(x, e), e)
            if i < 3: skips.append(x); x = s.pool[i](x)
        x = s.attn(x)
        for (b1, b2), sk in zip(s.up, reversed(skips)):
            x = F.interpolate(x, size=sk.shape[-2:], mode='bilinear', align_corners=False)
            x = b2(b1(torch.cat([x, sk], 1), e), e)
        return s.head(x)[:, :, :70, :35]

# ----------------------------------------------------------------- features
def lag_index(times):
    ts = pd.to_datetime(pd.Series(times), format='%Y%m%d%H'); pos = {k: i for i, k in enumerate(ts)}
    idx = np.empty((len(ts), len(LAGS)), np.int64)
    for i, k in enumerate(ts):
        for j, l in enumerate(LAGS):
            m = l
            while m != 0 and (k + pd.Timedelta(hours=m)) not in pos: m += -1 if m > 0 else 1
            idx[i, j] = pos[k + pd.Timedelta(hours=m)] if m != 0 else i
    return idx

def _phys(raw, kind):
    """Features físicas a 3 km. raw: (N,4,70,35) en unidades físicas."""
    dem = torch.tensor(DEM); dem_s = torch.tensor(EX['dem_s9'])
    t_adj = raw[:, 1] - 0.0065 * (dem - dem_s)
    wspd = torch.hypot(raw[:, 2], raw[:, 3])
    if kind == 'B3':
        up = raw[:, 2] * torch.tensor(EX['dz_x']) + raw[:, 3] * torch.tensor(EX['dz_y'])
        return torch.stack([t_adj, up, wspd], 1)
    feats = [t_adj, wspd, raw[:, 4]]                                   # raw[:,4] = dT/dt
    for sc in ('3', '9'):
        ex, ey, mag = (torch.tensor(EX[f'{k}{sc}']) for k in ('ex', 'ey', 'mag'))
        upc = raw[:, 2] * ex + raw[:, 3] * ey
        feats += [upc, -raw[:, 2] * ey + raw[:, 3] * ex, upc * mag * 100]
    return torch.stack(feats, 1)

class Modelo:
    def __init__(s, kind):
        s.kind = kind
        s.pp = torch.load(os.path.join(MOD, f'preproc{kind}.pt'), map_location='cpu', weights_only=False)
        sd = torch.load(os.path.join(MOD, f'unet{kind}_seed0.pt'), map_location='cpu', weights_only=False)
        s.nout = sd['head.2.weight'].shape[0]; base = sd['head.2.weight'].shape[1]
        s.nphys = 3 if kind == 'B3' else 9
        s.net = Net(len(LAGS), s.nphys, 9, s.pp['grid'].float(), s.nout, base).eval()
        s.net.load_state_dict(sd)
        s.pm, s.ps = torch.tensor(EX[f'phys_mu_{kind}']), torch.tensor(EX[f'phys_sd_{kind}'])

    @torch.no_grad()
    def predict(s, X, times, idx=None, bs=24):
        """X: (N,17,13,4) GFS [RH %, T K, U m/s, V m/s] (fila 0 = norte). Devuelve (n,70,35,4) en unidades físicas."""
        mu, sd = s.pp['mu_x'], s.pp['sd_x']
        XN = torch.tensor((X - mu) / sd, dtype=torch.float32).permute(0, 3, 1, 2)
        g = s.pp['grid'].float()
        UP = torch.cat([F.grid_sample(XN[i:i + 256], g.expand(len(XN[i:i + 256]), -1, -1, -1), mode='bicubic', align_corners=True)
                        for i in range(0, len(XN), 256)])
        raw = UP * torch.tensor(sd)[None, :, None, None] + torch.tensor(mu)[None, :, None, None]
        if s.kind == 'W':
            pm = lag_index_pm(times)
            raw = torch.cat([raw, (raw[pm[:, 1], 1] - raw[pm[:, 0], 1])[:, None]], 1)
        PH = (_phys(raw, s.kind) - s.pm) / s.ps
        LI = torch.tensor(lag_index(times)); H = torch.tensor([int(t[-2:]) for t in times])
        idx = np.arange(len(X)) if idx is None else np.asarray(idx)
        clim, MU, SD = s.pp['clim'], s.pp['mu_y'], s.pp['sd_y']
        out = []
        for i in range(0, len(idx), bs):
            b = torch.as_tensor(idx[i:i + bs]); li = LI[b]; B = len(b); nl = li.shape[1]
            up = torch.cat([UP[li].reshape(B, nl * 4, 70, 35), PH[li].reshape(B, nl * s.nphys, 70, 35)], 1)
            co = XN[li].reshape(B, nl * 4, 17, 13); h = H[b]
            cl = (clim[h] - MU) / SD
            o = s.net(up, co, cl, h.float(), s.pp['static'])
            if s.nout == 4: p = MU + o * SD
            else: p = MU[:, 2:] + o * SD[:, 2:]
            out.append(p.permute(0, 2, 3, 1).numpy())
        return np.concatenate(out)

def lag_index_pm(times):
    ts = pd.to_datetime(pd.Series(times), format='%Y%m%d%H'); pos = {k: i for i, k in enumerate(ts)}
    idx = np.empty((len(ts), 2), np.int64)
    for i, k in enumerate(ts):
        for j, l in enumerate([-1, 1]):
            m = l
            while m != 0 and (k + pd.Timedelta(hours=m)) not in pos: m += -1 if m > 0 else 1
            idx[i, j] = pos[k + pd.Timedelta(hours=m)] if m != 0 else i
    return idx

def h0_predict(X):
    """Modelo de las 00 UTC: ridge por píxel sobre el GFS interpolado (bilineal)."""
    Xt = torch.tensor(X, dtype=torch.float32).permute(0, 3, 1, 2)
    g = torch.tensor(EX['grid'])
    UB = F.grid_sample(Xt, g.expand(len(Xt), -1, -1, -1), mode='bilinear', align_corners=True).permute(0, 2, 3, 1).numpy()
    Z = (UB.reshape(len(X), -1, 4) - EX['h0_mu']) / EX['h0_sd']
    return (np.einsum('npf,pfk->npk', Z, EX['h0_W']) + EX['h0_ym']).reshape(len(X), 70, 35, 4)

_MODELOS = {}
def modelos():
    if not _MODELOS: _MODELOS['B3'], _MODELOS['W'] = Modelo('B3'), Modelo('W')
    return _MODELOS

def downscale(X, times, idx=None):
    """Pronóstico final a 3 km (n,70,35,4): B3 para RH y T, B3+W para el viento, H0 a las 00 UTC y calibración."""
    idx = np.arange(len(X)) if idx is None else np.asarray(idx)
    m = modelos()
    P = m['B3'].predict(X, times, idx)
    P[..., 2:] = 0.5 * P[..., 2:] + 0.5 * m['W'].predict(X, times, idx)
    h = np.array([int(times[i][-2:]) for i in idx]); m0 = h == 0
    if m0.any():
        H = h0_predict(X[idx][m0]); P[m0] = H0_PESO * H + (1 - H0_PESO) * P[m0]
    P = P + CAL; P[..., 0] = P[..., 0].clip(1, 100)
    return P.astype(np.float32)

def gfs_interp(X):
    """GFS original llevado a la grilla de 3 km (para comparar 27 km vs 3 km)."""
    Xt = torch.tensor(X, dtype=torch.float32).permute(0, 3, 1, 2); g = torch.tensor(EX['grid'])
    return F.grid_sample(Xt, g.expand(len(Xt), -1, -1, -1), mode='nearest', align_corners=True).permute(0, 2, 3, 1).numpy()

# ----------------------------------------------------------------- datos de entrada
def gfs_open_meteo(dias=3):
    """Pronóstico GFS real (Open-Meteo) para los 221 puntos de la grilla 17×13.
    elevation=nan y cell_selection=nearest: valores crudos de la celda GFS más cercana, sin el ajuste
    por altura de Open-Meteo, igual que el GFS con el que se entrenaron los modelos."""
    import requests
    LA, LO = np.meshgrid(GLAT, GLON, indexing='ij')
    n = LA.size
    r = requests.get('https://api.open-meteo.com/v1/gfs', timeout=60, params=dict(
        latitude=','.join(f'{v:.2f}' for v in LA.ravel()), longitude=','.join(f'{v:.2f}' for v in LO.ravel()),
        elevation=','.join(['nan'] * n), cell_selection='nearest',
        hourly='relative_humidity_2m,temperature_2m,wind_speed_10m,wind_direction_10m',
        wind_speed_unit='ms', temperature_unit='celsius', timezone='GMT', past_days=1, forecast_days=dias + 1))
    if r.status_code != 200:
        raise RuntimeError(f'Open-Meteo respondió {r.status_code}: {r.text[:200]}')
    js = r.json(); js = js if isinstance(js, list) else [js]
    if len(js) != n:
        raise RuntimeError(f'Open-Meteo devolvió {len(js)} puntos en vez de {n}')
    times = pd.to_datetime(js[0]['hourly']['time']).strftime('%Y%m%d%H').values
    f = lambda v: np.array([np.nan if x is None else x for x in v], np.float64)
    X = np.full((len(times), 17, 13, 4), np.nan, np.float32)
    for k, p in enumerate(js):
        i, j = divmod(k, 13); hh = p['hourly']
        ws, wd = f(hh['wind_speed_10m']), np.radians(f(hh['wind_direction_10m']))
        X[:, i, j, 0] = f(hh['relative_humidity_2m'])
        X[:, i, j, 1] = f(hh['temperature_2m']) + 273.15
        X[:, i, j, 2] = -ws * np.sin(wd)
        X[:, i, j, 3] = -ws * np.cos(wd)
    ok = np.isfinite(X).all((1, 2, 3))
    if ok.sum() < 24:
        raise RuntimeError('Open-Meteo devolvió muy pocas horas completas')
    return X[ok], times[ok]

def gfs_demo():
    """Datos reales de julio–agosto 2024 (test de la competencia), para la demo sin internet."""
    return EX['demo_X'].astype(np.float32), EX['demo_times'].astype(str)

# ----------------------------------------------------------------- productos
def ffwi(T_K, RH, U, V):
    """Índice de peligro de incendio de Fosberg (0-100) con T, humedad y viento."""
    Tf = (T_K - 273.15) * 9 / 5 + 32; H = np.clip(RH, 0, 100); w = np.hypot(U, V) * 2.23694
    m = np.where(H < 10, 0.03229 + 0.281073 * H - 0.000578 * H * Tf,
        np.where(H < 50, 2.22749 + 0.160107 * H - 0.01478 * Tf, 21.0606 + 0.005565 * H ** 2 - 0.00035 * H * Tf - 0.483199 * H))
    r = m / 30; eta = 1 - 2 * r + 1.5 * r ** 2 - 0.5 * r ** 3
    return np.clip(eta * np.sqrt(1 + w ** 2) / 0.3002, 0, 100)

def sensacion(T_C, ws_ms):
    v = ws_ms * 3.6
    wc = 13.12 + 0.6215 * T_C - 11.37 * v ** 0.16 + 0.3965 * T_C * v ** 0.16
    return np.where((T_C <= 10) & (v >= 4.8), wc, T_C)

def celda(lat, lon):
    return int(np.abs(WLAT - lat).argmin()), int(np.abs(WLON - lon).argmin())

def suavizar_arranque(P, t):
    """El WRF se reinicia a las 00 UTC (19:00 en Lima): en esa hora el viento simulado cae casi a cero.
    Para el usuario reemplazamos 00 y 01 UTC por la transición suave entre las 23 y las 02 UTC."""
    P = P.copy(); ts = pd.to_datetime(pd.Series(t), format='%Y%m%d%H'); pos = {k: i for i, k in enumerate(ts)}
    for i, k in enumerate(ts):
        if k.hour in (0, 1):
            a, b = pos.get(k.normalize() - pd.Timedelta(hours=1)), pos.get(k.normalize() + pd.Timedelta(hours=2))
            if a is not None and b is not None:
                w = (k.hour + 1) / 3; P[i] = (1 - w) * P[a] + w * P[b]
    return P
