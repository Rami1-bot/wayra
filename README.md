<h1 align="center">🌬️ Wayra</h1>

<p align="center"><i><b>El tiempo de cada quebrada de Áncash.</b><br>Pronóstico GFS afinado con IA: de 25 km a 3 km para la gente de los Andes.</i></p>

<p align="center">
  <img src="https://img.shields.io/badge/HACKATHON_IA-PUCP_%C2%B7_2026-1a237e?style=for-the-badge&labelColor=555555" alt="HACKATHON IA PUCP · 2026">
  <img src="https://img.shields.io/badge/PROYECTO-WAYRA_%C2%B7_%C3%81NCASH-2e7d32?style=for-the-badge&labelColor=555555" alt="PROYECTO WAYRA · ÁNCASH">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/GFS-25_KM_%E2%86%92_3_KM-0097a7?style=for-the-badge&labelColor=555555" alt="GFS 25 KM → 3 KM">
  <img src="https://img.shields.io/badge/IA-U--NET_%2B_WRF-3949ab?style=for-the-badge&labelColor=555555" alt="IA U-NET + WRF">
  <img src="https://img.shields.io/badge/PRON%C3%93STICO-72_H-0288d1?style=for-the-badge&labelColor=555555" alt="PRONÓSTICO 72 H">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/QUEMAS-%C3%8DNDICE_FOSBERG-e65100?style=for-the-badge&labelColor=555555" alt="QUEMAS">
  <img src="https://img.shields.io/badge/HELADAS-POR_ALTITUD-4dd0e1?style=for-the-badge&labelColor=555555" alt="HELADAS">
  <img src="https://img.shields.io/badge/MONTA%C3%91A-5_RUTAS_EN_3D-558b2f?style=for-the-badge&labelColor=555555" alt="MONTAÑA">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/PYTHON-3.10%2B-3776ab?style=for-the-badge&labelColor=555555&logo=python&logoColor=white" alt="PYTHON 3.10+">
  <img src="https://img.shields.io/badge/PYTORCH-2.5.1-ee4c2c?style=for-the-badge&labelColor=555555&logo=pytorch&logoColor=white" alt="PYTORCH 2.5.1">
  <img src="https://img.shields.io/badge/FASTAPI-API-009688?style=for-the-badge&labelColor=555555&logo=fastapi&logoColor=white" alt="FASTAPI API">
  <img src="https://img.shields.io/badge/DOCKER-LISTO-2496ed?style=for-the-badge&labelColor=555555&logo=docker&logoColor=white" alt="DOCKER LISTO">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/KAGGLE-0%2C50966-20beff?style=for-the-badge&labelColor=555555&logo=kaggle&logoColor=white" alt="KAGGLE 0,50966">
  <a href="https://rami1-bot.github.io/wayra/"><img src="https://img.shields.io/badge/DEMO-PROBAR_EN_VIVO-e65100?style=for-the-badge&labelColor=555555" alt="DEMO PROBAR EN VIVO"></a>
  <a href="https://rami1-bot.github.io/wayra/LEEME.html"><img src="https://img.shields.io/badge/DOCS-LEEME-546e7a?style=for-the-badge&labelColor=555555" alt="DOCS LEEME"></a>
</p>

<table align="center">
  <tr>
    <td align="center"><h2>3 km</h2>resolución</td>
    <td align="center"><h2>72 h</h2>hora por hora</td>
    <td align="center"><h2>2 450</h2>celdas</td>
    <td align="center"><h2>0,50966</h2>puntaje en Kaggle</td>
  </tr>
</table>

<p align="center">
  <a href="#qué-hace">Qué hace</a> ·
  <a href="#cómo-funciona">Cómo funciona</a> ·
  <a href="#secciones">Secciones</a> ·
  <a href="#instalación">Instalación</a> ·
  <a href="#asistente-con-ia">Asistente</a> ·
  <a href="#estructura">Estructura</a>
</p>

<p align="center">
  <img src="docs/img/inicio.jpg" alt="Wayra: pronóstico del tiempo para Áncash" width="100%">
</p>

---

## Qué hace

Los pronósticos globales ven los Andes en cuadros de 25 km: **un valle y un nevado reciben el mismo valor.**
Wayra toma el pronóstico **GFS de hoy**, lo afina con redes neuronales **U-Net** entrenadas con simulaciones **WRF** de 3 km
y lo convierte en respuestas concretas para la gente de Áncash.

<p align="center">
  <img src="docs/img/resolucion.svg" alt="Comparación entre GFS de 25 km y Wayra de 3 km" width="100%">
</p>

## Cómo funciona

```mermaid
flowchart LR
    A["☁️ GFS de hoy<br/>Open-Meteo · 25 km"] --> B["🧠 U-Net<br/>entrenada con WRF"]
    B --> C["🗺️ Pronóstico a 3 km<br/>72 h · 2 450 celdas"]
    C --> D["🔥 Quemas<br/>índice de Fosberg"]
    C --> E["❄️ Heladas<br/>corregidas por altitud"]
    C --> F["🏔️ Montaña<br/>5 rutas en 3D"]
    D --> G["🚦 Semáforo por pueblo"]
    E --> G
    F --> G
    G --> H["📱 Celular · PDF · voz"]

    style A fill:#e0f2fe,stroke:#0369a1,color:#0c4a6e
    style B fill:#fef3c7,stroke:#b45309,color:#78350f
    style C fill:#dcfce7,stroke:#15803d,color:#14532d
    style G fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d
```

## Secciones

| | Sección | Para qué sirve |
|:-:|---|---|
| 🏠 | **Inicio** | Tres respuestas con semáforo para tu pueblo: ¿puedo quemar?, ¿va a helar?, ¿puedo subir a la montaña? |
| 🔥 | **Quemas** | Si se puede quemar y en qué horario (índice de Fosberg, viento y humedad) |
| ❄️ | **Heladas** | Dónde y a qué hora helará, corregido por la altitud de cada pueblo |
| 🏔️ | **Montaña** | Cinco rutas de la Cordillera Blanca en 3D y la mejor hora para cada una |
| 🛰️ | **Satélite 3D** | El pronóstico sobre imagen satelital real |
| ⚖️ | **IA vs GFS** | El mismo instante a 25 km y a 3 km |
| 📄 | **Informes** | Documento formal en PDF con gráficos, tablas y recomendaciones |
| 💬 | **Asistente** | Explica cada gráfico en palabras sencillas: Grok → Gemini → reglas |

Pensado para el celular: pueblo recordado o por ubicación, botones **Hoy · Mañana · Pasado** y lectura en voz alta.

<p align="center">
  <img src="docs/img/celular.jpg" alt="Wayra en el celular" width="55%">
</p>

## Instalación

Requiere **Python 3.10, 3.11 o 3.12** e internet.

> [!IMPORTANT]
> Los modelos (`modelos/`, ~160 MB) se descargan con **Git LFS**. Ejecuta `git lfs install` **antes** de `git clone`.

<details open>
<summary><b>🪟 Windows (PowerShell)</b></summary>

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install torch==2.5.1 --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements.txt
uvicorn server:app --port 7860
```
</details>

<details>
<summary><b>🍎🐧 Mac / Linux</b></summary>

```bash
python3 -m venv venv && source venv/bin/activate
pip install torch==2.5.1 --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements.txt
uvicorn server:app --port 7860
```
</details>

<details>
<summary><b>🐳 Docker</b></summary>

El proyecto incluye un `Dockerfile` para desplegarlo en cualquier servicio compatible.

```bash
docker build -t wayra .
docker run -p 7860:7860 wayra
```
</details>

Abre **http://localhost:7860** y toca **En vivo**: Wayra descarga el GFS de hoy de Open-Meteo, lo afina a 3 km
y muestra las próximas 72 horas. Si no hay conexión, vuelve a la demo de julio de 2024 y lo avisa.

## Asistente con IA

Es opcional. Copia `.env.ejemplo` como `.env` y pega tus claves:

```env
XAI_API_KEY=tu_clave_de_grok
GEMINI_API_KEY=tu_clave_de_gemini
```

```mermaid
flowchart LR
    P["💬 Pregunta"] --> V{"🛡️ Protecciones"}
    V -- "fuera de tema o manipulación" --> X["🚫 Bloqueada"]
    V -- "válida" --> G["Grok"]
    G -- "falla o tarda" --> M["Gemini"]
    M -- "falla" --> R["Motor de reglas"]
    G --> O["✅ Respuesta + quién respondió"]
    M --> O
    R --> O

    style X fill:#fee2e2,stroke:#b91c1c
    style O fill:#dcfce7,stroke:#15803d
```

Cada respuesta indica quién la dio. Las protecciones hacen que solo hable de Wayra, bloquee intentos de manipulación y no invente cifras.

## Dos versiones

| | 🖥️ Con servidor (raíz) | 🌐 Web (`docs/`) |
|---|---|---|
| **Dónde corre** | Tu computadora o un servidor con Python | GitHub Pages, en el navegador |
| **Pronóstico** | **En vivo** (hoy) y demo | Demo de julio de 2024 ya calculada |
| **Asistente** | Grok → Gemini → reglas | Reglas |
| **Todo lo demás** | Igual | Igual |

La versión web se genera desde la completa con `python herramientas/exportar_web.py`
y se publica en **Settings → Pages → `main` / `/docs`**.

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

## Tecnologías

<p>
  <img src="https://img.shields.io/badge/PyTorch-ee4c2c?style=flat-square&logo=pytorch&logoColor=white" alt="PyTorch">
  <img src="https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI">
  <img src="https://img.shields.io/badge/Three.js-000000?style=flat-square&logo=threedotjs&logoColor=white" alt="Three.js">
  <img src="https://img.shields.io/badge/deck.gl-0f172a?style=flat-square" alt="deck.gl">
  <img src="https://img.shields.io/badge/Open--Meteo-GFS-0ea5e9?style=flat-square" alt="Open-Meteo">
  <img src="https://img.shields.io/badge/GitHub%20Pages-222?style=flat-square&logo=githubpages&logoColor=white" alt="GitHub Pages">
</p>

---

> [!NOTE]
> Wayra es una orientación basada en un pronóstico. Ante emergencias, siga los avisos de **SENAMHI**, **INDECI** y las autoridades locales.

<p align="center"><sub>Hecho para el Hackathon IA PUCP 2026 · 🏔️ Áncash, Perú</sub></p>
