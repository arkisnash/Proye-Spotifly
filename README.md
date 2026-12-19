# Beat Sound Track (BST)

App de música (Entrega 3, CIT2008). Frontend con Vite, Alpine.js y Tailwind CSS conectado mediante `fetch()` y JWT a un backend REST con Node.js, Express, Sequelize y SQLite.

**Integrantes:**
- Benjamín Ayala (@arkisnash)
- Thomas Cisternas (@teashe-hub y @Thomas1-byte)
- Sebastián Pino (@TrashcodingUDP)

## Requisitos y ejecución

Node.js 20.19 o superior y navegador web moderno (Chrome, Edge o Firefox).

### 1. Backend (`backend/`)
1. `cd backend && npm install`
2. `cp .env.example .env` y define `JWT_SECRET` (si falta, el servidor no arranca)
3. `npm run sembrar` (crea la base SQLite y carga los datos iniciales)
4. `npm run dev` (levanta la API en `http://localhost:3000`; desde la raíz también sirve `npm --prefix backend run dev`)

### 2. Frontend (raíz del repositorio)
1. En otra terminal en la raíz: `npm install`
2. `npm run dev` y abre la dirección que muestra la terminal (ej.: `http://localhost:5173`)

### En GitHub Codespaces
- Revisa la pestaña **Puertos** para abrir la URL reenviada del frontend y confirma que el puerto del backend esté activo y accesible.

## Credenciales de prueba (cargadas por `npm run sembrar`)
- Usuario: `usuario@bst.cl` / `bst12345`
- Administrador: `admin@bst.cl` / `admin123`

## Estructura
- `backend/src/config/database.js`: conexión Sequelize con SQLite (`backend/database.sqlite`).
- `backend/src/models/`: modelos `Usuario`, `Genero`, `Cancion` y `Playlist` con relaciones `1:N` y `N:M`.
- `backend/src/seed.js`: script `npm run sembrar` que inicializa tablas y encripta claves con `bcryptjs`.
- `backend/src/middlewares/`: validación JWT (`autenticar`), control de rol (`soloAdmin`) y manejo de errores.
- `backend/src/routes/`: endpoints REST (`/api/auth`, `/api/canciones`, `/api/generos`, `/api/playlists`, `/api/usuarios`).
- `src/vistas/`: una vista por archivo (`.html` y, si hace falta, un `.js` con `Alpine.data`).
- `src/api/index.js`: capa de servicios con `fetch()` real, formato `{ ok, status, data, error, errores }` y envío automático de `Authorization: Bearer <token>`.
- `src/css/app.css`: paleta clara y oscura (variables).
- `ia/`: registro del uso de IA en [ia/README.md](ia/README.md).

## Endpoints REST
| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| POST | `/api/auth/registro` | Público | Crea usuario (`201`) o devuelve `409` si el correo existe |
| POST | `/api/auth/login` | Público | Autentica credenciales y devuelve usuario + `token` JWT |
| GET | `/api/generos` | Público | Lista los géneros disponibles |
| GET | `/api/canciones` | Público | Lista canciones (soporta `?busqueda=` y `?generoId=`) |
| GET | `/api/canciones/:id` | Público | Obtiene una canción o error `404` |
| POST | `/api/canciones` | Admin (JWT) | Crea una canción en el catálogo (`201`) |
| PUT | `/api/canciones/:id` | Admin (JWT) | Actualiza datos de una canción |
| DELETE | `/api/canciones/:id` | Admin (JWT) | Elimina una canción por id |
| GET | `/api/playlists` | Público | Lista las playlists con su arreglo `cancionIds` (`N:M`) |
| GET | `/api/playlists/:id` | Público | Obtiene una playlist o error `404` |
| POST | `/api/playlists` | Autenticado (JWT) | Crea una playlist nueva asociada al usuario (`201`) |
| PUT | `/api/playlists/:id` | Propietario / Admin | Actualiza datos o sincroniza `cancionIds` (`N:M`) |
| DELETE | `/api/playlists/:id` | Propietario / Admin | Elimina una playlist por id |
| GET | `/api/usuarios` | Autenticado (JWT) | Lista los usuarios sin exponer contraseñas |
| GET | `/api/usuarios/:id` | Autenticado (JWT) | Obtiene datos públicos de un usuario |
| PUT | `/api/usuarios/:id` | Propietario / Admin | Actualiza nombre o rol del usuario |

## Vistas y rutas configuradas
- `#/login` y `#/registro`: rutas públicas de acceso y registro (el router redirige a `#/login` si no hay sesión activa).
- `#/` (inicio): vista principal con listado de canciones desde el menú lateral.
- `#/explorar`: catálogo con buscador y filtros por género desde el menú lateral.
- `#/biblioteca`: ruta del menú lateral para playlists del usuario.
- `#/cancion/:id` y `#/playlist/:id`: rutas dinámicas por parámetro para ver el detalle de canción o playlist.
- `#/perfil` y `#/configuracion`: rutas del menú lateral para datos de usuario y ajustes.
- `#/admin`: ruta protegida en el menú lateral exclusiva para usuarios con rol `admin`.
- `#/404`: vista mostrada por el router cuando la ruta no existe.

## Reglas del equipo
- Cada uno trabaja en su rama (`feature/...`) y une a `main` con pull request.
- Cada integrante edita solo sus vistas; el router, el layout y la capa `api` se cambian avisando.
- Todo código obtenido con IA se marca con `[IA] inicio` / `[IA] fin`, se registra en `ia/` y el commit lleva `[IA]`.