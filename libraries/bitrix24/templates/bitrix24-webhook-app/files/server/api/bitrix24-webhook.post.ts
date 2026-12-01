/**
 * Bitrix24 outbound webhook handler.
 *
 * Bitrix24 calls this endpoint via POST whenever one of the registered
 * events fires (configured in the portal at Applications → Webhooks →
 * Outbound). The portal includes an `application_token` query param that
 * matches the secret you saved when creating the webhook — verify it on
 * every request, otherwise an attacker can spoof events.
 *
 * Bitrix24 sends events as `application/x-www-form-urlencoded`, NOT JSON.
 * The shape (after parsing) looks like:
 *
 *   {
 *     event: 'ONCRMDEALADD',          // event code
 *     event_handler_id: '42',
 *     data: { FIELDS: { ID: '123' } }, // event-specific payload
 *     ts: '1714492800',                // unix timestamp
 *     auth: {                          // optional — only for OAuth-based
 *       access_token: '...',           // event subscriptions, not for
 *       expires_in: '3600',            // simple outbound webhooks
 *       scope: 'crm',
 *       domain: 'portal.bitrix24.com',
 *       server_endpoint: '...',
 *       status: 'L',
 *       client_endpoint: '...',
 *       member_id: '...',
 *       refresh_token: '...',
 *       application_token: '...',
 *     },
 *   }
 *
 * For event reference: https://apidocs.bitrix24.com/api-reference/events/
 */
import { verifyBitrix24Signature } from '../utils/verify-signature';

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig();
  const expectedSecret = config.bitrix24WebhookSecret;

  if (!expectedSecret) {
    // Misconfigured deploy — fail loud, never accept anonymous events
    throw createError({
      statusCode: 500,
      statusMessage:
        'Server is missing NUXT_BITRIX24_WEBHOOK_SECRET. Refusing to process webhook.',
    });
  }

  // Bitrix24 sends application_token in the query string for outbound
  // webhooks (and in the body for OAuth event subscriptions). Check both.
  const query = getQuery(event);
  const rawBody = await readBody<unknown>(event).catch(() => null);
  const body =
    rawBody && typeof rawBody === 'object'
      ? (rawBody as Record<string, unknown>)
      : {};

  const queryToken =
    typeof query.application_token === 'string'
      ? query.application_token
      : undefined;
  const bodyToken =
    typeof body.auth === 'object' && body.auth !== null
      ? (body.auth as Record<string, unknown>).application_token
      : undefined;

  const receivedToken =
    queryToken ?? (typeof bodyToken === 'string' ? bodyToken : undefined);

  if (!verifyBitrix24Signature(receivedToken, expectedSecret)) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Invalid or missing application_token',
    });
  }

  // Parsed event envelope
  const eventCode = typeof body.event === 'string' ? body.event : 'UNKNOWN';
  const data = body.data ?? {};
  const ts = body.ts;

  console.log(
    `[bitrix24-webhook] ${eventCode} @ ${ts} —`,
    JSON.stringify(data).slice(0, 200),
  );

  // ---- TODO: dispatch by event code ----
  // Example:
  //   if (eventCode === 'ONCRMDEALADD') {
  //     await handleDealAdd(data as { FIELDS: { ID: string } });
  //   }
  //
  // Bitrix24 expects a 200 response within ~10 seconds; for longer work
  // queue it (BullMQ, Cloudflare Queues, etc.) and ack synchronously.

  return {
    ok: true,
    event: eventCode,
    received_at: new Date().toISOString(),
  };
});
