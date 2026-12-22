<template>
  <UCard data-testid="dashboard-switch-ports">
    <template #header>
      <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 class="text-sm font-semibold">{{ $t('dashboard.switchPorts') }}</h2>
        <div class="flex items-center gap-3 text-xs text-muted">
          <span class="flex items-center gap-1.5"><span class="h-2 w-2 rounded-full bg-green-500" aria-hidden="true" />{{ $t('legend.up') }}</span>
          <span class="flex items-center gap-1.5"><span class="h-2 w-2 rounded-full bg-neutral-300 dark:bg-neutral-600" aria-hidden="true" />{{ $t('legend.down') }}</span>
          <span class="flex items-center gap-1.5"><span class="h-2 w-2 rounded-full bg-red-500" aria-hidden="true" />{{ $t('legend.disabled') }}</span>
        </div>
      </div>
    </template>

    <SharedEmptyState
      v-if="!switches.length"
      icon="i-heroicons-server-stack"
      :title="$t('dashboard.switchPorts')"
      :description="$t('dashboard.switchPortsEmpty')"
    />
    <ul v-else class="divide-y divide-default">
      <li v-for="sw in visible" :key="sw.id" class="first:-mt-2 last:-mb-2">
        <NuxtLink
          :to="`/sites/${siteId}/switches/${sw.id}`"
          class="grid min-h-11 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 py-2 text-sm transition-colors hover:text-primary-700 focus-visible:outline-2 focus-visible:outline-primary-700 sm:grid-cols-[minmax(0,2fr)_6.5rem_minmax(0,3fr)_6rem] dark:hover:text-primary-400 dark:focus-visible:outline-primary"
        >
          <span class="flex min-w-0 items-center gap-2">
            <DashboardFavoriteStar v-if="sw.is_favorite" />
            <span class="min-w-0 break-words font-medium">{{ sw.name }}</span>
          </span>
          <span class="justify-self-end sm:justify-self-start">
            <UBadge v-if="sw.role" :color="roleColor(sw.role)" variant="subtle" size="xs">{{ $t(`switches.roles.${sw.role}`) }}</UBadge>
          </span>
          <template v-if="sw.total">
            <span
              class="flex h-2 overflow-hidden rounded-full bg-neutral-300 dark:bg-neutral-600"
              role="img"
              :aria-label="$t('dashboard.portsBreakdown', { name: sw.name, up: sw.up, down: sw.down, disabled: sw.disabled })"
              :title="$t('dashboard.portsBreakdown', { name: sw.name, up: sw.up, down: sw.down, disabled: sw.disabled })"
            >
              <span v-if="sw.up" class="h-full bg-green-500" :style="{ width: `${sw.up / sw.total * 100}%` }" data-segment="up" />
              <span v-if="sw.disabled" class="ml-auto h-full bg-red-500" :style="{ width: `${sw.disabled / sw.total * 100}%` }" data-segment="disabled" />
            </span>
            <span class="text-right font-mono text-xs tabular-nums text-toned">{{ $t('dashboard.portsUp', { up: sw.up, total: sw.total }) }}</span>
          </template>
          <span v-else class="col-span-2 text-right text-xs text-muted">{{ $t('dashboard.noPorts') }}</span>
        </NuxtLink>
      </li>
    </ul>
    <DashboardShowAllButton v-if="sorted.length > limit" v-model="showAll" :count="sorted.length" />
  </UCard>
</template>

<script setup lang="ts">
import type { DashboardSwitchPorts } from '~~/types/dashboard'

const props = defineProps<{ switches: DashboardSwitchPorts[], siteId: string }>()

const showAll = ref(false)
const sorted = computed(() => sortByFavoriteAndUsage(props.switches, sw => sw.total ? sw.up / sw.total : 0))
const limit = computed(() => dashboardRowLimit(props.switches))
const visible = computed(() => showAll.value ? sorted.value : sorted.value.slice(0, limit.value))

type BadgeColor = 'error' | 'info' | 'success' | 'warning' | 'neutral'
function roleColor(role: string): BadgeColor {
  const map: Record<string, BadgeColor> = { core: 'error', distribution: 'info', access: 'success', management: 'warning' }
  return map[role] || 'neutral'
}
</script>
