# Sistema de Control de Acceso por Reconocimiento Facial

Aplicacion que simula un sistema de acceso usando reconocimiento facial.
Dividida en dos modulos: frontend (interfaz web) y backend (API + logica).

## Estructura del proyecto

```
IA_PROJECT/
├── backend/
│   ├── app.py                  # Servidor Flask principal
│   ├── reconocimiento.py       # Logica de reconocimiento facial
│   ├── auditoria.py            # Registro de eventos y auditorias
│   ├── usuarios.py             # Gestion de usuarios registrados
│   ├── config.py               # Configuracion global
│   ├── datos/
│   │   ├── rostros/            # Imagenes de usuarios registrados
│   │   └── auditoria.log       # Archivo de log de accesos
│   └── requirements.txt        # Dependencias Python
├── frontend/
│   ├── index.html              # Pagina principal de acceso
│   ├── registro.html           # Pagina de registro de usuario
│   ├── historial.html          # Pagina de historial de accesos
│   ├── css/
│   │   └── estilos.css         # Estilos de la interfaz
│   └── js/
│       ├── camara.js           # Control de camara y captura
│       ├── acceso.js           # Logica de validacion de acceso
│       └── historial.js        # Carga del historial de accesos
└── README.md
```

## Instalacion

1. Instalar dependencias del sistema (macOS):
```bash
brew install cmake
brew install dlib
```

2. Instalar dependencias Python:
```bash
cd backend
pip install -r requirements.txt
```

3. Ejecutar el servidor:
```bash
cd backend
python app.py
```

4. Abrir el frontend:
Abrir `frontend/index.html` en el navegador o servir con un servidor estatico.

## Uso

- **Acceso**: Abrir la camara y el sistema valida si el rostro esta registrado.
- **Registro**: Captura una imagen del rostro y lo registra con un nombre.
- **Historial**: Muestra todos los intentos de acceso con fecha y resultado.

## Notas

- Los rostros registrados se guardan en `backend/datos/rostros/`.
- El log de auditoria se guarda en `backend/datos/auditoria.log`.
- El backend corre en `http://localhost:5000`.
