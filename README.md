# ColombiaTatto - MVP de agenda por WhatsApp

MVP modular para registrar citas, enviar recordatorios y procesar confirmaciones o solicitudes de reagenda por WhatsApp. El backend usa Node.js 22, TypeScript estricto, Fastify, Zod y SQLite en modo WAL. El frontend es una PWA React + Vite con interfaz oscura y adaptable a móvil.

## Requisitos

- Node.js 22 LTS y npm
- Docker y Docker Compose para el despliegue en contenedores
- Credenciales de WhatsApp Cloud API para mensajería productiva
- Bash para cargar nvm cuando la shell por defecto no lo haga.

El proyecto declara `Node >=22 <23` en `package.json` y `.nvmrc`. En Fedora, la shell `/usr/bin/sh` no carga nvm automáticamente. Antes de usar npm, abre Bash y ejecuta:

```bash
export NVM_DIR="$HOME/.nvm"
. "$NVM_DIR/nvm.sh"
nvm install 22
nvm use 22
node -v
npm -v
```

En Windows PowerShell, usa nvm-windows o instala Node 22 LTS y confirma `node --version` antes de continuar.

## Desarrollo local

```bash
cp .env.example .env
npm install
npm rebuild better-sqlite3
npm run typecheck
npm test
npm run build
npm run dev
```

En Windows PowerShell usa `Copy-Item .env.example .env`; en Linux usa `cp` como se muestra arriba. Ejecuta cada comando en una línea independiente. `npm run dev` inicia backend y frontend con un runner Node multiplataforma.

En Windows también puedes iniciar el despliegue con Docker Desktop desde PowerShell:

```powershell
Copy-Item .env.example .env
docker compose up --build -d
```

En Linux el comando equivalente es:

```bash
cp .env.example .env
docker compose up --build -d
```

El backend escucha en `http://localhost:3000` y Vite en `http://localhost:5173`. El archivo `.env` está excluido de Git. El archivo de desarrollo creado localmente contiene placeholders; completa los secretos y datos del estudio antes de usar datos reales.

### Variables de entorno

Siempre debes completar `JWT_SECRET` y `STUDIO_ADMIN_PIN`. `STUDIO_NAME`, `STUDIO_TIMEZONE`, `DEFAULT_COUNTRY_CODE`, `REMINDER_HOURS_BEFORE` y `PORT` tienen valores seguros para desarrollo. `STUDIO_ADDRESS`, `STUDIO_MAPS_URL` y `STUDIO_OWNER_PHONE` deben completarse para mensajes reales y alertas al dueño.

Con `WHATSAPP_PROVIDER=mock`, el servidor puede arrancar sin credenciales de WhatsApp; `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` y `WHATSAPP_ACCESS_TOKEN` no se usan para enviar mensajes. Para `cloud_api`, completa esas cuatro variables. Para `evolution`, completa `EVOLUTION_BASE_URL`, `EVOLUTION_API_KEY` y `EVOLUTION_INSTANCE`; Evolution QR puede suspender la cuenta.

Comprueba el arranque desde Bash o PowerShell con:

```bash
curl http://localhost:3000/api/health
curl http://localhost:5173
```

Si la shell por defecto es `/usr/bin/sh`, cambia a Bash y carga nvm antes de ejecutar los comandos anteriores. No uses `npm audit fix --force` sin revisar primero los cambios de versión mayor.

## Verificación

```bash
npm run typecheck
npm test
npm run build
```

## Despliegue

Configura `.env` con secretos y datos reales y ejecuta:

```bash
docker compose up --build -d
```

Los datos SQLite se conservan en el volumen `colombiatatto-data`. El API expone `GET /api/health`.

Para activar Evolution API opcional:

```bash
docker compose --profile evolution up -d
```

Evolution QR utiliza una sesión no oficial de WhatsApp. Su uso puede causar la suspensión de la cuenta; Cloud API es el proveedor principal recomendado. Para usar Evolution, configura `WHATSAPP_PROVIDER=evolution` y los valores `EVOLUTION_*`.

## Configuración WhatsApp Cloud API

Define `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_APP_SECRET` y `WHATSAPP_VERIFY_TOKEN`. Configura el webhook público en `/webhooks/whatsapp`, suscribe el evento `messages` y entrega el token de verificación correspondiente. Las solicitudes POST se validan con `X-Hub-Signature-256`.

El proveedor Cloud API está preparado para mensajes de texto. Los recordatorios proactivos de WhatsApp pueden requerir plantillas aprobadas por Meta cuando la ventana de atención al cliente esté cerrada; configura plantillas aprobadas para producción según las reglas de tu cuenta.

## Uso

- Inicia sesión con el PIN en `STUDIO_ADMIN_PIN`.
- Registra la cita con nombre, teléfono, fecha/hora local, concepto y anticipo.
- Los teléfonos de diez dígitos se normalizan con `DEFAULT_COUNTRY_CODE` (por omisión `+52`).
- Un trabajo cron cada 15 minutos busca citas dentro de la ventana configurada por `REMINDER_HOURS_BEFORE`; el bloqueo persistido evita envíos duplicados.
- Los clientes responden `1` para confirmar o `2` para solicitar reagenda.
- La fecha/hora de la cita se envía en UTC ISO-8601 y se muestra en `STUDIO_TIMEZONE`.

## API

- `POST /api/auth/login` valida el PIN y crea cookie HttpOnly SameSite Strict.
- `GET /api/appointments?filter=upcoming|today|needs_attention|all` devuelve citas y contadores por estado.
- `POST /api/appointments` crea una cita.
- `PATCH /api/appointments/:id` actualiza datos o estado; usa `resetReminder: true` junto con una nueva `appointment_at` para reprogramar y reiniciar recordatorios.
- `POST /api/appointments/:id/resend-reminder` reenvía manualmente el recordatorio.
- `GET /api/health` informa disponibilidad.
- `GET` y `POST /webhooks/whatsapp` atienden el reto y los mensajes de Meta.

## Datos y seguridad

Las migraciones SQL numeradas viven en `backend/src/db/migrations`. SQLite opera con WAL. El webhook deduplica por `provider_message_id`; los registros de mensajería y webhooks se almacenan para auditoría. El panel limita solicitudes y protege endpoints mediante JWT en cookie.

Establece `JWT_SECRET` aleatorio, un PIN robusto y TLS en el proxy de producción. No desactives `VERIFY_WEBHOOK_SIGNATURE` fuera de pruebas locales.
