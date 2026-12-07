# Despliegue en Railway

Guía para publicar AppCenar: la base de datos en MongoDB Atlas, y la API y la
web como dos servicios de Railway. Todos los valores secretos (contraseña de
Atlas, `JWT_SECRET`, `SESSION_SECRET`, clave de Brevo) se piden al equipo; no
están en los repositorios.

```text
Navegador ──> Web (Railway) ──> API (Railway) ──> MongoDB Atlas
                                    └──> Brevo (correos, por HTTPS)
```

## 1. Base de datos (MongoDB Atlas)

La base de datos ya está creada y con datos iniciales en Atlas
(`appcenar_development` y `appcenar_qa`). Solo falta permitir que Railway se
conecte:

1. En Atlas: **Security → Network Access → Add IP Address**.
2. Elegir **Allow access from anywhere** (`0.0.0.0/0`). Railway no tiene IP
   fija, así que no se puede limitar a una sola IP.

Decidir con el equipo qué base usará la versión publicada:

- `appcenar_development`: tiene los usuarios y pedidos de demostración.
- `appcenar_qa`: solo tiene los datos del sistema (roles, admin e ITBIS).

La API y la web deben usar **la misma** base (`MONGODB_DB_NAME`).

Si se usa una base nueva, se prepara desde una computadora con el proyecto
clonado y su `.env` apuntando a esa base:

```bash
npm run initialize:database:dev   # crea las colecciones
npm run indexes:dev               # crea los índices
npm run seed:dev                  # roles, admin por defecto, ITBIS y demo
```

## 2. API (este repositorio)

1. En Railway: **New Project → Deploy from GitHub repo → `appcenar-api`**.
   Rama: la que el equipo use para entregar (por ejemplo `main`).
2. No hace falta cambiar el comando de inicio: Railway ejecuta `npm start`.
3. Railway asigna `PORT` automáticamente; **no** crear esa variable.
4. **Settings → Networking → Generate Domain** para obtener la URL pública,
   por ejemplo `https://appcenar-api-production.up.railway.app`.
5. **Volumen para las imágenes** (si no, las imágenes se pierden en cada
   despliegue): **New → Volume**, conectarlo a la API con mount path `/data`.
6. Variables (**Variables → Raw Editor**):

```env
API_BASE_URL=https://<dominio-de-la-api>
WEB_BASE_URL=https://<dominio-de-la-web>
CORS_ORIGINS=https://<dominio-de-la-web>
MONGODB_URI=<cadena de conexión de Atlas>
MONGODB_DB_NAME=appcenar_development
JWT_SECRET=<texto aleatorio de 32 caracteres o más>
UPLOAD_DIR=/data/uploads
MAIL_PROVIDER=brevo-api
BREVO_API_KEY=<clave de API de Brevo, empieza por xkeysib->
MAIL_FROM=AppCenar <appcenar.notificaciones@gmail.com>
DEFAULT_ADMIN_FIRST_NAME=System
DEFAULT_ADMIN_LAST_NAME=Administrator
DEFAULT_ADMIN_USERNAME=admin
DEFAULT_ADMIN_EMAIL=admin@appcenar.local
DEFAULT_ADMIN_PHONE=8090000000
DEFAULT_ADMIN_IDENTITY_CARD=001-0000000-1
DEFAULT_ADMIN_PASSWORD=<la del equipo>
DEMO_USER_PASSWORD=<la del equipo>
```

`WEB_BASE_URL` se usa en los enlaces de los correos (activación y
recuperación de contraseña). Como el dominio de la web se conoce después,
se completa en el paso 4.

### Correos (Brevo)

Railway bloquea el envío por SMTP, por eso la API envía los correos con la
API HTTPS de Brevo (`MAIL_PROVIDER=brevo-api`), siempre a través de
Nodemailer. La cuenta de Brevo y el remitente
`appcenar.notificaciones@gmail.com` ya están verificados. Si Brevo tiene
activada la opción de **IPs autorizadas**, debe estar desactivada, porque
Railway cambia de IP.

## 3. Web (repositorio `appcenar-web`)

1. En el mismo proyecto de Railway: **New → GitHub repo → `appcenar-web`**.
2. **Generate Domain** para obtener la URL pública de la web.
3. Variables:

```env
API_BASE_URL=https://<dominio-de-la-api>/api
SESSION_SECRET=<texto aleatorio de 32 caracteres o más, distinto de JWT_SECRET>
MONGODB_URI=<la misma cadena de conexión de Atlas>
MONGODB_DB_NAME=<la misma base que la API>
```

La web detecta Railway sola: confía en su proxy y marca la cookie de sesión
como segura (HTTPS). No hace falta configurar `PORT` ni `TRUST_PROXY`.

## 4. Conectar la API con la web

Con el dominio de la web ya creado, volver a las variables de la API y
completar `WEB_BASE_URL` y `CORS_ORIGINS` con `https://<dominio-de-la-web>`.
Railway vuelve a desplegar la API al guardar.

## 5. Comprobación final

1. `https://<dominio-de-la-api>/api/health` responde `{"status":"ok", ...}`.
2. `https://<dominio-de-la-api>/api-docs` muestra Swagger.
3. La web abre en la pantalla de login.
4. Iniciar sesión con el admin por defecto y revisar el dashboard.
5. Registrar un cliente con un correo real: debe llegar el correo de
   activación (revisar también spam) y el enlace debe abrir la web publicada.
6. Subir una imagen (por ejemplo un producto), volver a desplegar la API y
   comprobar que la imagen sigue viéndose (volumen bien montado).

## Problemas frecuentes

| Síntoma | Causa probable |
| --- | --- |
| La API no arranca: `MongoServerSelectionError` | Atlas no tiene `0.0.0.0/0` en Network Access. |
| La API no arranca: `Missing required environment variable` | Falta la variable indicada en Railway. |
| Registro responde "email service is not configured" | Falta `BREVO_API_KEY` o `MAIL_FROM`. |
| El enlace del correo abre `localhost` | `WEB_BASE_URL` de la API no tiene el dominio de la web. |
| La web dice "No fue posible conectar con el servidor" | `API_BASE_URL` de la web mal escrito (debe terminar en `/api`). |
| Se cierra la sesión al navegar | `SESSION_SECRET` cambió o la web se reinició (las sesiones viven en memoria). |
| Las imágenes desaparecen tras desplegar | Falta el volumen o `UPLOAD_DIR=/data/uploads`. |
