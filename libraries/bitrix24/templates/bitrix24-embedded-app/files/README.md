# bitrix24-embedded-app

> Bitrix24 embedded app — runs inside the portal iframe. Scaffolded by `/bx24:scaffold-app` at 2026-01-01T00:00:00.000Z.

## Quick start

```sh
npm install
npm run dev
```

The dev server starts at `http://localhost:3000`. To test against a real portal, you'll need to:

1. Install the app in your Bitrix24 portal (Applications → Local apps → Add).
2. Set the local URL to the dev server (or a tunnel — `ngrok`, `cloudflared`, etc.).
3. Update `manifest.json`'s INDEX/INSTALL paths to match.

## Project structure

```
bitrix24-embedded-app/
├── app/                     Nuxt v4 source (default `srcDir`)
│   ├── app.vue              root component
│   └── pages/
│       └── index.vue        landing page (calls $b24.callMethod('profile'))
├── manifest.json            Bitrix24 app manifest — UPDATE BEFORE INSTALL
├── nuxt.config.ts           Nuxt config (SSR off; b24jssdk-nuxt module)
├── package.json
├── tsconfig.json
└── README.md (this file)
```

## Configuring scopes

Bitrix24 OAuth scopes go in `manifest.json`'s `SCOPE` field as a comma-separated string. After adding REST calls to your code, run:

```
/bx24:scope-audit
```

The audit reports which scopes your code actually requires versus what `manifest.json` declares — the #1 cause of marketplace submission rejections.

## Finding REST methods

Need a method but don't know the name?

```
/bx24:method-discover "create a deal"
/bx24:method-discover "добавить сделку"   # bilingual
```

## Bitrix24 SDK

This template uses [`@bitrix24/b24jssdk-nuxt`](https://github.com/bitrix24/b24jssdk-nuxt). The module auto-injects `$b24` into the Nuxt app context; use it from any page or component:

```ts
const { $b24 } = useNuxtApp();
const result = await $b24.callMethod('crm.deal.list', {
  filter: { STAGE_ID: 'WON' },
  select: ['ID', 'TITLE', 'OPPORTUNITY'],
});
```

## Source

- Generator: `maestro-bitrix24` plugin → `/bx24:scaffold-app --type embedded`
- Bitrix24 API catalog (REST v1, REST 3.0, Vibe API): query via `/bx24:method-discover`
- Maestro skill (lifted v0.15.5, bilingual EN+RU): `skills/bitrix24/SKILL.md` in the maestro-bitrix24 plugin tree
