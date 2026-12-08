<p align="center"><img src="docs/img/inicio.jpg" alt="Wayra" width="100%"></p>

<h1 align="center">Wayra</h1>
<p align="center"><b>El tiempo de cada quebrada de Áncash.</b><br>
Pronóstico GFS afinado con IA de 25 km a 3 km · Hackathon IA PUCP 2026</p>

<p align="center">
<a href="https://rami1-bot.github.io/wayra/"><b>Probar la demo web</b></a> &nbsp;·&nbsp;
<a href="https://rami1-bot.github.io/wayra/LEEME.html"><b>Documentación</b></a>
</p>

<p align="center">
<b>3 km</b> de resolución &nbsp;·&nbsp; <b>72 h</b> hora por hora &nbsp;·&nbsp; <b>2 450</b> celdas &nbsp;·&nbsp; <b>0,50966</b> en Kaggle
</p>

---

## Qué hace

Los pronósticos globales ven los Andes en cuadros de 25 km: un valle y un nevado reciben el mismo valor.
Wayra toma el pronóstico **GFS de hoy**, lo afina con redes neuronales U-Net entrenadas con simulaciones WRF de 3 km
y lo convierte en respuestas para la gente de Áncash.

| | Sección | Para qué sirve |
|---|---|---|
| 01 | **Inicio** | Tres respuestas con semáforo para tu pueblo: ¿puedo quemar?, ¿va a helar?, ¿puedo subir a la montaña? |
| 02 | **Quemas** | Si se puede quemar y en qué horario (índice de Fosberg, viento y humedad) |
| 03 | **Heladas** | Dónde y a qué hora helará, corregido por la altitud de cada pueblo |
| 04 | **Montaña** | Cinco rutas de la Cordillera Blanca en 3D y la mejor hora para cada una |
| 05 | **Satélite 3D** | El pronóstico sobre imagen satelital real |
| 06 | **IA vs GFS** | El mismo instante a 25 km y a 3 km |
| 07 | **Informes** | Documento formal con gráficos, tablas y recomendaciones, en PDF |
| 08 | **Asistente** | Explica cada gráfico en palabras sencillas: Grok → Gemini → reglas |

Pensado para el celular: pueblo recordado o por ubicación, botones Hoy · Mañana · Pasado y lectura en voz alta.

<p align="center"><img src="docs/img/celular.jpg" alt="Wayra en el celular" width="62%"></p>

## Correr con el pronóstico de hoy

Requiere **Python 3.10, 3.11 o 3.12** e internet.

```powershell
# Windows (PowerShell), desde la carpeta del proyecto
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install torch==2.5.1 --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements.txt
uvicorn server:app --port 7860
```

```bash
# Mac / Linux
python3 -m venv venv && source venv/bin/activate
pip install torch==2.5.1 --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements.txt
uvicorn server:app --port 7860
```

Abre **http://localhost:7860** y toca **En vivo**: Wayra descarga el GFS de hoy de Open-Meteo, lo afina a 3 km
y muestra las próximas 72 horas. Si no hay conexión, vuelve a la demo de julio 2024 y lo avisa.

> Los modelos (`modelos/`, ~160 MB) se descargan con Git LFS al clonar: `git lfs install` antes de `git clone`.

## Asistente con IA (opcional)

Copia `.env.ejemplo` como `.env` y pega tus claves:

```
XAI_API_KEY=tu_clave_de_grok
GEMINI_API_KEY=tu_clave_de_gemini
```

Responde Grok; si falla o tarda, Gemini; si ninguno responde, un motor de reglas propio. Cada respuesta dice quién respondió.
Tiene protecciones: solo habla de Wayra, bloquea intentos de manipulación y no inventa cifras.

## Dos versiones

| | Versión con servidor (raíz) | Versión web (`docs/`) |
|---|---|---|
| Dónde corre | Tu computadora o un servidor con Python | GitHub Pages, en el navegador |
| Pronóstico | **En vivo** (hoy) y demo | Demo de julio 2024 ya calculada |
| Asistente | Grok → Gemini → reglas | Reglas |
| Todo lo demás | Igual | Igual |

La versión web se genera desde la completa con `python herramientas/exportar_web.py`
y se publica con Settings → Pages → `main` / `/docs`.

## Estructura

```
wayra/
├─ server.py         API FastAPI; lee las claves de .env
├─ motor.py          modelos U-Net, descarga del GFS en vivo, índices
├─ asistente.py      Grok, Gemini, motor de reglas y protecciones
├─ modelos/          pesos de las redes y datos de la demo (Git LFS)
├─ static/           pantalla: HTML, CSS, JS, Three.js y deck.gl
├─ docs/             versión web (GitHub Pages), documentación e imágenes
├─ herramientas/     genera docs/ desde la versión completa
├─ Dockerfile        para desplegar en cualquier servicio con Docker
└─ .env.ejemplo      plantilla de claves
```

---
<p align="center"><sub>Wayra es una orientación basada en un pronóstico. Ante emergencias, siga los avisos de SENAMHI, INDECI y las autoridades locales.</sub></p>
