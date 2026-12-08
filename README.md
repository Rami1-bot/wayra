<p align="center"><img src="docs/quemas.jpg" alt="Wayra" width="100%"></p>

<h1 align="center">Wayra</h1>
<p align="center"><b>El tiempo de cada quebrada de Áncash.</b><br>
Pronóstico GFS afinado con IA de 25 km a 3 km · Hackathon IA PUCP 2026</p>

<p align="center">
<a href="https://rami1-bot.github.io/wayra/"><b>Abrir la app</b></a> &nbsp;·&nbsp;
<a href="https://rami1-bot.github.io/wayra/LEEME.html"><b>Documentación</b></a>
</p>

<p align="center">
<b>3 km</b> de resolución &nbsp;·&nbsp; <b>72 h</b> hora por hora &nbsp;·&nbsp; <b>2 450</b> celdas &nbsp;·&nbsp; <b>0,50966</b> en Kaggle
</p>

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
| 07 | **Asistente** | Explica cada gráfico en palabras sencillas |

<p align="center"><img src="docs/compara.jpg" alt="Modelo global a 25 km frente a Wayra a 3 km" width="90%"></p>

## Dos versiones

| | Versión web (este sitio) | Versión con servidor (`servidor/`) |
|---|---|---|
| Dónde corre | GitHub Pages, en el navegador | Tu computadora (Python) |
| Datos | Demo de julio 2024, ya calculada | Demo y **En vivo** (pronóstico de hoy) |
| Asistente | Motor de reglas | Grok → Gemini → reglas |
| Informes | Resumen con plantillas | Resumen redactado por IA |
| Todo lo demás | Igual: 3D, satélite, quemas, heladas, montaña, comparación, recorrido guiado | Igual |

La versión web no puede correr los modelos ni guardar claves de IA de forma segura: GitHub Pages solo sirve archivos.
Para la demo completa, usa la carpeta [`servidor/`](servidor/).

## Estructura

```
├─ index.html · app.js · style.css   la app
├─ estatico.js                       reemplaza al servidor en el navegador
├─ asistente_local.js                asistente: reglas, glosario y protecciones
├─ data/                             pronóstico de la demo, un archivo por día
├─ vendor/                           Three.js y deck.gl
├─ docs/                             capturas
├─ LEEME.html                        documentación
└─ servidor/                         versión completa con FastAPI y los modelos
```

## Publicar

Settings → Pages → *Deploy from a branch* → `main` / `(root)`. El sitio queda en `https://<usuario>.github.io/<repositorio>/`.

---
<p align="center"><sub>Wayra es una orientación basada en un pronóstico. Ante emergencias, siga los avisos de SENAMHI, INDECI y las autoridades locales.</sub></p>
