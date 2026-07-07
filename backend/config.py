import os

# Rutas base del proyecto
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATOS_DIR = os.path.join(BASE_DIR, "datos")
ROSTROS_DIR = os.path.join(DATOS_DIR, "rostros")
LOG_FILE = os.path.join(DATOS_DIR, "auditoria.log")

# Configuracion del servidor
HOST = "0.0.0.0"
PORT = 5001
DEBUG = True

# Configuracion de reconocimiento facial
TOLERANCIA = 0.5          # Distancia maxima para considerar un match (menor = mas estricto)
MODELO = "hog"            # "hog" para CPU, "cnn" para GPU (mas preciso pero mas lento)
ESCALA_FRAME = 0.5        # Factor de escala para procesar frames mas rapido

# Configuracion de camara
CAMARA_INDEX = 0          # Indice de la camara (0 = camara por defecto)
CAPTURA_ANCHO = 640
CAPTURA_ALTO = 480

# Crear directorios si no existen
os.makedirs(ROSTROS_DIR, exist_ok=True)
os.makedirs(DATOS_DIR, exist_ok=True)
