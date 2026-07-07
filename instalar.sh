#!/usr/bin/env bash
# Script de instalacion y ejecucion del sistema de reconocimiento facial

set -e

echo "=== Instalacion del sistema de acceso facial ==="

# Verificar Python 3
if ! command -v python3 &>/dev/null; then
  echo "ERROR: Python 3 no esta instalado."
  exit 1
fi

echo "Python: $(python3 --version)"

# Crear entorno virtual si no existe
if [ ! -d "venv" ]; then
  echo "Creando entorno virtual..."
  python3 -m venv venv
fi

# Activar entorno virtual
source venv/bin/activate

# Instalar dependencias
echo "Instalando dependencias..."
pip install --upgrade pip -q
pip install -r backend/requirements.txt

echo ""
echo "=== Instalacion completada ==="
echo ""
echo "Para iniciar el servidor backend:"
echo "  source venv/bin/activate"
echo "  cd backend && python app.py"
echo ""
echo "Luego abre en el navegador: frontend/index.html"
