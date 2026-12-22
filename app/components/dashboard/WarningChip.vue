<template>
  <div class="flex min-h-11 max-w-full items-stretch overflow-hidden rounded-md border border-default bg-default text-sm sm:min-h-9">
    <component
      :is="warning.to ? NuxtLink : 'div'"
      :to="warning.to"
      class="flex min-w-0 flex-1 items-center gap-2 px-2.5 py-1.5 text-default"
      :class="{ 'transition-colors hover:text-primary-700 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-700 dark:hover:text-primary-400 dark:focus-visible:outline-primary': warning.to }"
    >
      <span class="h-2 w-2 shrink-0 rounded-full" :class="TONES[warning.tone]" aria-hidden="true" />
      <span class="min-w-0 break-words">{{ warning.text }}</span>
    </component>
    <button
      v-if="warning.dismissal"
      type="button"
      class="flex w-11 shrink-0 items-center justify-center border-l border-default text-muted transition-colors hover:bg-elevated hover:text-default focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-700 disabled:opacity-50 sm:w-9 dark:focus-visible:outline-primary"
      :disabled="busy"
      :aria-label="actionLabel"
      :title="actionLabel"
      @click="emit('toggle')"
    >
      <UIcon :name="hiddenWarning ? 'i-heroicons-eye' : 'i-heroicons-eye-slash'" class="h-4 w-4" aria-hidden="true" />
    </button>
  </div>
</template>

<script lang="ts">
import type { DismissedWarning } from '~~/types/dashboard'

export interface DashboardWarning {
  key: string
  tone: 'error' | 'warning' | 'info'
  text: string
  to?: string
  /** Set when the user may hide this warning. */
  dismissal?: DismissedWarning
}
</script>

<script setup lang="ts">
const NuxtLink = resolveComponent('NuxtLink')
const TONES = { error: 'bg-red-500', warning: 'bg-amber-500', info: 'bg-gray-500' }

const props = defineProps<{ warning: DashboardWarning, hiddenWarning?: boolean, busy?: boolean }>()
const emit = defineEmits<{ toggle: [] }>()

const { t } = useI18n()
const actionLabel = computed(() =>
  t(props.hiddenWarning ? 'dashboard.unhideWarning' : 'dashboard.hideWarning', { warning: props.warning.text })
)
</script>
