# bitrix24-marketplace-app

> Bitrix24 marketplace app — paid app distributed via the Bitrix24 marketplace. Scaffolded by `/bx24:scaffold-app` at 2026-01-01T00:00:00.000Z.

## Quick start

```sh
npm install
cp .env.example .env       # then edit with real OAuth credentials
npm run dev
```

## Pre-submission checklist

The Bitrix24 marketplace review process is strict. Before submitting:

- [ ] `manifest.json`: NAME, DESCRIPTION, VERSION populated
- [ ] `manifest.json`: SCOPE matches what your code calls — verify with `/bx24:scope-audit`
- [ ] `manifest.json`: PRICE + PERIOD set (or `null` for free)
- [ ] `.env`: `NUXT_BITRIX24_OAUTH_CLIENT_ID` + `_SECRET` populated from the portal admin
- [ ] OAuth callback (`server/api/oauth/callback.get.ts`) implements token exchange + persistence
- [ ] Subscription validation logic in place (if PRICE is set)
- [ ] Documented installation flow (screenshots + 1-paragraph user instructions)
- [ ] App icon + screenshots ready for marketplace listing

## OAuth2 flow

```
Bitrix24 portal              bitrix24-marketplace-app
       │                            │
       │   1. User clicks Install   │
       │ ─────────────────────────► │
       │   redirect to portal's     │
       │   consent screen            │
       │                            │
       │   2. User grants scopes    │
       │ ─◄─────────────────────────│
       │   redirect to              │
       │   /api/oauth/callback      │
       │   with ?code=&domain=      │
       │                            │
       │   3. Exchange code         │
       │ ─◄─────────────────────────│ POST oauth.bitrix.info/oauth/token/
       │ ──────────────────────────►│ { access_token, refresh_token }
       │                            │
       │   4. Use access_token for  │
       │      REST calls            │
       │ ◄──────────────────────────│
```

The boilerplate's `server/api/oauth/callback.get.ts` is a stub — implement the token exchange + persistence per your backend. Tokens are short-lived (~1 hour); refresh via the saved `refresh_token`.

## Project structure

```
bitrix24-marketplace-app/
├── app/                          Nuxt v4 in-portal UI (SPA, iframe-rendered)
│   ├── app.vue
│   └── pages/
│       └── index.vue
├── server/
│   └── api/
│       └── oauth/
│           └── callback.get.ts   OAuth2 token-exchange stub
├── manifest.json                 marketplace manifest — populate pricing!
├── nuxt.config.ts                node-server preset (server routes enabled)
├── package.json
├── tsconfig.json
└── README.md
```

## Source

- Generator: `maestro-bitrix24` plugin → `/bx24:scaffold-app --type marketplace`
- Bitrix24 OpenAPI: query via `/bx24:method-discover`
- Marketplace docs: <https://apidocs.bitrix24.com/>
