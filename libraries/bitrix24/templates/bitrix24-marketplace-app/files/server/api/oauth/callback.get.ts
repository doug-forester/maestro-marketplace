/**
 * OAuth2 callback for the Bitrix24 marketplace install flow.
 *
 * Bitrix24 redirects here after the user grants the app's requested scopes
 * on a target portal. The portal includes `code`, `domain`, `member_id`,
 * and `state` query params; we exchange `code` for an access+refresh token
 * pair via `https://oauth.bitrix.info/oauth/token/`.
 *
 * This is a STUB — the boilerplate logs the params and returns a
 * placeholder. Wire it to your backend (or the b24jssdk-nuxt `useB24Auth`
 * composable) once you have a portal to test against.
 *
 * Required env at deploy:
 *   NUXT_BITRIX24_OAUTH_CLIENT_ID
 *   NUXT_BITRIX24_OAUTH_CLIENT_SECRET
 */
export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const config = useRuntimeConfig();

  // Bitrix24 redirects with these params after consent
  const code = query.code as string | undefined;
  const domain = query.domain as string | undefined;
  const memberId = query.member_id as string | undefined;
  const state = query.state as string | undefined;

  if (!code || !domain) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Missing required OAuth params (code, domain)',
    });
  }

  // ---- TODO: token exchange ----
  // const tokenResponse = await $fetch('https://oauth.bitrix.info/oauth/token/', {
  //   method: 'POST',
  //   body: {
  //     grant_type: 'authorization_code',
  //     client_id: config.bitrix24OauthClientId,
  //     client_secret: config.bitrix24OauthClientSecret,
  //     code,
  //   },
  // });
  // // Persist tokenResponse.{access_token, refresh_token, expires_in, member_id}
  // // keyed by member_id (per-portal) in your database.

  return {
    ok: true,
    received: { code: code.slice(0, 8) + '…', domain, memberId, state },
    note: 'OAuth token exchange not yet implemented — see server/api/oauth/callback.get.ts',
    next: 'Implement the token exchange + persistence, then redirect the user back into the app.',
    config_present: {
      client_id: Boolean(config.bitrix24OauthClientId),
      client_secret: Boolean(config.bitrix24OauthClientSecret),
    },
  };
});
