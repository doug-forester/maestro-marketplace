# bitrix24-webhook-app

> Bitrix24 outbound webhook handler — server-only Nuxt v4 app that receives event POSTs from a Bitrix24 portal. Scaffolded by `/bx24:scaffold-app` at 2026-01-01T00:00:00.000Z.

## What this is

This template is **not** an in-portal app. It's a deployable HTTP service that Bitrix24 calls when configured events fire (deal added, task updated, contact deleted, etc.). It has no UI — only a single server route at `POST /api/bitrix24-webhook`.

Use this when you need to react to Bitrix24 events from outside the portal — for example, syncing CRM data to another system, posting to Slack on stage changes, or triggering long-running batch jobs.

## Quick start

```sh
npm install
cp .env.example .env       # then paste the application_token from the portal
npm run dev                # starts on :3000
```

Test the handler locally with curl (replace `<token>` with the value in `.env`):

```sh
curl -X POST 'http://localhost:3000/api/bitrix24-webhook?application_token=<token>' \
  -H 'Content-Type: application/json' \
  -d '{"event":"ONCRMDEALADD","data":{"FIELDS":{"ID":"1"}},"ts":"1714492800"}'
```

You should get back `{ "ok": true, "event": "ONCRMDEALADD", ... }`. A wrong or missing token returns `401`.

## Registering the webhook in Bitrix24

1. In your Bitrix24 portal, go to **Applications → Webhooks → Outbound webhook**.
2. Click **Add webhook**.
3. Set **Handler URL** to your deployed URL — e.g. `https://your-host.example.com/api/bitrix24-webhook`. Bitrix24 requires HTTPS for production webhooks.
4. Select the event(s) to subscribe to (e.g., `ONCRMDEALADD`, `ONTASKUPDATE`). See [event reference](https://apidocs.bitrix24.com/api-reference/events/).
5. Save. Bitrix24 generates an `application_token` and shows it ONCE — copy it immediately.
6. Paste that token into your deploy env as `NUXT_BITRIX24_WEBHOOK_SECRET`.

If you lose the token, regenerate it by recreating the webhook (it cannot be retrieved later).

## Security model

Each incoming request must include `?application_token=<secret>` (or `auth.application_token` in the body for OAuth-based subscriptions). The handler compares it against `NUXT_BITRIX24_WEBHOOK_SECRET` using a **constant-time** comparison (`server/utils/verify-signature.ts`) to avoid timing-attack signal leakage. Mismatch → `401`.

If `NUXT_BITRIX24_WEBHOOK_SECRET` is unset at deploy time, the handler returns `500` rather than accepting unauthenticated events. **Do not** disable this check.

## Project structure

```
bitrix24-webhook-app/
├── server/
│   ├── api/
│   │   └── bitrix24-webhook.post.ts   POST handler — verify + dispatch
│   └── utils/
│       └── verify-signature.ts        constant-time token check
├── nuxt.config.ts                     ssr: false, nitro node-server preset
├── package.json                       no b24jssdk-nuxt — server-only
├── tsconfig.json
└── README.md
```

There is intentionally **no** `app/` directory and no client routes — Nuxt is here for Nitro's server-route infrastructure and the dev experience, not for SSR or any UI.

## Adding event handlers

Edit `server/api/bitrix24-webhook.post.ts`. The TODO block shows the dispatch pattern:

```ts
if (eventCode === 'ONCRMDEALADD') {
  await handleDealAdd(data as { FIELDS: { ID: string } });
}
```

Bitrix24 expects a `200` response within ~10 seconds. For longer work, queue it (BullMQ, Cloudflare Queues, AWS SQS, etc.) and return `200` synchronously after enqueueing.

## Deployment

The Nitro preset is `node-server`, so `npm run build` produces a Node-compatible bundle in `.output/`. Deploy targets that work without changes: any Node 20+ host (Render, Fly, Railway, plain VM, Docker). For serverless targets, change `nitro.preset` in `nuxt.config.ts` to `vercel`, `cloudflare-pages`, etc.

## Source

- Generator: `maestro-bitrix24` plugin → `/bx24:scaffold-app --type webhook`
- Bitrix24 events reference: <https://apidocs.bitrix24.com/api-reference/events/>
- Outbound webhook docs: <https://apidocs.bitrix24.com/api-reference/common/system/event-bind.html>
