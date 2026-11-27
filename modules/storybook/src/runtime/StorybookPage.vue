<script setup lang="ts">
import 'devextreme/dist/css/dx.light.css'
import { storybookEntries } from '#build/storybook-catalog.mjs'
import StorybookWorkbench from './StorybookWorkbench.vue'

const route = useRoute()
const entry = computed(() => storybookEntries.find(story => story.name === route.name))

useHead(() => ({ title: entry.value ? `${entry.value.title} Storybook` : 'Storybook' }))
</script>

<template>
  <StorybookWorkbench v-if="entry" :key="entry.name" :entry="entry" />
</template>
