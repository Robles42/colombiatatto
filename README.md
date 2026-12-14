# ColombiaTatto - MVP de agenda por WhatsApp

MVP modular para registrar citas, enviar recordatorios y procesar confirmaciones o solicitudes de reagenda por WhatsApp. El backend usa Node.js 22, TypeScript estricto, Fastify, Zod y SQLite en modo WAL. El frontend es una PWA React + Vite con interfaz oscura y adaptable a móvil.

## Requisitos

- Node.js 22 LTS y npm
- Docker y Docker Compose para el despliegue en contenedores
- Credenciales de WhatsApp Cloud API para mensajería productiva

## Desarrollo local

```bash
cp .env.example .env
npm install
npm run dev
```

En Windows PowerShell usa el mismo flujo con `Copy-Item .env.example .env`; los scripts npm no dependen de sintaxis específica de Bash. En Linux puedes usar `cp` como se muestra arriba. `npm run dev` inicia backend y frontend con un coordinador multiplataforma.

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

El backend escucha en `http://localhost:3000` y Vite en `http://localhost:5173`. El PIN inicial de desarrollo es `1234`; cambia `STUDIO_ADMIN_PIN` antes de exponer el servicio. El archivo `.env` está excluido de Git.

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
