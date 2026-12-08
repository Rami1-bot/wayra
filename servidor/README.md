# Wayra · versión con servidor

Esta carpeta corre el sistema completo en tu computadora: los modelos de IA, el modo **En vivo**
(descarga el pronóstico de hoy) y el asistente con **Grok y Gemini**.

1. Copia los modelos a `modelos/` (ver `modelos/LEEME.txt`).
2. En PowerShell, dentro de esta carpeta:

```powershell
py -3.10 -m venv venv
.\venv\Scripts\Activate.ps1
pip install torch==2.5.1 --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements.txt
uvicorn server:app --port 7860
```

3. Claves opcionales: copia `.env.ejemplo` como `.env` y pega tus claves.

`README_huggingface.md` es el README con la configuración para publicarlo en Hugging Face Spaces (requiere plan PRO).
