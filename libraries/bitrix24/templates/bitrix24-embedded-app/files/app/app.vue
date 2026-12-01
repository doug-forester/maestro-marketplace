<script setup lang="ts">
// Top-level app shell. Nuxt v4 puts source under `app/` by default.
useHead({
  title: 'bitrix24-embedded-app',
});
</script>

<template>
  <div class="app">
    <NuxtPage />
  </div>
</template>

<style>
:root {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
  color: #1f2937;
  background: #ffffff;
}
* {
  box-sizing: border-box;
}
body {
  margin: 0;
}
.app {
  padding: 16px;
}
</style>
