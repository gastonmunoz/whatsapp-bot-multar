# MultAR

> Mandá foto de la multa y te digo si pagás con descuento o impugnás (con escrito listo).

Bot WhatsApp que decodifica multas de tránsito de CABA + Pcia. Bs. As., explica el plazo voluntario y descuento del 50%, y genera escritos de descargo modelo basados en causales típicas (Ley 24.449).

## Conversación de ejemplo

```
Usuario: hola, me llegó una multa, no entiendo nada
Bot: Hola! Mandame foto del acta o el PDF entero y te lo desgloso 📸
Usuario: [PDF cédula notificación CABA]
Bot:
🚗 Dominio: AB123CD
📍 Lugar: Av. 9 de Julio y Belgrano, CABA
📅 Fecha infracción: 14/04/2026
⚖️ Artículo: 6.1.61 (exceso de velocidad)
💰 Monto: $187.400 (con descuento 50%: $93.700)

⏰ Plazo voluntario hasta: 24/05/2026

🔍 ¿Impugnable?
MEDIA: la foto del radar no muestra dominio nítido.

¿Qué hacemos?
1️⃣ Pagar con descuento
2️⃣ Generar escrito de descargo
3️⃣ Avisame antes del vencimiento
```

## Stack

- NestJS 10 + TypeScript strict
- Anthropic SDK — Sonnet 4.5 (vision + escritos), Haiku 4.5 (intents)
- Kapso WhatsApp Business API
- @nestjs/schedule (cron diario para recordatorios)
- Vercel serverless (entry `api/index.ts`)

## Setup local

```bash
npm install
cp .env.example .env
# completá ANTHROPIC_API_KEY y KAPSO_*
npm run start:dev
```

## Probar sin Kapso (curl)

```bash
curl -X POST http://localhost:3000/api/test \
  -H "Content-Type: application/json" \
  -d '{"phone":"+5491150000000","message":"hola, me llegó una multa de $187.400 por exceso de velocidad"}'
```

Endpoint health:

```bash
curl http://localhost:3000/
```

## Conectar a Kapso

1. En Kapso, crear webhook apuntando a `https://<deploy-url>/api/webhook`.
2. Setear `KAPSO_WEBHOOK_SECRET` en Kapso y en variables de entorno Vercel — el bot valida HMAC SHA256 sobre el body.
3. Activar el número de WhatsApp dedicado y mandar un mensaje de prueba.

## Variables de entorno requeridas (Vercel)

- `ANTHROPIC_API_KEY`
- `KAPSO_API_KEY`
- `KAPSO_WEBHOOK_SECRET`
- `KAPSO_BASE_URL` (default `https://api.kapso.ai`)
- `NODE_ENV=production`

## MVP sin persistencia

Estado en memoria (`Map<phone, ConversationState>`). Se reinicia con cada cold start de Vercel. Para producción agregar Supabase/Redis. El plazo de los recordatorios cron se pierde con cold start — para producción persistir.

## Tests

```bash
npm test
```
