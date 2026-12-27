<template>
  <div class="@container rounded-lg border border-default bg-default p-4" data-testid="address-map">
    <!-- /24 blocks: buttons while they fit, a select for many -->
    <div v-if="blocks.length > MAX_BLOCK_BUTTONS" class="mb-4">
      <USelect v-model="block" :items="blockItems" :aria-label="$t('networks.addressMap.block')" size="sm" class="w-44 font-mono" />
    </div>
    <div v-else-if="blocks.length > 1" class="mb-4 flex flex-wrap gap-1" role="group" :aria-label="$t('networks.addressMap.block')">
      <UButton
        v-for="item in blockItems"
        :key="item.value"
        size="xs"
        class="font-mono"
        :variant="block === item.value ? 'solid' : 'ghost'"
        :aria-pressed="block === item.value"
        @click="void (block = item.value)"
      >{{ item.label }}</UButton>
    </div>

    <div class="flex gap-2">
      <!-- Rows hold 32 addresses on wide panels, else 16; then every second label is dropped -->
      <div class="grid w-7 shrink-0 gap-[3px] text-right font-mono text-[10px] text-muted" aria-hidden="true">
        <span v-for="(label, i) in rowLabels" :key="label" class="self-center" :class="i % 2 === 1 && '@4xl:hidden'">{{ label }}</span>
      </div>
      <div
        ref="grid"
        role="group"
        :aria-label="$t('networks.addressMap.label')"
        class="grid min-w-0 flex-1 grid-cols-[repeat(16,minmax(0,1fr))] gap-[3px] @4xl:grid-cols-[repeat(32,minmax(0,1fr))]"
        @pointerleave="hovered = null"
        @focusout="hovered = null"
      >
        <button
          v-for="(cell, i) in cells"
          :key="cell.ip"
          type="button"
          class="aspect-square rounded-sm font-mono text-[10px] font-bold leading-none"
          :class="[CELL_CLASS[cell.kind], isActionable(cell) ? 'cursor-pointer hover:ring-2 hover:ring-primary-500' : 'cursor-default']"
          :aria-label="describe(cell).join(', ')"
          :aria-disabled="!isActionable(cell)"
          :tabindex="i === tabStop ? 0 : -1"
          :data-ip="cell.ip"
          :data-kind="cell.kind"
          @pointerenter="onPointerEnter($event, i)"
          @focus="onFocus($event, i)"
          @keydown="onKeydown($event, i)"
          @click="pick(cell)"
        >{{ CELL_MARK[cell.kind] }}</button>
      </div>
    </div>

    <!-- One shared tooltip instead of one per address -->
    <UTooltip :open="!!hoveredCell" :reference="hovered?.element" :content="{ side: 'top' }" :ui="{ content: 'h-auto pointer-events-none' }">
      <template #content>
        <div v-if="hoveredCell" class="space-y-0.5 py-1 text-xs" data-testid="address-tooltip">
          <p v-for="(line, i) in describe(hoveredCell)" :key="i" :class="i === 0 ? 'font-mono font-semibold text-highlighted' : 'text-muted'">{{ line }}</p>
        </div>
      </template>
    </UTooltip>
  </div>
</template>

<script setup lang="ts">
import type { IPAllocation } from '~~/types/ipAllocation'
import type { IPRange } from '~~/types/ipRange'
import type { AddressCell, AddressKind } from '~/utils/addressMap'

const MAX_BLOCK_BUTTONS = 16

// Same colors as the utilization bar above the map
const CELL_CLASS: Record<AddressKind, string> = {
  allocated: 'bg-green-500',
  dhcp: 'bg-blue-500/60',
  reserved: 'bg-yellow-500/50',
  static: 'bg-neutral-200 dark:bg-neutral-700',
  free: 'bg-neutral-200 dark:bg-neutral-700',
  gateway: 'bg-elevated text-muted',
  network: 'bg-elevated text-muted',
  broadcast: 'bg-elevated text-muted'
}
const CELL_MARK: Partial<Record<AddressKind, string>> = { gateway: 'G', network: 'N', broadcast: 'B' }

const props = defineProps<{
  subnet: string
  gateway?: string
  allocations: IPAllocation[]
  ranges: IPRange[]
  canEdit: boolean
  deviceTypeLabel: (value?: string | null) => string
}>()

const emit = defineEmits<{
  'select-allocation': [allocation: IPAllocation]
  'select-free': [ip: string]
}>()

const { t } = useI18n()

const block = ref(0)
const tabStop = ref(0)
const grid = shallowRef<HTMLElement | null>(null)
const hovered = shallowRef<{ element: HTMLElement, index: number } | null>(null)

const blocks = computed(() => addressBlocks(props.subnet))
const blockItems = computed(() => blocks.value.map((ip, value) => ({ label: ip.replace(/\.\d+$/, '.x'), value })))
const cells = computed(() => buildAddressCells(props.subnet, props.gateway, props.allocations, props.ranges, block.value))
const rowLabels = computed(() => cells.value.filter((_, i) => i % 16 === 0).map(cell => cell.ip.replace(/^.*\./, '.')))
const hoveredCell = computed(() => (hovered.value ? cells.value[hovered.value.index] ?? null : null))

watch(() => props.subnet, () => { block.value = 0 })
watch(block, () => {
  tabStop.value = 0
  hovered.value = null
})

function isActionable(cell: AddressCell<IPAllocation>): boolean {
  if (cell.allocation) return true
  return props.canEdit && ['free', 'static', 'reserved'].includes(cell.kind)
}

/** Tooltip lines and accessible name: the address first, then what is documented for it. */
function describe(cell: AddressCell<IPAllocation>): string[] {
  const a = cell.allocation
  if (a) {
    return [
      cell.ip,
      a.hostname,
      [a.device_type && props.deviceTypeLabel(a.device_type), t(`networks.allocations.statuses.${a.status}`)].filter(Boolean).join(' · '),
      a.mac_address,
      a.description
    ].filter((line): line is string => !!line)
  }
  switch (cell.kind) {
    case 'gateway': return [cell.ip, t('networks.unified.gateway')]
    case 'network': return [cell.ip, t('networks.unified.networkAddress')]
    case 'broadcast': return [cell.ip, t('networks.unified.broadcast')]
    case 'dhcp': return [cell.ip, t('networks.ranges.types.dhcp')]
    case 'reserved': return [cell.ip, t('networks.ranges.types.reserved')]
    case 'static': return [cell.ip, `${t('common.free')} · ${t('networks.ranges.types.static')}`]
    default: return [cell.ip, t('common.free')]
  }
}

function pick(cell: AddressCell<IPAllocation>) {
  if (!isActionable(cell)) return
  hovered.value = null
  if (cell.allocation) emit('select-allocation', cell.allocation)
  else emit('select-free', cell.ip)
}

function onPointerEnter(event: PointerEvent, index: number) {
  // A tap opens the entry directly; a tooltip would only cover it
  if (event.pointerType === 'touch') return
  hovered.value = { element: event.currentTarget as HTMLElement, index }
}

function onFocus(event: FocusEvent, index: number) {
  tabStop.value = index
  const element = event.currentTarget as HTMLElement
  if (element.matches(':focus-visible')) hovered.value = { element, index }
}

function onKeydown(event: KeyboardEvent, index: number) {
  if (!grid.value) return
  const columns = getComputedStyle(grid.value).gridTemplateColumns.split(' ').length
  const steps: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns }
  const step = steps[event.key]
  if (!step) return
  event.preventDefault()
  const target = grid.value.children[index + step] as HTMLElement | undefined
  target?.focus()
}
</script>
