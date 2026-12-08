---
title: Wayra
colorFrom: yellow
colorTo: red
sdk: docker
app_port: 7860
pinned: false
---

<p align="center"><img src="docs/quemas.jpg" alt="Wayra" width="100%"></p>

<h1 align="center">Wayra</h1>
<p align="center"><b>El tiempo de cada quebrada de Áncash.</b><br>
Pronóstico GFS afinado con IA de 25 km a 3 km · Hackathon IA PUCP 2026</p>

<p align="center">
<b>3 km</b> de resolución &nbsp;·&nbsp; <b>72 h</b> hora por hora &nbsp;·&nbsp; <b>2 450</b> celdas &nbsp;·&nbsp; <b>0,50966</b> en Kaggle
</p>

> La documentación completa y visual está en **LEEME.html**: ábrela en el navegador.

---

## Qué hace

| | Sección | Para qué sirve |
|---|---|---|
| 01 | **Quemas** | Si se puede quemar hoy y en qué horario (índice de Fosberg, viento y humedad) |
| 02 | **Heladas** | Dónde y a qué hora helará, corregido por la altitud de cada pueblo |
| 03 | **Montaña** | Rutas de la Cordillera Blanca en 3D y la mejor hora para la cumbre |
| 04 | **Satélite 3D** | El pronóstico sobre imagen satelital real |
| 05 | **IA vs GFS** | El mismo instante a 25 km y a 3 km |
| 06 | **Informes** | Documento formal con gráficos, tablas, mapas y recomendaciones, en PDF |
| 07 | **Asistente** | Explica cada gráfico en palabras sencillas: Grok → Gemini → reglas |

<p align="center"><img src="docs/compara.jpg" alt="Modelo global a 25 km frente a Wayra a 3 km" width="90%"></p>

## Correr en tu computadora

Requiere **Python 3.11 o 3.12**.

```powershell
# Windows (PowerShell)
py -3.11 -m venv venv
venv\Scripts\Activate.ps1
pip install torch==2.5.1 --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements.txt
uvicorn server:app --port 7860
```

```bash
# Mac / Linux
python3.11 -m venv venv && source venv/bin/activate
pip install torch==2.5.1 --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements.txt
uvicorn server:app --port 7860
```

Abre **http://localhost:7860**.

## Claves de IA (opcional)

Copia `.env.ejemplo` como `.env` y pega tus claves:

```
XAI_API_KEY=tu_clave_de_grok
GEMINI_API_KEY=tu_clave_de_gemini
```

En Hugging Face van en **Settings → Variables and secrets**. Sin claves, el asistente responde con su motor de reglas.

## Publicar en Hugging Face Spaces

1. Crea un Space con SDK **Docker**.
2. Sube la carpeta, excepto `venv` y `.env` (los modelos pesan ~160 MB: desde la web o con `git lfs`).
3. Agrega los secretos `XAI_API_KEY` y `GEMINI_API_KEY`.

> La tabla al inicio de este archivo es la configuración del Space. Hugging Face la oculta; no la borres.

## Estructura

```
wayra/
├─ server.py       API FastAPI; lee las claves de .env
├─ motor.py        modelos U-Net, descarga del GFS, índices
├─ asistente.py    Grok, Gemini, motor de reglas y protecciones
├─ modelos/        pesos de las redes y datos de la demo
├─ static/         pantalla (HTML, CSS, JS, Three.js, deck.gl)
├─ docs/           capturas
└─ LEEME.html      documentación completa
```

---
<p align="center"><sub>Wayra es una orientación basada en un pronóstico. Ante emergencias, siga los avisos de SENAMHI, INDECI y las autoridades locales.</sub></p>
