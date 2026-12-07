# AppCenar API

API REST de **AppCenar**, una plataforma de pedidos de comida que conecta a
clientes, comercios y repartidores (delivery), administrada por un equipo de
administradores. La API gestiona usuarios y roles, comercios y sus catálogos,
pedidos con cálculo de ITBIS, direcciones, favoritos y la configuración del
sistema.

Es el backend que usa la aplicación web
[`appcenar-web`](https://github.com/andujarsky-lang/appcenar-web), y también se
puede consumir directamente desde Swagger o cualquier cliente HTTP.

## Contenido

- [Funcionalidades](#funcionalidades)
- [Tecnologías](#tecnologías)
- [Arquitectura](#arquitectura)
- [Reglas de negocio](#reglas-de-negocio)
- [Instalación y ejecución](#instalación-y-ejecución)
- [Variables de entorno](#variables-de-entorno)
- [Scripts](#scripts)
- [Endpoints](#endpoints)
- [Seguridad](#seguridad)
- [Correos electrónicos](#correos-electrónicos)
- [Imágenes](#imágenes)
- [Pruebas](#pruebas)
- [Despliegue](#despliegue)

## Funcionalidades

| Módulo | Qué permite |
| --- | --- |
| **Auth** | Login con usuario o correo; registro de cliente, delivery y comercio; activación de cuenta por correo; recuperación y restablecimiento de contraseña. |
| **Account** | Ver y editar el perfil del usuario autenticado (los campos dependen del rol), con foto o logo en la misma petición. |
| **Catálogo para clientes** | Tipos de comercio activos, comercios por tipo con buscador y marca de favorito, y catálogo de productos agrupado por categoría. |
| **Pedidos** | El cliente crea pedidos; el comercio los ve y asigna automáticamente un delivery disponible; el delivery los completa. |
| **Direcciones** | CRUD de las direcciones de entrega del cliente. |
| **Favoritos** | Marcar y quitar comercios favoritos. |
| **Categorías y productos** | Mantenimiento del catálogo de cada comercio. |
| **Administración** | Dashboard con indicadores, listados de clientes, deliveries, comercios y administradores, alta y edición de administradores, activar o inactivar usuarios. |
| **Configuración** | Consulta y edición del ITBIS (colección extensible de configuraciones). |
| **Tipos de comercio** | CRUD de tipos de comercio con icono; la eliminación borra en cascada todo lo relacionado. |

Todos los listados admiten paginación (`page`, `pageSize`), búsqueda (`search`),
filtros por campos relevantes y ordenamiento (`sortBy`, `sortDirection`).

## Tecnologías

- **Node.js 20+** y **Express 5**.
- **MongoDB Atlas** con **Mongoose** (modelos, índices y transacciones).
- **JWT** (`jsonwebtoken`) para la autenticación Bearer y **bcrypt** para las contraseñas.
- **express-validator** para validar cada endpoint antes de la lógica de negocio.
- **Multer** para las imágenes (`multipart/form-data`), con validación de tipo y tamaño.
- **Nodemailer** para los correos, enviados por la API de **Brevo**.
- **Swagger** (`swagger-jsdoc` + `swagger-ui-express`) para la documentación.
- **dotenv** y **cross-env** para los entornos `development` y `qa`.
- **Helmet**, **CORS** y **express-rate-limit** para seguridad.

## Arquitectura

Patrón **MVC** con una capa de servicios. Los controladores no contienen lógica
de negocio: leen la petición, llaman a un servicio y envían la respuesta.

```text
Petición ─> routes (auth, rol, validación) ─> controller ─> service ─> model (MongoDB)
                                                   │
                                                   └─> mapper ─> respuesta JSON
```

| Carpeta | Responsabilidad |
| --- | --- |
| `src/routes/` | Endpoints, autenticación, roles, validaciones y documentación Swagger. |
| `src/validators/` | Reglas de express-validator. |
| `src/middlewares/` | Autenticación JWT, autorización por rol, validación, imágenes y errores. |
| `src/controllers/` | Reciben la petición, llaman al servicio y responden. |
| `src/services/` | Reglas de negocio y acceso a la base de datos. |
| `src/mappers/` | Dan forma a las respuestas JSON. |
| `src/models/` | Modelos de Mongoose. |
| `src/config/` | Entorno, base de datos, correo, Multer y Swagger. |
| `src/database/` | Índices y datos iniciales (seeders). |
| `scripts/` | Inicializar la base, crear índices, cargar y verificar datos. |
| `test/` | Pruebas automáticas (`node --test`). |

## Reglas de negocio

1. Los usuarios se registran **inactivos** y deben confirmar su correo para iniciar sesión.
2. `userName` y `email` son únicos en todo el sistema (respuesta **409** si ya existen).
3. Los favoritos solo aplican a comercios activos y no se duplican.
4. Todos los productos de un pedido deben ser del **mismo comercio** (si no, **400**).
5. Total del pedido = `subtotal` (suma de precio × cantidad) + ITBIS vigente.
6. Un delivery solo puede tener **un pedido en proceso** a la vez.
7. Al asignar un pedido, este pasa a **InProgress** y el delivery queda ocupado; si no hay delivery disponible la respuesta es **409**.
8. Al completar el pedido, el delivery vuelve a estar disponible y deja de ver la dirección de entrega.
9. El administrador autenticado no puede editarse ni cambiar su propio estado, y el **administrador por defecto** no puede ser modificado por nadie.
10. Eliminar un tipo de comercio borra en cascada sus comercios, usuarios de comercio, categorías, productos, pedidos y favoritos.

Estados del pedido: `Pending`, `InProgress` y `Completed`.

## Instalación y ejecución

### Requisitos

- Node.js 20 o superior.
- Acceso al proyecto de MongoDB Atlas.
- Una cuenta de Brevo (clave de API y remitente verificado) para los correos.

### Pasos

1. Instalar dependencias:

   ```bash
   npm install
   ```

2. Crear los archivos de entorno a partir de las plantillas y completar los valores:

   ```text
   .env.development.example -> .env.development
   .env.qa.example          -> .env.qa
   ```

   Los archivos `.env*` reales están ignorados por Git: nunca se suben.

3. Preparar la base de datos (solo la primera vez):

   ```bash
   npm run initialize:database:dev   # crea las colecciones
   npm run indexes:dev               # crea los índices
   npm run seed:dev                  # roles, admin por defecto, ITBIS y datos demo
   ```

4. Iniciar la API:

   ```bash
   npm run dev        # development con recarga automática
   npm start          # development
   npm run start:qa   # qa
   ```

| Entorno | API | Swagger | Base de datos |
| --- | --- | --- | --- |
| development | `http://localhost:3000/api` | `http://localhost:3000/api-docs` | `appcenar_development` |
| qa | `http://localhost:3001/api` | `http://localhost:3001/api-docs` | `appcenar_qa` |

La guía de la base de datos está en [`docs/database.md`](docs/database.md).

## Variables de entorno

| Variable | Descripción |
| --- | --- |
| `NODE_ENV` | `development` o `qa` (lo fijan los scripts con cross-env). |
| `PORT` | Puerto de la API. |
| `API_BASE_URL` | URL pública de la API (se muestra en Swagger). |
| `WEB_BASE_URL` | URL de la web; se usa en los enlaces de los correos. |
| `CORS_ORIGINS` | Orígenes permitidos, separados por comas. |
| `MONGODB_URI` / `MONGODB_DB_NAME` | Conexión de Atlas y nombre de la base. |
| `JWT_SECRET` | Texto aleatorio largo para firmar los tokens. |
| `JWT_EXPIRES_IN`, `JWT_ISSUER`, `JWT_AUDIENCE` | Duración y datos del token. |
| `BCRYPT_ROUNDS` | Costo del hash de contraseñas (10 a 14). |
| `ACTIVATION_TOKEN_HOURS`, `RESET_PASSWORD_TOKEN_HOURS` | Vigencia de los enlaces por correo. |
| `MAX_IMAGE_SIZE_MB` | Tamaño máximo de las imágenes. |
| `UPLOAD_DIR` | Opcional: carpeta de imágenes (en Railway, un volumen). |
| `MAIL_PROVIDER` | `brevo-api` (por defecto en las plantillas) o `smtp`. |
| `BREVO_API_KEY`, `MAIL_FROM` | Clave de Brevo y remitente verificado. |
| `SMTP_*` | Solo si `MAIL_PROVIDER=smtp`. |
| `DEFAULT_ADMIN_*` | Datos del administrador por defecto que crea el seed. |
| `DEMO_USER_PASSWORD` | Contraseña de los usuarios demo (solo development). |
| `TRUST_PROXY` | Opcional; en Railway se detecta automáticamente. |

## Scripts

| Script | Qué hace |
| --- | --- |
| `npm start` / `npm run dev` | Inicia la API en development (`dev` con recarga). |
| `npm run start:qa` | Inicia la API en qa. |
| `npm test` | Ejecuta las pruebas automáticas. |
| `npm run initialize:database:dev` / `:qa` | Crea las colecciones. |
| `npm run indexes:dev` / `:qa` | Crea y verifica los índices. |
| `npm run seed:dev` / `seed:qa` | Datos del sistema (development también carga la demo). |
| `npm run check:database:dev` / `:qa` | Verifica la conexión y las colecciones. |
| `npm run check:seed:dev` / `:qa` | Verifica los datos iniciales. |
| `npm run check:models` | Compila todos los modelos. |
| `npm run demo:prepare` / `demo:check` | Prepara y verifica los datos de la demo. |

## Endpoints

Todos los endpoints, sus parámetros, cuerpos y respuestas están documentados y
se pueden probar en **Swagger** (`/api-docs`). Resumen:

| Módulo | Endpoints | Rol |
| --- | --- | --- |
| Auth | `POST /api/auth/login`, `register-client`, `register-delivery`, `register-commerce`, `confirm-email`, `forgot-password`, `reset-password` | Público |
| Account | `GET` / `PATCH /api/account/me` | Cualquiera autenticado |
| Catálogo | `GET /api/commerce-types`, `GET /api/commerce`, `GET /api/commerce/{commerceId}/catalog` | Client |
| Pedidos (cliente) | `POST /api/orders`, `GET /api/orders/my-orders`, `GET /api/orders/my-orders/{id}` | Client |
| Pedidos (comercio) | `GET /api/orders/commerce`, `GET /api/orders/commerce/{id}`, `PATCH /api/orders/{id}/assign-delivery` | Commerce |
| Pedidos (delivery) | `GET /api/orders/delivery`, `GET /api/orders/delivery/{id}`, `PATCH /api/orders/{id}/complete` | Delivery |
| Direcciones | `GET` / `POST /api/addresses`, `GET` / `PUT` / `DELETE /api/addresses/{id}` | Client |
| Favoritos | `GET` / `POST /api/favorites`, `DELETE /api/favorites/{commerceId}` | Client |
| Categorías | `GET` / `POST /api/categories`, `GET` / `PUT` / `DELETE /api/categories/{id}` | Commerce |
| Productos | `GET` / `POST /api/products`, `GET` / `PUT` / `DELETE /api/products/{id}` | Commerce |
| Dashboard | `GET /api/admin/dashboard` | Admin |
| Usuarios | `GET /api/admin/users/clients`, `deliveries`, `commerces`, `admins`; `POST /api/admin/users/admins`; `PUT /api/admin/users/admins/{id}`; `PATCH /api/admin/users/{id}/status` | Admin |
| Configuración | `GET /api/configurations`, `GET` / `PUT /api/configurations/{key}` | Admin |
| Tipos de comercio | `GET` / `POST /api/admin/commerce-types`, `GET` / `PUT` / `DELETE /api/admin/commerce-types/{id}` | Admin (lectura también Client) |

Además: `GET /api/health` (estado de la API) y `GET /api-docs.json` (OpenAPI).

## Seguridad

- Los endpoints protegidos requieren `Authorization: Bearer {token}`.
  - Sin token, o con un token inválido o expirado: **401 Unauthorized**.
  - Con un rol sin permiso para ese endpoint: **403 Forbidden**.
- El sistema crea los roles `Admin`, `Client`, `Delivery` y `Commerce`, y un administrador por defecto que no se puede modificar.
- Contraseñas con bcrypt; los tokens de activación y recuperación solo se guardan como hash SHA-256 y se invalidan al usarse.
- Límite de intentos en login, registro y recuperación de contraseña.
- Cada entrada se valida con express-validator; los errores responden con un formato uniforme (`status`, `message`, `errors`).

## Correos electrónicos

Los correos de activación y de recuperación de contraseña se envían con
**Nodemailer**. Como Railway bloquea el SMTP saliente, el transporte por defecto
(`MAIL_PROVIDER=brevo-api`) los entrega mediante la API HTTPS de Brevo. Con
`MAIL_PROVIDER=smtp` se usan las variables `SMTP_*`.

## Imágenes

Las fotos de perfil, logos, productos e iconos se reciben con Multer en el mismo
endpoint de cada recurso (`multipart/form-data`). Solo se aceptan imágenes JPG,
PNG o WebP de hasta `MAX_IMAGE_SIZE_MB`; además se verifica el contenido real del
archivo, no solo su extensión. Se sirven públicamente en `/uploads/...`.

## Pruebas

```bash
npm test
```

Las pruebas cubren la salud de la API y Swagger, la validación de entradas, la
autenticación requerida en cada módulo, CORS, los tokens, el cálculo de totales
del pedido, la configuración del ITBIS, la respuesta 409 y el envío de correos
por Brevo.

## Despliegue

El proyecto está preparado para publicarse en **Railway** junto a la web, con
la base de datos en **MongoDB Atlas**:

- Railway asigna el puerto (`PORT`) y la API confía automáticamente en su proxy.
- Las variables se configuran en Railway igual que en
  [Variables de entorno](#variables-de-entorno); ningún secreto está en el
  repositorio.
- Las imágenes se guardan en un volumen indicado con `UPLOAD_DIR`.
- Los correos salen por la API HTTPS de Brevo, porque Railway bloquea SMTP.

## Demo

Los datos demo viven solo en la base de development. Antes de una presentación:

```bash
npm run seed:dev
npm run demo:prepare
npm run demo:check
```

El recorrido completo de la demo está en el repositorio de la web
(`docs/demo.md`).
