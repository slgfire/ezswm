<template>
  <div v-if="warnings.length" data-testid="dashboard-warnings">
    <section
      v-if="visible.length"
      class="rounded-lg border border-amber-500/40 bg-amber-500/5 px-3 py-2.5 sm:px-4"
      :aria-label="$t('dashboard.warnings')"
    >
      <div class="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <h2 class="mr-1 flex items-center gap-1.5 text-sm font-semibold text-amber-700 dark:text-amber-500">
          <UIcon name="i-heroicons-exclamation-triangle" class="h-4 w-4 shrink-0" aria-hidden="true" />
          {{ $t('dashboard.needAttention', visible.length) }}
        </h2>
        <DashboardWarningChip v-for="warning in shown" :key="warning.key" :warning="warning" :busy="busy.has(warning.key)" @toggle="toggle(warning, true)" />
        <UButton v-if="visible.length > MAX_CHIPS" color="neutral" variant="ghost" size="xs" @click="showAll = !showAll">
          {{ showAll ? $t('common.showLess') : $t('common.showAll', { count: visible.length }) }}
        </UButton>
      </div>
    </section>

    <div v-if="hidden.length" :class="{ 'mt-2': visible.length }">
      <button
        type="button"
        class="flex min-h-9 items-center gap-1.5 rounded-md text-xs text-muted transition-colors hover:text-primary-700 focus-visible:outline-2 focus-visible:outline-primary-700 dark:hover:text-primary-400 dark:focus-visible:outline-primary"
        :aria-expanded="showHidden"
        data-testid="dashboard-hidden-warnings"
        @click="showHidden = !showHidden"
      >
        <UIcon name="i-heroicons-eye-slash" class="h-3.5 w-3.5" aria-hidden="true" />
        {{ $t('dashboard.hiddenWarnings', hidden.length) }} · {{ showHidden ? $t('dashboard.collapseHidden') : $t('dashboard.showHidden') }}
      </button>
      <div v-if="showHidden" class="mt-1 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <DashboardWarningChip v-for="warning in hidden" :key="warning.key" :warning="warning" hidden-warning :busy="busy.has(warning.key)" @toggle="toggle(warning, false)" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { DashboardStats, DismissedWarning } from '~~/types/dashboard'
import type { DashboardWarning } from './WarningChip.vue'

const props = defineProps<{
  stats: Pick<DashboardStats, 'highUsageNetworks' | 'orphanVlans' | 'duplicateIps'>
  siteId: string
}>()
const dismissed = defineModel<DismissedWarning[]>('dismissed', { required: true })

const { t } = useI18n()
const toast = useToast()

const MAX_CHIPS = 5
const showAll = ref(false)
const showHidden = ref(false)
const busy = ref(new Set<string>())

const warnings = computed<DashboardWarning[]>(() => [
  // A duplicate IP is a real error without a single owning page: no link, never hideable.
  ...props.stats.duplicateIps.map(ip => ({ key: `duplicate_ip:${ip}`, tone: 'error' as const, text: `${t('dashboard.duplicateIp')}: ${ip}` })),
  ...props.stats.highUsageNetworks.map(net => ({
    key: `high_usage:${net.id}`,
    tone: 'warning' as const,
    text: t('dashboard.highUsageItem', { name: net.name, percent: net.percentage }),
    to: `/sites/${props.siteId}/subnets/${net.id}`,
    dismissal: { kind: 'high_usage' as const, entity_id: net.id }
  })),
  ...props.stats.orphanVlans.map(vlan => ({
    key: `orphan_vlan:${vlan.id}`,
    tone: 'info' as const,
    text: t('dashboard.orphanVlan', { name: vlan.name, id: vlan.vlan_id }),
    to: `/sites/${props.siteId}/vlans/${vlan.id}`,
    dismissal: { kind: 'orphan_vlan' as const, entity_id: vlan.id }
  }))
])

const dismissedKeys = computed(() => new Set(dismissed.value.map(d => `${d.kind}:${d.entity_id}`)))
const visible = computed(() => warnings.value.filter(w => !dismissedKeys.value.has(w.key)))
const hidden = computed(() => warnings.value.filter(w => dismissedKeys.value.has(w.key)))
const shown = computed(() => showAll.value ? visible.value : visible.value.slice(0, MAX_CHIPS))

async function toggle(warning: DashboardWarning, hide: boolean) {
  const target = warning.dismissal
  if (!target || busy.value.has(warning.key)) return
  busy.value.add(warning.key)
  try {
    await $fetch(`/api/dashboard/dismissed-warnings/${target.kind}/${target.entity_id}`, { method: hide ? 'PUT' : 'DELETE' })
    dismissed.value = hide
      ? [...dismissed.value, target]
      : dismissed.value.filter(d => d.kind !== target.kind || d.entity_id !== target.entity_id)
    if (!hidden.value.length) showHidden.value = false
  } catch {
    toast.add({ title: t('dashboard.hideFailed'), color: 'error' })
  } finally {
    busy.value.delete(warning.key)
  }
}
</script>
