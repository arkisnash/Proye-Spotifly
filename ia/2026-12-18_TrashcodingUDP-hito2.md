# Backend parte 2: 

- **Fecha:** 2026-12-18
- **Integrante:** TrashcodingUDP
- **Herramienta:** Claude 
- **Rama:** backend/scr/config
- **Archivos afectados:** backend/scr/config (archivos agregados)

## Objetivo 
Reemplazar datos simulados por un backend real, implementar middleware 

## Prompt 1
junto con la informacion entregada ofresca la implementacion particular de formato de respuesta y POST, sobre el trabajo anterior sin tocar nada de lo ya puesto

## Respuesta 1
Reviso exactamente qué hay que tocar en tu base del Hito 1 para sumar formato y POST, y lo reduzco al mínimo.

Solo cambia 2 líneas de `app.js`. Pruebo esta versión aditiva completa.

El login falla porque la siembra parece haber terminado con error (la última línea fue `Node.js v22…`). Miro el error completo.

Era solo mi entorno de prueba: faltaba la carpeta `public/mocks` junto al backend (en tu repo ya existe). La enlazo y repito la prueba.

Todo pasa con la base del Hito 1 intacta. Empaqueto solo lo nuevo.

Dejé el formato de respuesta y los POST como una capa **aditiva** sobre tu Hito 1, en `backend-formato-post-aditivo.zip`. Es solo archivos nuevos, más 2 líneas que hay que agregar a `app.js`. Lo probé sobre una copia limpia del Hito 1 con 20 peticiones y todas dieron el código esperado. `/api/salud` y el 404 siguen funcionando.

## Qué toca de lo ya puesto

- **12 archivos nuevos** (listados abajo). Se agregan sin reemplazar nada.
- **1 archivo existente con 2 líneas agregadas: `src/app.js`.** Es inevitable, porque sin eso las rutas no se registran.
- **No se modifican** `errores.js`, `Usuario.js`, `package.json`, `sembrar.js` ni ningún otro archivo del Hito 1.

Cambié una cosa respecto a mi versión anterior para no tocar el modelo: el login ya no usa `Usuario.scope('conClave')`. El hash igual nunca sale en una respuesta, porque el serializador elige campo por campo. Ocultarlo desde el modelo (`defaultScope`) es un refuerzo opcional que puedes agregar después.

## Pasos para copiarlo

Desde `backend/`:

```bash
mkdir -p src/utils src/middlewares src/controladores src/rutas
touch src/utils/validacion.js src/utils/serializar.js src/utils/token.js
touch src/middlewares/autenticar.js src/middlewares/permisos.js
touch src/controladores/auth.js src/controladores/canciones.js src/controladores/playlists.js
touch src/rutas/auth.js src/rutas/canciones.js src/rutas/playlists.js src/rutas/index.js
touch peticiones.http
```

1. **Copia el contenido de cada archivo desde el zip.**
2. **Edita `src/app.js` (única edición a un archivo existente).** Agrega el import junto a los otros imports:
   ```js
   import { rutas } from './rutas/index.js';
   ```
   Y, debajo del comentario `// Las rutas de cada recurso se agregan aquí (Hito 2)...`, agrega:
   ```js
   app.use('/api', rutas);
   ```
   Debe quedar **antes** de `app.use(rutaNoEncontrada)`.
3. **Prueba:**
   ```bash
   npm run sembrar
   npm run dev
   ```
   Luego abre `peticiones.http` y ejecuta cada petición con "Send Request".

## Qué implementa

**Formato de respuesta**
- **Éxito:** `{ "data": ... }`
- **Error:** `{ "error": "..." }`
- **Error por campo:** `{ "error": "...", "errores": { "campo": "mensaje" } }`

| Código | Cuándo |
|---|---|
| 201 | Se crea algo |
| 204 | Logout |
| 400 | JSON mal escrito |
| 401 | Sin sesión o login incorrecto |
| 403 | Sin el rol necesario |
| 409 | Correo repetido |
| 422 | Datos inválidos |

**POST**

| Endpoint | Quién | Respuestas |
|---|---|---|
| `/api/auth/registro` | Público | 201 · 409 · 422 |
| `/api/auth/login` | Público | 200 · 401 · 422 |
| `/api/auth/logout` | Público | 204 |
| `/api/canciones` | Solo admin | 201 · 401 · 403 · 422 |
| `/api/playlists` | Con sesión | 201 · 401 · 422 |

Además queda `GET /api/auth/yo`, que pide el enunciado.

**Dos reglas de seguridad que verifiqué en la base de datos**
- Registrarse enviando `"rol": "admin"` crea un usuario con rol `usuario`.
- Una playlist creada enviando `"usuarioId": 1` queda a nombre de quien tiene el token (id 2).

## Si ya copiaste algo de mis entregas anteriores

- **Si ya tienes `backend-formato-y-post.zip`:** este zip no hace falta. Es la misma funcionalidad, pero esa versión sí modificó `errores.js` y `Usuario.js`.
- **Si ya tienes `backend-crud-nuevos.zip` (GET, PUT, DELETE):** es compatible. Su `rutas/index.js` es el mismo que el de este zip, más 3 líneas al final. Quédate con la versión del CRUD si aplicas ambos.

El orden recomendado es: este zip primero, después `backend-crud-nuevos.zip`.

## Qué se incorporó al proyecto
Se incorporo el codigo generado en las carpetas 