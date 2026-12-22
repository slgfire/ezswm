<template>
  <button
    type="button"
    class="mt-3 flex min-h-9 w-full items-center justify-center gap-1 rounded-md text-xs text-muted transition-colors hover:text-primary-700 focus-visible:outline-2 focus-visible:outline-primary-700 dark:hover:text-primary-400 dark:focus-visible:outline-primary"
    @click="expanded = !expanded"
  >
    <UIcon :name="expanded ? 'i-heroicons-chevron-up' : 'i-heroicons-chevron-down'" class="h-3 w-3" aria-hidden="true" />
    {{ expanded ? $t('common.showLess') : $t('common.showAll', { count }) }}
  </button>
</template>

<script setup lang="ts">
defineProps<{ count: number }>()
const expanded = defineModel<boolean>({ required: true })
</script>
