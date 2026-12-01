<script setup lang="ts">
const { $b24 } = useNuxtApp();

const profile = ref<unknown>(null);
const error = ref<string | null>(null);
const loading = ref(true);

onMounted(async () => {
  try {
    const res = await $b24.callMethod('profile', {});
    profile.value = res.getData();
  } catch (err) {
    error.value = err instanceof Error ? err.message : String(err);
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <main>
    <h1>bitrix24-marketplace-app</h1>
    <p class="meta">
      Bitrix24 marketplace app · scaffolded 2026-01-01T00:00:00.000Z
    </p>

    <section class="card">
      <h2>Connection check</h2>
      <p v-if="loading">Loading profile…</p>
      <p v-else-if="error" class="error">⚠ {{ error }}</p>
      <pre v-else class="profile">{{ JSON.stringify(profile, null, 2) }}</pre>
    </section>

    <section class="card">
      <h2>Marketplace checklist</h2>
      <ol>
        <li>Update <code>manifest.json</code>: NAME, DESCRIPTION, VERSION, PRICE/PERIOD.</li>
        <li>Configure OAuth2 — set <code>NUXT_BITRIX24_OAUTH_CLIENT_ID</code> + <code>_SECRET</code> at deploy.</li>
        <li>Implement subscription validation in <code>server/api/oauth/callback.ts</code>.</li>
        <li>Run <code>/bx24:scope-audit</code> before submission — drift = automatic rejection.</li>
        <li>Submit at: Bitrix24 portal → Marketplace → For developers.</li>
      </ol>
    </section>
  </main>
</template>

<style scoped>
main { max-width: 720px; margin: 0 auto; }
h1 { font-size: 22px; margin: 0 0 4px; }
.meta { font-size: 12px; color: #6b7280; margin: 0 0 24px; }
.card {
  background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 6px;
  padding: 16px; margin-bottom: 16px;
}
h2 { font-size: 14px; margin: 0 0 8px; color: #374151; }
.profile {
  background: #fff; border: 1px solid #e5e7eb; border-radius: 4px;
  padding: 12px; font-size: 12px; overflow-x: auto;
}
.error {
  color: #991b1b; background: #fef2f2; padding: 10px 14px;
  border-radius: 4px; border: 1px solid #fecaca;
}
code {
  background: #fff; border: 1px solid #e5e7eb; border-radius: 3px;
  padding: 1px 4px; font-size: 12px;
}
</style>
