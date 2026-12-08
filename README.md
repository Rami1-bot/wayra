
<div align="center">

  <h1>WAYRA</h1>

  <h3>El tiempo de cada quebrada de Áncash.</h3>

  <p>
    Pronóstico meteorológico de alta resolución para los Andes peruanos,
    <br>
    mediante modelos de aprendizaje profundo e inteligencia artificial.
  </p>

  <br>

  <h3>GFS · 25 km &nbsp; → &nbsp; WAYRA · 3 km</h3>

  <br>

  <img src="https://img.shields.io/badge/Resolución-3%20km-F5A623?style=for-the-badge" alt="Resolución de 3 km">
  <img src="https://img.shields.io/badge/Horizonte-72%20horas-EA580C?style=for-the-badge" alt="Horizonte de 72 horas">
  <img src="https://img.shields.io/badge/Cobertura-2450%20celdas-B45309?style=for-the-badge" alt="2450 celdas">
  <img src="https://img.shields.io/badge/Kaggle-0.50966-2563EB?style=for-the-badge" alt="Resultado Kaggle">

  <br><br>

  **Hackathon IA PUCP 2026**

  <br><br>

  <img src="docs/quemas.jpg" alt="Interfaz de Wayra - Pronóstico meteorológico" width="100%">

  <p><em>Plataforma de pronóstico y visualización meteorológica para Áncash.</em></p>

  <br>

  [Documentación](LEEME.html) &nbsp; · &nbsp;
  [Instalación](#instalación) &nbsp; · &nbsp;
  [Arquitectura](#arquitectura-del-proyecto) &nbsp; · &nbsp;
  [Tecnologías](#tecnologías)

</div>

---

## 01. Sobre Wayra

Wayra es una propuesta de pronóstico meteorológico de alta resolución enfocada en las quebradas y zonas de montaña de Áncash.

El proyecto utiliza información del modelo global GFS, con una resolución aproximada de 25 km, y aplica modelos de aprendizaje profundo para generar predicciones a una escala espacial de 3 km.

La propuesta busca acercar la información meteorológica a las características del territorio, considerando las diferencias geográficas y de altitud que existen entre las distintas localidades de la región.

A través de una interfaz interactiva, es posible explorar las condiciones previstas para las próximas 72 horas, consultar variables meteorológicas y visualizar escenarios relacionados con las condiciones ambientales de cada zona.

## 02. Funcionalidades

Wayra reúne siete módulos que permiten consultar, comparar e interpretar la información meteorológica.

| Módulo | Nombre | Descripción |
|:---:|---|---|
| 01 | 🔥 **Quemas** | Evalúa las condiciones meteorológicas relacionadas con la posibilidad de propagación del fuego mediante el índice de Fosberg, el viento y la humedad. |
| 02 | ❄️ **Heladas** | Identifica posibles episodios de heladas y sus horarios, incorporando ajustes relacionados con la altitud de cada localidad. |
| 03 | 🏔️ **Montaña** | Permite explorar rutas de la Cordillera Blanca en 3D y consultar las condiciones meteorológicas previstas para planificar ascensos. |
| 04 | 🛰️ **Satélite 3D** | Integra el pronóstico meteorológico en una visualización tridimensional sobre imágenes satelitales. |
| 05 | 🤖 **IA vs GFS** | Compara las predicciones del modelo global GFS de 25 km con los resultados de Wayra a 3 km. |
| 06 | 📄 **Informes** | Genera documentos PDF con gráficos, tablas, mapas y recomendaciones basadas en la información disponible. |
| 07 | 💬 **Asistente** | Explica los resultados y gráficos mediante Grok, Gemini y un motor de reglas como alternativa. |

### Comparación de resolución

<div align="center">

  <img src="docs/compara.jpg" alt="Comparación entre el modelo GFS y Wayra" width="95%">

  <p><em>Comparación entre el modelo meteorológico global de 25 km y la propuesta de mayor resolución de Wayra.</em></p>

</div>

## 03. Características principales

| Característica | Valor |
|---|:---:|
| Resolución espacial | **3 km** |
| Horizonte de pronóstico | **72 horas** |
| Celdas de análisis | **2 450** |
| Resultado reportado en Kaggle | **0.50966** |

## 04. Tecnologías

El desarrollo de Wayra integra herramientas de procesamiento de datos, aprendizaje profundo, servicios de inteligencia artificial y visualización geoespacial.

| Componente | Tecnología |
|---|---|
| Lenguaje principal | Python |
| Backend | FastAPI · Uvicorn |
| Aprendizaje profundo | PyTorch · U-Net |
| Información meteorológica | Global Forecast System (GFS) |
| Visualización tridimensional | Three.js · deck.gl |
| Interfaz | HTML · CSS · JavaScript |
| Asistente inteligente | Grok · Gemini · Motor de reglas |
| Contenedores | Docker |

## 05. Arquitectura del proyecto

La aplicación está organizada en componentes que separan el procesamiento meteorológico, la lógica del asistente y la interfaz de usuario.

```text
wayra/
│
├── server.py
│   └── API y servidor FastAPI
│
├── motor.py
│   └── Modelos U-Net, descarga GFS e índices meteorológicos
│
├── asistente.py
│   └── Integración con Grok, Gemini y motor de reglas
│
├── modelos/
│   └── Pesos de las redes y datos de demostración
│
├── static/
│   └── Interfaz y recursos visuales
│       ├── HTML
│       ├── CSS
│       ├── JavaScript
│       ├── Three.js
│       └── deck.gl
│
├── docs/
│   ├── quemas.jpg
│   └── compara.jpg
│
├── LEEME.html
│   └── Documentación visual del proyecto
│
├── requirements.txt
│   └── Dependencias de Python
│
├── Dockerfile
│   └── Configuración del contenedor
│
├── .env.ejemplo
│   └── Plantilla de variables de entorno
│
└── README.md
    └── Documentación principal
```

## 06. Instalación

Para ejecutar Wayra localmente se requiere **Python 3.11 o 3.12**.

### Windows (PowerShell)

```powershell
# 1. Clonar el repositorio
git clone URL_DEL_REPOSITORIO

# 2. Ingresar al proyecto
cd wayra

# 3. Crear el entorno virtual
py -3.11 -m venv venv

# 4. Activar el entorno
venv\Scripts\Activate.ps1

# 5. Instalar PyTorch para CPU
pip install torch==2.5.1 --index-url https://download.pytorch.org/whl/cpu

# 6. Instalar las dependencias
pip install -r requirements.txt

# 7. Iniciar el servidor
uvicorn server:app --host 0.0.0.0 --port 7860
```

### Linux / macOS

```bash
# 1. Clonar el repositorio
git clone URL_DEL_REPOSITORIO

# 2. Ingresar al proyecto
cd wayra

# 3. Crear y activar el entorno virtual
python3.11 -m venv venv
source venv/bin/activate

# 4. Instalar PyTorch para CPU
pip install torch==2.5.1 --index-url https://download.pytorch.org/whl/cpu

# 5. Instalar las dependencias
pip install -r requirements.txt

# 6. Iniciar el servidor
uvicorn server:app --host 0.0.0.0 --port 7860
```

Una vez iniciado el servidor, abre la siguiente dirección en tu navegador:

<div align="center">

  **http://localhost:7860**

</div>

## 07. Configuración del asistente de IA

El asistente de Wayra puede conectarse con servicios externos de inteligencia artificial para explicar e interpretar los resultados meteorológicos.

Para habilitar estas integraciones, crea un archivo `.env` a partir de `.env.ejemplo` y configura las siguientes variables:

```env
XAI_API_KEY=tu_clave_de_grok
GEMINI_API_KEY=tu_clave_de_gemini
```

Las claves son opcionales. Si no se encuentran configuradas, el asistente utiliza su motor de reglas como alternativa.

**Importante:** no publiques el archivo `.env` ni compartas tus claves privadas en repositorios públicos. Para los despliegues en la nube, utiliza el sistema de secretos de la plataforma correspondiente.

## 08. Despliegue

### Streamlit Community Cloud

Se contempla utilizar Streamlit Community Cloud como alternativa para publicar Wayra.

Sin embargo, la versión actual utiliza FastAPI como servidor y una interfaz independiente desarrollada con HTML, CSS y JavaScript. Por ello, es necesario realizar una adaptación antes de desplegarla directamente como aplicación Streamlit.

Esta adaptación comprende:

1. Crear un archivo `streamlit_app.py` como punto de entrada.
2. Integrar la interfaz actual o desarrollar componentes compatibles con Streamlit.
3. Conectar la interfaz con el motor meteorológico y el asistente.
4. Ajustar las dependencias necesarias.
5. Configurar las claves privadas mediante `st.secrets`.
6. Probar los modelos, las visualizaciones y el funcionamiento general en el entorno de despliegue.

La publicación se realizará desde un repositorio de GitHub mediante Streamlit Community Cloud, una vez completada la adaptación.

### Ejecución mediante Docker

El proyecto cuenta con un `Dockerfile` para ejecutar el servidor en un contenedor.

```bash
# Construir la imagen
docker build -t wayra .

# Ejecutar el contenedor
docker run -p 7860:7860 wayra
```

La configuración del contenedor debe contemplar las dependencias, los modelos y las variables de entorno necesarias para el funcionamiento de la aplicación.

## 09. Consideraciones y alcance

Wayra es una herramienta de orientación basada en pronósticos meteorológicos y modelos de inteligencia artificial. Sus resultados representan estimaciones y no sustituyen las observaciones meteorológicas locales ni los avisos oficiales.

Las condiciones reales pueden variar según la ubicación, la altitud y los cambios atmosféricos.

Ante situaciones de emergencia, consulta siempre los avisos y recomendaciones de **SENAMHI, INDECI y las autoridades locales**.

---

<div align="center">

  <h2>WAYRA</h2>

  <h3>El tiempo de cada quebrada de Áncash.</h3>

  <p><em>Acercando el pronóstico meteorológico a la escala del territorio.</em></p>

  <br>

  **Hackathon IA PUCP 2026**

  <br>

  <sub>Proyecto de inteligencia artificial aplicada al análisis meteorológico y territorial.</sub>

</div>
