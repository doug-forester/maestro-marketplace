---
governance: deployment
preset: Bitrix24 app
---

<!--
  A preset for Studio's setup form (platform plan R11): the answers for
  governance/deployment-template.md, filled in for an app that runs inside Bitrix24 (a local or Marketplace app). It starts the form;
  the user edits it before anything is sent. Same headings as the template.
-->

# Deployment: [Project name]

> Never write a secret's value here. Name each secret and say where it is kept; this file is committed.

## Rules

- The app's handler URLs MUST be served over HTTPS and reachable by Bitrix24.
- The app's credentials (client ID and secret, or an incoming webhook URL) MUST be kept in the host's secret store, never in the repository.
- The app MUST ask only for the scopes it uses, and the list SHOULD be reviewed with every release.

## Targets and hosting

- [Where the app's server runs, e.g. Cloudflare Workers]; registered in Bitrix24 as [a local app on one portal, or a Marketplace app].

## Environments

| Environment | URL | Deployed from | Who can deploy |
|-------------|-----|---------------|----------------|
| Production | [https://app.example.com] | main | CI only |
| Development | [https://dev.example.com] | develop | CI |

## Configuration and secrets

| Name | Kind | Where it is kept |
|------|------|------------------|
| [BITRIX24_CLIENT_ID] | Secret | Host's secret store |
| [BITRIX24_CLIENT_SECRET] | Secret | Host's secret store |
| [BITRIX24_WEBHOOK_URL] | Secret (for a webhook-based app) | Host's secret store |
| [Scopes] | Configuration | The app's registration in Bitrix24 |

## Pipeline

- Checks (type-check, lint, test) on each pull request; deploy on merge; update the app's registration in Bitrix24 when its handler URLs or scopes change.

## Release and rollback

- Release by deploying the server; a Marketplace app also goes through Bitrix24's review. Roll back by redeploying the previous version.

## Monitoring

- Logs of calls to and from Bitrix24, with alerts on authorisation failures and on the REST API's rate-limit errors.
