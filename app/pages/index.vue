<script setup lang="ts">
import { storybookEntries } from '#build/storybook-catalog.mjs'

useHead({ title: 'DevExtreme Storybook' })
</script>

<template>
  <main class="catalog">
    <h1>DevExtreme Storybook</h1>
    <p><NuxtLink to="/chatgpt">ChatGPT 對話與 WebMCP</NuxtLink></p>
    <ul v-if="storybookEntries.length">
      <li v-for="entry in storybookEntries" :key="entry.name">
        <NuxtLink :to="{ name: entry.name }">{{ entry.title }}</NuxtLink>
      </li>
    </ul>
    <p v-else>尚未註冊元件 story。</p>
  </main>
</template>

<style scoped>
.catalog {
  max-width: 1120px;
  margin-inline: auto;
  padding: clamp(16px, 4vw, 40px);
  color: #172235;
  font-family: system-ui, sans-serif;
}

.catalog ul {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
  gap: 8px;
  padding: 0;
  list-style: none;
}

.catalog a {
  display: block;
  padding: 8px 10px;
  border: 1px solid #dce3ee;
  border-radius: 6px;
  color: #244dc5;
}
</style>
