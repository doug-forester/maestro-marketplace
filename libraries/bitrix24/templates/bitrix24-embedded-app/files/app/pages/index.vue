<script setup lang="ts">
// Landing page for the embedded app. Uses the b24jssdk-nuxt module's
// `useB24()` composable to interact with the Bitrix24 REST API from
// inside the portal iframe.
//
// The `useB24` composable resolves the auth context automatically from
// the URL params Bitrix24 injects when loading the iframe. See the
// b24jssdk-nuxt docs for the full API.

const { $b24 } = useNuxtApp();

const profile = ref<unknown>(null);
const error = ref<string | null>(null);
const loading = ref(true);

onMounted(async () => {
  try {
    // `profile` is a Common/built-in method — no scope required.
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
    <h1>bitrix24-embedded-app</h1>
    <p class="meta">
      Bitrix24 embedded app · scaffolded 2026-01-01T00:00:00.000Z
    </p>

    <section class="card">
      <h2>Connection check</h2>
      <p v-if="loading">Loading profile…</p>
      <p v-else-if="error" class="error">⚠ {{ error }}</p>
      <pre v-else class="profile">{{ JSON.stringify(profile, null, 2) }}</pre>
    </section>

    <section class="card">
      <h2>Next steps</h2>
      <ol>
        <li>Update <code>manifest.json</code> with your portal's INDEX/INSTALL paths.</li>
        <li>Add the OAuth scopes you need to <code>manifest.json</code>'s SCOPE field.</li>
        <li>Run <code>/bx24:scope-audit</code> to verify the manifest matches your code.</li>
        <li>Use <code>/bx24:method-discover "your task"</code> to find the right REST methods.</li>
      </ol>
    </section>
  </main>
</template>

<style scoped>
main {
  max-width: 720px;
  margin: 0 auto;
}
h1 {
  font-size: 22px;
  margin: 0 0 4px;
}
.meta {
  font-size: 12px;
  color: #6b7280;
  margin: 0 0 24px;
}
.card {
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 16px;
  margin-bottom: 16px;
}
h2 {
  font-size: 14px;
  margin: 0 0 8px;
  color: #374151;
}
.profile {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 4px;
  padding: 12px;
  font-size: 12px;
  overflow-x: auto;
}
.error {
  color: #991b1b;
  background: #fef2f2;
  padding: 10px 14px;
  border-radius: 4px;
  border: 1px solid #fecaca;
}
code {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 3px;
  padding: 1px 4px;
  font-size: 12px;
}
</style>
