<template>
  <div class="p-4 sm:p-6">
    <div class="mb-5 flex flex-wrap items-start justify-between gap-4 sm:mb-6">
      <div class="min-w-0">
        <h1 class="text-2xl font-bold">{{ $t('nav.dashboard') }}</h1>
        <p class="mt-1 text-sm text-muted">{{ $t('dashboard.description') }}</p>
      </div>
      <!-- New objects need one target site, so "All sites" has no shortcuts -->
      <div v-if="canEditInfrastructure && siteId !== 'all' && !loading && !loadError && hasSomeData" class="flex w-full gap-2 sm:w-auto" data-testid="dashboard-actions">
        <UButton :to="`/sites/${siteId}/switches/create`" icon="i-heroicons-plus" color="neutral" variant="outline" class="min-h-11 flex-1 justify-center sm:min-h-9 sm:flex-none">
          {{ $t('switches.create') }}
        </UButton>
        <UButton :to="`/sites/${siteId}/subnets/create`" icon="i-heroicons-plus" color="neutral" variant="outline" class="min-h-11 flex-1 justify-center sm:min-h-9 sm:flex-none">
          {{ $t('networks.create') }}
        </UButton>
      </div>
    </div>

    <div v-if="loading" class="text-muted">{{ $t('common.loading') }}</div>

    <div v-else-if="loadError" class="mt-6" role="alert" data-testid="dashboard-load-error">
      <SharedEmptyState
        icon="i-heroicons-exclamation-triangle"
        :title="$t('dashboard.loadErrorTitle')"
        :description="$t('dashboard.loadErrorDescription')"
      >
        <template #action>
          <UButton icon="i-heroicons-arrow-path" color="neutral" variant="outline" :loading="loading" @click="loadStats">
            {{ $t('common.retry') }}
          </UButton>
        </template>
      </SharedEmptyState>
    </div>

    <div v-else-if="stats && hasSomeData" class="space-y-4 sm:space-y-5">
      <DashboardWarnings v-model:dismissed="stats.dismissedWarnings" :stats="stats" :site-id="siteId" />

      <!-- KPI tiles: label row on top, one large neutral number with context; icons carry the accent color -->
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4" data-testid="dashboard-kpis">
        <NuxtLink
          v-for="kpi in kpis"
          :key="kpi.key"
          :to="kpi.to"
          class="stagger-item card-glow group flex min-h-11 flex-col gap-3 rounded-lg bg-default p-3.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700 sm:p-4 dark:focus-visible:outline-primary"
          :data-testid="`dashboard-kpi-${kpi.key}`"
        >
          <!-- Phones: icon above the label so long labels get the full tile width -->
          <div class="flex flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:gap-2">
            <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-md" :class="kpi.iconBg">
              <UIcon :name="kpi.icon" class="h-4 w-4" :class="kpi.iconColor" aria-hidden="true" />
            </span>
            <span class="min-w-0 text-xs font-medium leading-tight text-muted sm:text-sm" data-testid="dashboard-kpi-label">{{ kpi.label }}</span>
            <UIcon name="i-heroicons-chevron-right" class="ml-auto hidden h-4 w-4 shrink-0 text-dimmed transition-transform group-hover:translate-x-0.5 group-hover:text-muted sm:block" aria-hidden="true" />
          </div>
          <div class="flex flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-2.5">
            <span class="font-display text-2xl font-bold tabular-nums leading-none text-highlighted sm:text-3xl" data-testid="dashboard-kpi-value">{{ kpi.value }}</span>
            <span v-if="kpi.detail" class="text-xs text-muted" data-testid="dashboard-kpi-detail">{{ kpi.detail }}</span>
          </div>
        </NuxtLink>
      </div>

      <!-- Health row: port usage per switch next to IP utilization; favorites lead both lists -->
      <div class="grid grid-cols-1 gap-4 lg:grid-cols-5 lg:gap-5">
        <DashboardSwitchPorts class="stagger-item lg:col-span-3" :ui="cardUi" :switches="stats.switchPorts" :site-id="siteId" />

        <UCard class="stagger-item lg:col-span-2" :ui="cardUi" data-testid="dashboard-ip-utilization">
          <template #header>
            <div class="flex items-center justify-between gap-2">
              <h2 class="text-sm font-semibold">{{ $t('dashboard.ipUtilization') }}</h2>
              <span v-if="stats.networkUtilization.length" class="text-xs text-muted">{{ $t('dashboard.subnetCount', stats.networkUtilization.length) }}</span>
            </div>
          </template>
          <SharedEmptyState
            v-if="!stats.networkUtilization.length && !stats.untrackedFavorites.length"
            icon="i-heroicons-globe-alt"
            :title="$t('dashboard.ipUtilization')"
            :description="$t('dashboard.ipUtilizationEmpty')"
          />
          <div v-else class="space-y-2.5">
            <!-- Favorites excluded from utilization stay reachable, without a percentage -->
            <div v-for="net in stats.untrackedFavorites" :key="net.id" class="flex flex-wrap items-center gap-x-2">
              <DashboardFavoriteStar />
              <NuxtLink :to="`/sites/${siteId}/subnets/${net.slug}`" class="min-w-0 flex-1 truncate text-sm hover:text-primary-700 dark:hover:text-primary-400">{{ net.name }}</NuxtLink>
              <code class="shrink-0 font-mono text-[11px] text-toned">{{ net.subnet }}</code>
              <span class="shrink-0 text-xs text-muted">{{ $t('dashboard.untracked') }}</span>
            </div>
            <div v-for="net in visibleUtilization" :key="net.id">
              <div class="flex items-center gap-2">
                <DashboardFavoriteStar v-if="net.is_favorite" />
                <span v-if="net.vlan_color" class="h-2 w-2 shrink-0 rounded-full" :style="{ backgroundColor: net.vlan_color }" />
                <NuxtLink :to="`/sites/${siteId}/subnets/${net.slug}`" class="min-w-0 flex-1 truncate text-sm hover:text-primary-700 dark:hover:text-primary-400">{{ net.name }}</NuxtLink>
                <code class="shrink-0 font-mono text-[11px] text-toned">{{ net.subnet }}</code>
                <span class="w-10 shrink-0 text-right font-mono text-xs tabular-nums" :class="net.percentage > 80 ? 'text-red-700 dark:text-red-400' : net.percentage > 50 ? 'text-yellow-800 dark:text-yellow-400' : 'text-muted'">{{ net.percentage }}%</span>
              </div>
              <div class="mt-1 flex h-1.5 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700">
                <div class="h-full transition-all" :class="net.percentage > 80 ? 'bg-red-500' : 'bg-primary-500'" :style="{ width: `${Math.min(net.percentage, 100)}%` }" />
                <div v-if="net.dhcp_percent > 0" class="h-full bg-blue-500/60 transition-all" :style="{ width: `${Math.min(net.dhcp_percent, 100 - net.percentage)}%` }" />
                <div v-if="net.reserved_percent > 0" class="h-full bg-yellow-500/50 transition-all" :style="{ width: `${Math.min(net.reserved_percent, 100 - net.percentage - net.dhcp_percent)}%` }" />
              </div>
            </div>
          </div>
          <DashboardShowAllButton v-if="sortedUtilization.length > utilizationLimit" v-model="showAllNetworks" :count="sortedUtilization.length" />
          <div v-if="canEditInfrastructure && stats.networkUtilization.length > 0 && stats.networkUtilization.length <= 1" class="mt-3 flex items-center gap-2 text-xs text-toned">
            <UIcon name="i-heroicons-light-bulb" class="h-3.5 w-3.5 text-yellow-500" />
            <NuxtLink :to="`/sites/${siteId}/subnets/create`" class="hover:text-primary-700 dark:hover:text-primary-400">{{ $t('dashboard.addSubnetsHint') }}</NuxtLink>
          </div>
          <template v-if="stats.networkUtilization.some(n => n.dhcp_percent > 0 || n.reserved_percent > 0)" #footer>
            <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-muted">
              <span class="flex items-center gap-1"><span class="inline-block h-2 w-2 rounded-full bg-primary-500" /> {{ $t('networks.infoBar.allocated') }}</span>
              <span class="flex items-center gap-1"><span class="inline-block h-2 w-2 rounded-full bg-blue-500/60" /> {{ $t('networks.ranges.types.dhcp') }}</span>
              <span class="flex items-center gap-1"><span class="inline-block h-2 w-2 rounded-full bg-yellow-500/50" /> {{ $t('networks.ranges.types.reserved') }}</span>
              <span class="flex items-center gap-1"><span class="inline-block h-2 w-2 rounded-full bg-gray-500/30" /> {{ $t('common.free') }}</span>
            </div>
          </template>
        </UCard>
      </div>

      <!-- Recent Activity -->
      <UCard v-if="stats.recentActivity.length" class="stagger-item" :ui="cardUi" data-testid="dashboard-activity">
        <template #header><h2 class="text-sm font-semibold">{{ $t('dashboard.recentActivity') }}</h2></template>
        <div class="space-y-1">
          <div v-for="entry in stats.recentActivity" :key="entry.id" class="rounded px-1 py-1.5 text-sm alt-row">
            <div class="flex items-center gap-2">
              <span
                class="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded"
                :class="entry.action === 'create' ? 'bg-green-500/15 text-green-500' : entry.action === 'delete' ? 'bg-red-500/15 text-red-500' : 'bg-primary-500/15 text-primary-500'"
              >
                <UIcon
                  :name="entry.action === 'create' ? 'i-heroicons-plus' : entry.action === 'delete' ? 'i-heroicons-minus' : 'i-heroicons-pencil'"
                  class="h-3 w-3"
                />
              </span>
              <span class="font-mono text-xs text-toned">{{ entry.entity_type }}</span>
              <NuxtLink
                v-if="activityLink(entry)"
                :to="activityLink(entry)"
                class="truncate font-medium hover:text-primary-700 dark:hover:text-primary-400"
              >{{ entry.entity_name }}</NuxtLink>
              <span v-else class="truncate font-medium">{{ entry.entity_name }}</span>
              <span class="ml-auto shrink-0 text-xs text-toned">{{ relTime(entry.timestamp) }}</span>
            </div>
            <div v-if="activityDetail(entry)" class="ml-7 mt-0.5 truncate text-xs text-muted">{{ activityDetail(entry) }}</div>
          </div>
        </div>
      </UCard>
    </div>

    <!-- Empty state -->
    <div v-else class="mt-6">
      <SharedEmptyState
        icon="i-heroicons-server-stack"
        :title="$t('dashboard.emptyTitle')"
        :description="$t('dashboard.emptyDescription')"
      >
        <template #action>
          <UButton v-if="canEditInfrastructure" :to="`/sites/${siteId}/switches/create`" icon="i-heroicons-plus">
            {{ $t('switches.create') }}
          </UButton>
        </template>
      </SharedEmptyState>
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatActivitySummary as _formatActivitySummary } from '~/utils/activityFormat'
import { relativeTime as _relativeTime } from '~/utils/timeFormat'
import type { ActivityEntry } from '~~/types/activity'
import type { DashboardActivity, DashboardStats } from '~~/types/dashboard'

const { t, n } = useI18n()

const activityDetail = (entry: DashboardActivity) =>
  entry.count > 1 ? t('dashboard.changeCount', entry.count) : _formatActivitySummary(entry, t)
const relTime = (ts: string) => _relativeTime(ts, t)
const route = useRoute()
const siteId = computed(() => route.params.siteId as string)
const { canEditInfrastructure } = useAuth()
useHead({ title: 'Dashboard' })

const stats = ref<DashboardStats | null>(null)
const loading = ref(true)
const loadError = ref(false)

const hasSomeData = computed(() =>
  stats.value && (stats.value.counts.switches > 0 || stats.value.counts.vlans > 0 || stats.value.counts.networks > 0)
)

// Compact, consistent section cards
const cardUi = { header: 'px-4 py-3 sm:px-5', body: 'p-4 sm:p-5', footer: 'px-4 py-2.5 sm:px-5' }

const kpis = computed(() => {
  if (!stats.value) return []
  const { counts, portStatus, highUsageNetworks, orphanVlans } = stats.value
  const base = `/sites/${siteId.value}`
  const totalPorts = portStatus.up + portStatus.down + portStatus.disabled
  return [
    {
      key: 'switches', to: `${base}/switches`, label: t('dashboard.switchCount'), value: counts.switches,
      detail: totalPorts ? t('dashboard.kpiPorts', { up: n(portStatus.up), total: n(totalPorts) }) : '',
      icon: 'i-heroicons-server-stack', iconBg: 'bg-primary-500/10', iconColor: 'text-primary-500'
    },
    {
      key: 'subnets', to: `${base}/subnets`, label: t('dashboard.networkCount'), value: counts.networks,
      detail: !counts.networks ? '' : highUsageNetworks.length ? t('dashboard.kpiHighUsage', { n: highUsageNetworks.length }) : t('dashboard.kpiNoHighUsage'),
      icon: 'i-heroicons-globe-alt', iconBg: 'bg-sky-500/10', iconColor: 'text-sky-500'
    },
    {
      key: 'vlans', to: `${base}/vlans`, label: t('dashboard.vlanCount'), value: counts.vlans,
      detail: !counts.vlans ? '' : orphanVlans.length ? t('dashboard.kpiOrphans', { n: orphanVlans.length }) : t('dashboard.kpiNoOrphans'),
      icon: 'i-heroicons-tag', iconBg: 'bg-violet-500/10', iconColor: 'text-violet-500'
    },
    {
      key: 'ip-allocations', to: `${base}/ip-addresses`, label: t('dashboard.ipAllocations'), value: counts.allocations,
      detail: counts.addresses ? t('dashboard.kpiAddresses', { total: n(counts.addresses) }) : '',
      icon: 'i-heroicons-map-pin', iconBg: 'bg-amber-500/10', iconColor: 'text-amber-500'
    }
  ]
})

const showAllNetworks = ref(false)
const sortedUtilization = computed(() => sortByFavoriteAndUsage(stats.value?.networkUtilization ?? [], net => net.percentage))
const utilizationLimit = computed(() => dashboardRowLimit(sortedUtilization.value))
const visibleUtilization = computed(() =>
  showAllNetworks.value ? sortedUtilization.value : sortedUtilization.value.slice(0, utilizationLimit.value)
)

function activityLink(entry: ActivityEntry): string | undefined {
  if (!entry.entity_id) return undefined
  const base = `/sites/${siteId.value}`
  switch (entry.entity_type) {
    case 'switch': return `${base}/switches/${entry.entity_id}`
    case 'vlan': return `${base}/vlans`
    case 'network': return `${base}/subnets/${entry.entity_id}`
    default: return undefined
  }
}

let inFlight: Promise<void> | null = null

// Retry reuses the in-flight request instead of firing a second one.
function loadStats() {
  inFlight ??= (async () => {
    loading.value = true
    loadError.value = false
    try {
      const params: Record<string, string> = {}
      if (siteId.value && siteId.value !== 'all') params.site_id = siteId.value
      stats.value = await $fetch<DashboardStats>('/api/dashboard/stats', { params })
    } catch {
      // Generic translated message only; backend error text is not shown.
      loadError.value = true
    } finally {
      loading.value = false
      inFlight = null
    }
  })()
  return inFlight
}

onMounted(loadStats)
</script>
