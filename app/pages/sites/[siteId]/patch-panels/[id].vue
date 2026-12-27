<template>
  <div class="p-6">
    <!-- Header -->
    <div class="mb-4 flex items-start justify-between gap-4">
      <div class="flex min-w-0 items-start gap-3">
        <UButton icon="i-heroicons-arrow-left" variant="ghost" size="sm" :to="`/sites/${siteId}/patch-panels`" :aria-label="$t('common.back')" />
        <div class="min-w-0">
          <h1 class="break-words text-xl font-bold">{{ panel?.name || $t('common.loading') }}</h1>
          <p class="mt-1 text-sm text-muted">{{ $t('patchPanels.detailDescription') }}</p>
        </div>
      </div>
      <div v-if="panel && authResolved && user" class="flex items-center gap-1">
        <PatchPanelPublicAccess
          :panel-id="panel.id"
          :site-id="siteId"
          :panel-name="panel.name"
        />
        <UButton v-if="canEditInfrastructure" icon="i-heroicons-pencil" variant="ghost" color="primary" size="sm" :title="$t('common.edit')" @click="startEdit()" />
        <UButton v-if="canEditInfrastructure" icon="i-heroicons-trash" variant="ghost" color="error" size="sm" :title="$t('common.delete')" @click="openDeleteDialog()" />
      </div>
    </div>

    <SharedViewOnlyNotice v-if="authResolved && !canEditInfrastructure" class="mb-4" />

    <div v-if="pageLoading" class="flex justify-center py-12">
      <UIcon name="i-heroicons-arrow-path" class="h-8 w-8 animate-spin text-muted" />
    </div>

    <div v-else-if="panel" class="space-y-5">
      <!-- KPI Cards -->
      <div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div class="card-glow rounded-lg bg-default p-5">
          <div class="flex items-center gap-4">
            <div class="flex h-12 w-12 items-center justify-center rounded-lg bg-primary-500/10">
              <UIcon name="i-heroicons-signal" class="h-6 w-6 text-primary-500" />
            </div>
            <div>
              <div class="font-display text-3xl font-bold">{{ kpi.occupied }}</div>
              <div class="text-sm text-muted">{{ $t('patchPanels.kpi.occupied') }}</div>
            </div>
          </div>
        </div>
        <div class="card-glow rounded-lg bg-default p-5">
          <div class="flex items-center gap-4">
            <div class="flex h-12 w-12 items-center justify-center rounded-lg bg-elevated">
              <UIcon name="i-heroicons-signal-slash" class="h-6 w-6 text-muted" />
            </div>
            <div>
              <div class="font-display text-3xl font-bold text-highlighted">{{ kpi.free }}</div>
              <div class="text-sm text-muted">{{ $t('patchPanels.kpi.free') }}</div>
            </div>
          </div>
        </div>
        <div class="card-glow rounded-lg bg-default p-5">
          <div class="flex items-center gap-4">
            <div class="flex h-12 w-12 items-center justify-center rounded-lg bg-green-500/10">
              <UIcon name="i-heroicons-check-circle" class="h-6 w-6 text-green-500" />
            </div>
            <div>
              <div class="font-display text-3xl font-bold text-green-500">{{ kpi.tested }}</div>
              <div class="text-sm text-muted">{{ $t('patchPanels.kpi.tested') }}</div>
            </div>
          </div>
        </div>
        <div class="card-glow rounded-lg bg-default p-5">
          <div class="flex items-center gap-4">
            <div class="flex h-12 w-12 items-center justify-center rounded-lg bg-amber-500/10">
              <UIcon name="i-heroicons-question-mark-circle" class="h-6 w-6 text-amber-500" />
            </div>
            <div>
              <div class="font-display text-3xl font-bold text-amber-500">{{ kpi.untested }}</div>
              <div class="text-sm text-muted">{{ $t('patchPanels.kpi.untested') }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Description -->
      <p v-if="panel.description" class="text-sm text-muted">{{ panel.description }}</p>

      <!-- Visual port overview -->
      <div>
        <h2 class="mb-3 text-base font-semibold text-default">{{ $t('patchPanels.portOverview') }}</h2>
        <div class="overflow-x-auto rounded-lg border border-default bg-default/30 p-2 lg:p-3">
          <div class="flex flex-wrap items-start justify-center gap-1.5">
            <div
              v-for="portNum in panel.port_count"
              :key="portNum"
              class="flex flex-col items-center gap-0.5"
            >
              <button
                type="button"
                class="relative flex h-10 w-10 cursor-pointer flex-col items-center justify-center rounded border font-mono text-xs font-semibold leading-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary-500"
                :class="portCellClass(portNum)"
                :aria-label="portAriaLabel(portNum)"
                @click="onPortCellClick(portNum)"
                @mouseenter="onPortHover(portNum, $event)"
                @mouseleave="hoveredSocket = null"
                @focus="onPortHover(portNum, $event)"
                @blur="hoveredSocket = null"
              >
                <span>{{ portNum }}</span>
                <span
                  v-if="getSocketForPort(portNum)?.side"
                  class="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary-500 text-[8px] font-bold text-white"
                >{{ getSocketForPort(portNum)!.side }}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Socket tooltip (teleported, follows hover/focus) -->
      <Teleport to="body">
        <div
          v-if="hoveredSocket"
          class="pointer-events-none fixed z-[9999] min-w-[10rem] rounded-md border border-default bg-default p-2 shadow-lg"
          :style="tooltipStyle"
        >
          <div class="space-y-1 text-xs">
            <div class="font-semibold text-default">
              {{ $t('patchPanels.fields.port') }} {{ hoveredSocket.portNumber }}<template v-if="hoveredSocket.socket?.side"> ({{ hoveredSocket.socket.side }})</template>
            </div>
            <div v-if="hoveredSocket.socket?.side" class="flex items-center gap-1.5">
              <span class="text-muted">{{ $t('patchPanels.fields.side') }}:</span>
              <span class="font-medium text-default">{{ hoveredSocket.socket.side }}</span>
            </div>
            <div class="flex items-center gap-1.5">
              <span class="text-muted">{{ $t('patchPanels.fields.outletNumber') }}:</span>
              <span class="font-mono font-medium text-default">{{ hoveredSocket.socket?.outlet_number || '—' }}</span>
            </div>
            <div class="flex items-center gap-1.5">
              <span class="text-muted">{{ $t('patchPanels.fields.location') }}:</span>
              <span class="font-medium text-default">{{ hoveredSocket.socket?.location || '—' }}</span>
            </div>
            <div class="flex items-center gap-1.5">
              <span class="text-muted">{{ $t('patchPanels.fields.tested') }}:</span>
              <span
                class="inline-block h-2.5 w-2.5 rounded-full"
                :class="hoveredSocket.socket?.tested ? 'bg-green-500' : 'bg-red-500'"
                role="img"
                :aria-label="hoveredSocket.socket?.tested ? $t('patchPanels.tested') : $t('patchPanels.untested')"
              />
              <span class="sr-only">{{ hoveredSocket.socket?.tested ? $t('patchPanels.tested') : $t('patchPanels.untested') }}</span>
            </div>
          </div>
        </div>
      </Teleport>

      <!-- Socket table -->
      <div>
        <h2 class="mb-3 text-base font-semibold text-default">{{ $t('patchPanels.sockets') }}</h2>
        <UTable
          :data="tableRows"
          :columns="columns"
          :ui="{ tr: 'cursor-pointer' }"
          class="rounded-lg border border-default bg-default"
          @select="onRowSelect"
        >
          <template #port_number-cell="{ row }">
            <span class="font-mono font-medium text-highlighted">{{ row.original.port_number }}</span>
          </template>
          <template #side-cell="{ row }">
            <UBadge v-if="row.original.side" :color="row.original.side === 'L' ? 'primary' : 'info'" variant="subtle" size="sm">
              {{ row.original.side }}
            </UBadge>
            <span v-else class="text-muted">—</span>
          </template>
          <template #outlet_number-cell="{ row }">
            <span v-if="row.original.outlet_number" class="font-mono text-sm">{{ row.original.outlet_number }}</span>
            <span v-else class="text-muted">—</span>
          </template>
          <template #location-cell="{ row }">
            <span v-if="row.original.location" class="text-sm">{{ row.original.location }}</span>
            <span v-else class="text-muted">—</span>
          </template>
          <template #tested-cell="{ row }">
            <UBadge :color="row.original.tested ? 'success' : 'neutral'" variant="subtle" size="sm">
              {{ row.original.tested ? $t('patchPanels.tested') : $t('patchPanels.untested') }}
            </UBadge>
          </template>
        </UTable>
      </div>
    </div>

    <!-- Edit slideover -->
    <USlideover v-if="canEditInfrastructure" :open="editing" @update:open="onEditOpenChange">
      <template #title>
        <span>{{ $t('patchPanels.edit') }}</span>
      </template>
      <template #body>
        <UForm ref="editFormRef" :state="editForm" :validate="validateEdit" :validate-on="['blur', 'change']" novalidate class="space-y-4" @submit="onSaveEdit">
          <UFormField :label="$t('common.name')" name="name" required>
            <UInput v-model="editForm.name" required class="w-full" />
          </UFormField>
          <UFormField :label="$t('common.description')" name="description">
            <UTextarea v-model="editForm.description" :rows="2" class="w-full" />
          </UFormField>
        </UForm>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2">
          <UButton variant="subtle" color="neutral" @click="requestCloseEdit">{{ $t('common.cancel') }}</UButton>
          <UButton :loading="savingEdit" @click="editFormRef?.submit()">{{ $t('common.save') }}</UButton>
        </div>
      </template>
    </USlideover>

    <!-- Socket edit slideover -->
    <USlideover :open="showSocketEdit" @update:open="handleSocketOpenChange">
      <template #title>
        <span v-if="socketEditTarget">{{ $t('patchPanels.socketTitle', { port: socketEditTarget.port_number }) }}</span>
      </template>
      <template #body>
        <dl v-if="!canEditInfrastructure && socketEditTarget" class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <dt class="text-[10px] font-medium uppercase tracking-wider text-muted">{{ $t('patchPanels.fields.port') }}</dt>
            <dd class="mt-1 font-mono text-sm text-highlighted">{{ socketEditTarget.port_number }}</dd>
          </div>
          <div>
            <dt class="text-[10px] font-medium uppercase tracking-wider text-muted">{{ $t('patchPanels.fields.side') }}</dt>
            <dd class="mt-1">
              <UBadge v-if="socketEditTarget.side" :color="socketEditTarget.side === 'L' ? 'primary' : 'info'" variant="subtle" size="sm">{{ socketEditTarget.side }}</UBadge>
              <span v-else class="text-sm text-muted">—</span>
            </dd>
          </div>
          <div>
            <dt class="text-[10px] font-medium uppercase tracking-wider text-muted">{{ $t('patchPanels.fields.outletNumber') }}</dt>
            <dd class="mt-1 font-mono text-sm text-highlighted">{{ socketEditTarget.outlet_number || '—' }}</dd>
          </div>
          <div>
            <dt class="text-[10px] font-medium uppercase tracking-wider text-muted">{{ $t('patchPanels.fields.location') }}</dt>
            <dd class="mt-1 text-sm text-highlighted">{{ socketEditTarget.location || '—' }}</dd>
          </div>
          <div>
            <dt class="text-[10px] font-medium uppercase tracking-wider text-muted">{{ $t('patchPanels.fields.tested') }}</dt>
            <dd class="mt-1">
              <UBadge :color="socketEditTarget.tested ? 'success' : 'neutral'" variant="subtle" size="sm">
                {{ socketEditTarget.tested ? $t('patchPanels.tested') : $t('patchPanels.untested') }}
              </UBadge>
            </dd>
          </div>
        </dl>
        <div v-else-if="canEditInfrastructure && socketEditError" class="mb-4 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-600 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400">
          {{ socketEditError }}
        </div>
        <form v-if="canEditInfrastructure" class="space-y-4" @submit.prevent="onSaveSocket">
          <UFormField :label="$t('patchPanels.fields.side')">
            <div class="flex items-center gap-1" role="group" :aria-label="$t('patchPanels.fields.side')">
              <button
                v-for="option in sideOptions"
                :key="option.value"
                type="button"
                :aria-pressed="socketForm.side === option.value"
                class="cursor-pointer px-2.5 py-1 text-xs font-medium rounded border transition-colors focus-visible:outline-2 focus-visible:outline-primary-500"
                :class="socketForm.side === option.value ? option.activeClass : option.idleClass"
                @click="toggleSide(option.value)"
                @keydown="onSideKeydown($event, option.value)"
              >{{ option.label }}</button>
            </div>
            <p class="mt-1 text-xs text-muted">{{ $t('patchPanels.sideToggleHint') }}</p>
          </UFormField>
          <UFormField :label="$t('patchPanels.fields.outletNumber')">
            <UInput v-model="socketForm.outlet_number" class="w-full" :placeholder="$t('patchPanels.fields.outletNumberPlaceholder')" />
          </UFormField>
          <UFormField :label="$t('patchPanels.fields.location')">
            <UInput v-model="socketForm.location" class="w-full" :placeholder="$t('patchPanels.fields.locationPlaceholder')" />
          </UFormField>
          <UFormField :label="$t('patchPanels.fields.tested')">
            <USwitch v-model="socketForm.tested" />
          </UFormField>
        </form>
      </template>
      <template #footer>
        <div v-if="canEditInfrastructure" class="flex items-center justify-between">
          <UButton
            icon="i-heroicons-arrow-uturn-left"
            variant="ghost"
            color="warning"
            size="sm"
            :disabled="savingSocket"
            @click="onResetSocket"
          >
            {{ $t('common.reset') }}
          </UButton>
          <div class="flex gap-2">
            <UButton variant="subtle" color="neutral" @click="requestCloseSocket">{{ $t('common.cancel') }}</UButton>
            <UButton :loading="savingSocket" @click="onSaveSocket">{{ $t('common.save') }}</UButton>
          </div>
        </div>
        <div v-else class="flex justify-end">
          <UButton variant="subtle" color="neutral" @click="closeSocketInspector">{{ $t('common.close') }}</UButton>
        </div>
      </template>
    </USlideover>

    <!-- Delete confirmation -->
    <SharedConfirmDialog
      v-if="canEditInfrastructure"
      v-model="showDeleteDialog"
      :title="$t('patchPanels.delete')"
      :message="panel ? `${$t('patchPanels.delete')}: ${panel.name}?` : ''"
      :loading="deleting"
      @confirm="confirmDelete"
    />
  </div>
</template>

<script setup lang="ts">
import type { TableColumn, TableRow } from '@nuxt/ui'
import type { PatchPanelSocket } from '~~/types/patchPanel'

const { t } = useI18n()
const toast = useToast()
const { authResolved, user, canEditInfrastructure, handleInfrastructureForbidden } = useAuth()
const route = useRoute()
const router = useRouter()
const siteId = computed(() => route.params.siteId as string)
const panelId = route.params.id as string

const { item: panel, fetch: fetchPanel, updateSocket } = usePatchPanel(panelId, siteId.value)
const { update: updatePanel, remove: removePanel } = usePatchPanels()

const pageLoading = ref(true)
let permissionGeneration = 0
let accessChangeNoticeShown = false

function noticeAccessChanged() {
  if (accessChangeNoticeShown) return
  accessChangeNoticeShown = true
  toast.add({ title: t('permissions.accessChanged'), color: 'warning' })
}

useHead({ title: computed(() => panel.value?.name || t('patchPanels.title')) })

// KPIs
const kpi = computed(() => {
  if (!panel.value) return { occupied: 0, free: 0, tested: 0, untested: 0 }
  const sockets = panel.value.sockets
  const occupied = sockets.filter(s => s.outlet_number || s.location).length
  const tested = sockets.filter(s => s.tested).length
  return {
    occupied,
    free: sockets.length - occupied,
    tested,
    untested: sockets.length - tested
  }
})

// Table — one row per physical port
const tableRows = computed<PatchPanelSocket[]>(() => {
  if (!panel.value) return []
  return [...panel.value.sockets].sort((a, b) => a.port_number - b.port_number)
})

const columns = computed<TableColumn<PatchPanelSocket>[]>(() => [
  { accessorKey: 'port_number', header: t('patchPanels.fields.port') },
  { accessorKey: 'side', header: t('patchPanels.fields.side') },
  { accessorKey: 'outlet_number', header: t('patchPanels.fields.outletNumber') },
  { accessorKey: 'location', header: t('patchPanels.fields.location') },
  { accessorKey: 'tested', header: t('patchPanels.fields.tested') }
])

function onRowSelect(_e: Event, row: TableRow<PatchPanelSocket>) {
  openSocketEdit(row.original)
}

// Panel edit
const editing = ref(false)
const editFormRef = ref<{ submit: () => void } | null>(null)
const savingEdit = ref(false)
const editForm = ref({ name: '', description: '' })

const { takeSnapshot: snapshotEdit, requestClose: requestCloseEdit, onOpenChange: onEditOpenChange } = useSlideoverGuard(
  editForm,
  () => { editing.value = false }
)

function startEdit() {
  if (!authResolved.value || !canEditInfrastructure.value || !panel.value) return
  editForm.value = { name: panel.value.name, description: panel.value.description || '' }
  editing.value = true
  snapshotEdit()
}

function validateEdit(state: typeof editForm.value) {
  const errors: { name: string; message: string }[] = []
  if (!state.name?.trim()) {
    errors.push({ name: 'name', message: t('networks.validation.nameRequired') })
  }
  return errors
}

async function onSaveEdit() {
  if (!authResolved.value || !canEditInfrastructure.value || !panel.value || !editing.value) return
  const generation = permissionGeneration
  const targetId = panel.value.id
  savingEdit.value = true
  try {
    const updated = await updatePanel(panelId, {
      name: editForm.value.name.trim(),
      description: editForm.value.description.trim() || null
    }, siteId.value)
    if (generation !== permissionGeneration || !canEditInfrastructure.value || !editing.value || panel.value?.id !== targetId) return
    toast.add({ title: t('patchPanels.messages.updated'), color: 'success' })
    editing.value = false
    // A rename changes the slug this page was opened with.
    if (panelId !== targetId && updated.slug && updated.slug !== panelId) {
      await navigateTo(`/sites/${siteId.value}/patch-panels/${updated.slug}`, { replace: true })
      return
    }
    await fetchPanel()
  } catch (err: unknown) {
    const access = await handleInfrastructureForbidden(err)
    if (access === 'demoted') {
      noticeAccessChanged()
      return
    }
    if (access === 'already-handled' || generation !== permissionGeneration || !canEditInfrastructure.value || !editing.value || panel.value?.id !== targetId) return
    const error = err as { data?: { message?: string } }
    toast.add({ title: error?.data?.message || t('errors.serverError'), color: 'error' })
  } finally {
    savingEdit.value = false
  }
}

// Visual port overview — one cell per numeric port
interface HoveredSocketInfo {
  portNumber: number
  socket: PatchPanelSocket | undefined
}
const hoveredSocket = ref<HoveredSocketInfo | null>(null)
const tooltipPos = reactive({ top: 0, left: 0 })
const tooltipStyle = computed(() => ({
  top: `${tooltipPos.top}px`,
  left: `${tooltipPos.left}px`
}))

// One socket per port_number (side is optional metadata on that socket)
const socketByPort = computed(() => {
  const map = new Map<number, PatchPanelSocket>()
  if (!panel.value) return map
  for (const s of panel.value.sockets) {
    map.set(s.port_number, s)
  }
  return map
})

function getSocketForPort(portNum: number): PatchPanelSocket | undefined {
  return socketByPort.value.get(portNum)
}

function isSocketOccupied(socket: PatchPanelSocket | undefined): boolean {
  return !!(socket?.outlet_number || socket?.location)
}

function portCellClass(portNum: number): string {
  const socket = getSocketForPort(portNum)
  if (!socket) return 'border-dashed border-gray-300 bg-gray-50 text-gray-400 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-600'
  if (socket.tested && isSocketOccupied(socket)) {
    return 'border-green-300 bg-green-50 text-green-700 hover:bg-green-100 dark:border-green-500/50 dark:bg-green-500/10 dark:text-green-400 dark:hover:bg-green-500/20'
  }
  if (isSocketOccupied(socket)) {
    return 'border-primary-300 bg-primary-50 text-primary-700 hover:bg-primary-100 dark:border-primary-500/50 dark:bg-primary-500/10 dark:text-primary-400 dark:hover:bg-primary-500/20'
  }
  if (socket.tested) {
    return 'border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-500/50 dark:bg-amber-500/10 dark:text-amber-400 dark:hover:bg-amber-500/20'
  }
  return 'border-dashed border-gray-300 bg-gray-50 text-gray-400 hover:bg-gray-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-600 dark:hover:bg-neutral-800'
}

function portAriaLabel(portNum: number): string {
  const socket = getSocketForPort(portNum)
  const parts = [`${t('patchPanels.fields.port')} ${portNum}`]
  if (socket?.side) parts.push(socket.side)
  if (socket?.outlet_number) parts.push(socket.outlet_number)
  if (socket?.location) parts.push(socket.location)
  parts.push(socket?.tested ? t('patchPanels.tested') : t('patchPanels.untested'))
  return parts.join(', ')
}

function onPortCellClick(portNum: number) {
  hoveredSocket.value = null
  const socket = getSocketForPort(portNum)
  if (socket) openSocketEdit(socket)
}

function onPortHover(portNum: number, event: MouseEvent | FocusEvent) {
  const el = event.currentTarget as HTMLElement
  if (el) {
    const rect = el.getBoundingClientRect()
    // Estimated tooltip size: ~10rem wide, ~5.5rem tall (4 rows of text-xs + padding)
    const tipW = 160
    const tipH = 88
    let top = rect.bottom + 4
    let left = rect.left
    // Flip above when not enough room below
    if (top + tipH > window.innerHeight) {
      top = rect.top - tipH - 4
    }
    // Clamp horizontal so tooltip stays in viewport
    if (left + tipW > window.innerWidth) {
      left = window.innerWidth - tipW - 8
    }
    if (left < 8) left = 8
    tooltipPos.top = top
    tooltipPos.left = left
  }
  hoveredSocket.value = { portNumber: portNum, socket: getSocketForPort(portNum) }
}

// Socket edit
const showSocketEdit = ref(false)
const socketEditTarget = ref<PatchPanelSocket | null>(null)
const socketForm = ref({ side: '_none' as string, outlet_number: '', location: '', tested: false })
const socketEditError = ref('')
const savingSocket = ref(false)
const resetConfirmPending = ref(false)
const { confirm: confirmSocketReset, settle: settleSocketReset } = useConfirm()

const { takeSnapshot: snapshotSocket, requestClose: requestCloseSocket, onOpenChange: onSocketOpenChange } = useSlideoverGuard(
  socketForm,
  () => { showSocketEdit.value = false; socketEditTarget.value = null }
)

const sideOptions: { label: string; value: 'L' | 'R'; activeClass: string; idleClass: string }[] = [
  {
    label: 'L', value: 'L',
    activeClass: 'bg-primary-500/20 border-primary-500/50 text-primary-400',
    idleClass: 'border-neutral-300 bg-neutral-100 text-neutral-500 hover:text-neutral-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-300'
  },
  {
    label: 'R', value: 'R',
    activeClass: 'bg-info-500/20 border-info-500/50 text-info-400',
    idleClass: 'border-neutral-300 bg-neutral-100 text-neutral-500 hover:text-neutral-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-300'
  }
]

function toggleSide(value: 'L' | 'R') {
  if (!authResolved.value || !canEditInfrastructure.value) return
  socketForm.value.side = socketForm.value.side === value ? '_none' : value
}

// Arrow keys keep the compact side controls navigable; activation still uses native toggle-button behavior.
function onSideKeydown(event: KeyboardEvent, value: 'L' | 'R') {
  if (!authResolved.value || !canEditInfrastructure.value) return
  const keys = ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown']
  if (!keys.includes(event.key)) return
  event.preventDefault()
  const current = sideOptions.findIndex(option => option.value === value)
  const delta = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1
  const nextIndex = (current + delta + sideOptions.length) % sideOptions.length
  const next = sideOptions[nextIndex]
  if (!next) return
  socketForm.value.side = next.value
  const group = (event.currentTarget as HTMLElement).closest('[role="group"]')
  const buttons = group?.querySelectorAll<HTMLElement>('button[aria-pressed]')
  buttons?.[nextIndex]?.focus()
}

function openSocketEdit(socket: PatchPanelSocket) {
  socketEditTarget.value = socket
  restoreSocketFormFromTarget()
  socketEditError.value = ''
  showSocketEdit.value = true
  if (authResolved.value && canEditInfrastructure.value) snapshotSocket()
}

function restoreSocketFormFromTarget() {
  const target = socketEditTarget.value
  if (!target) return
  socketForm.value = {
    side: target.side || '_none',
    outlet_number: target.outlet_number || '',
    location: target.location || '',
    tested: target.tested
  }
}

function closeSocketInspector() {
  showSocketEdit.value = false
  socketEditTarget.value = null
  socketEditError.value = ''
}

function handleSocketOpenChange(open: boolean) {
  if (!open && (!authResolved.value || !canEditInfrastructure.value)) {
    closeSocketInspector()
    return
  }
  onSocketOpenChange(open)
}

async function onSaveSocket() {
  if (!authResolved.value || !canEditInfrastructure.value || !socketEditTarget.value || !showSocketEdit.value) return
  const generation = permissionGeneration
  const target = socketEditTarget.value
  socketEditError.value = ''
  savingSocket.value = true
  try {
    await updateSocket(target.id, {
      side: socketForm.value.side === '_none' ? null : (socketForm.value.side as 'L' | 'R'),
      outlet_number: socketForm.value.outlet_number.trim() || null,
      location: socketForm.value.location.trim() || null,
      tested: socketForm.value.tested
    })
    if (generation !== permissionGeneration || !canEditInfrastructure.value || !showSocketEdit.value || socketEditTarget.value?.id !== target.id) return
    toast.add({ title: t('patchPanels.messages.socketUpdated'), color: 'success' })
    closeSocketInspector()
    await fetchPanel()
  } catch (err: unknown) {
    const access = await handleInfrastructureForbidden(err)
    if (access === 'demoted') {
      noticeAccessChanged()
      return
    }
    if (access === 'already-handled' || generation !== permissionGeneration || !canEditInfrastructure.value || !showSocketEdit.value || socketEditTarget.value?.id !== target.id) return
    const error = err as { data?: { message?: string } }
    socketEditError.value = error?.data?.message || t('errors.serverError')
  } finally {
    savingSocket.value = false
  }
}

async function onResetSocket() {
  if (!authResolved.value || !canEditInfrastructure.value || !socketEditTarget.value || !showSocketEdit.value) return
  const generation = permissionGeneration
  const target = socketEditTarget.value
  resetConfirmPending.value = true
  const ok = await confirmSocketReset({
    title: t('common.reset'),
    message: t('patchPanels.resetConfirm', { port: target.port_number }),
    confirmLabel: t('common.reset')
  })
  resetConfirmPending.value = false
  if (!ok || generation !== permissionGeneration || !authResolved.value || !canEditInfrastructure.value || !showSocketEdit.value || socketEditTarget.value?.id !== target.id) return

  socketEditError.value = ''
  savingSocket.value = true
  try {
    await updateSocket(target.id, {
      side: null,
      outlet_number: null,
      location: null,
      tested: false
    })
    if (generation !== permissionGeneration || !canEditInfrastructure.value || !showSocketEdit.value || socketEditTarget.value?.id !== target.id) return
    toast.add({ title: t('patchPanels.messages.socketReset'), color: 'success' })
    closeSocketInspector()
    await fetchPanel()
  } catch (err: unknown) {
    const access = await handleInfrastructureForbidden(err)
    if (access === 'demoted') {
      noticeAccessChanged()
      return
    }
    if (access === 'already-handled' || generation !== permissionGeneration || !canEditInfrastructure.value || !showSocketEdit.value || socketEditTarget.value?.id !== target.id) return
    const error = err as { data?: { message?: string } }
    socketEditError.value = error?.data?.message || t('errors.serverError')
  } finally {
    savingSocket.value = false
  }
}

// Delete
const showDeleteDialog = ref(false)
const deleting = ref(false)

async function confirmDelete() {
  if (!authResolved.value || !canEditInfrastructure.value || !panel.value || !showDeleteDialog.value) return
  const generation = permissionGeneration
  const targetId = panel.value.id
  deleting.value = true
  try {
    await removePanel(targetId, siteId.value)
    if (generation !== permissionGeneration || !canEditInfrastructure.value || !showDeleteDialog.value || panel.value?.id !== targetId) return
    toast.add({ title: t('patchPanels.messages.deleted'), color: 'success' })
    showDeleteDialog.value = false
    await router.push(`/sites/${siteId.value}/patch-panels`)
  } catch (err: unknown) {
    const access = await handleInfrastructureForbidden(err)
    if (access === 'demoted') {
      noticeAccessChanged()
      return
    }
    if (access === 'already-handled' || generation !== permissionGeneration || !canEditInfrastructure.value || !showDeleteDialog.value || panel.value?.id !== targetId) return
    const error = err as { data?: { message?: string } }
    toast.add({ title: error?.data?.message || t('errors.serverError'), color: 'error' })
  } finally {
    deleting.value = false
  }
}

function openDeleteDialog() {
  if (!authResolved.value || !canEditInfrastructure.value || !panel.value) return
  showDeleteDialog.value = true
}

watch(canEditInfrastructure, (canEdit, wasEditable) => {
  if (!authResolved.value || canEdit === wasEditable) return

  permissionGeneration++
  if (canEdit) {
    accessChangeNoticeShown = false
    if (showSocketEdit.value && socketEditTarget.value) {
      restoreSocketFormFromTarget()
      snapshotSocket()
    }
    return
  }

  // Drop pending write UI without a dirty-close prompt. The selected socket
  // remains open as an inspector, backed by the original row data.
  if (resetConfirmPending.value) {
    resetConfirmPending.value = false
    settleSocketReset(false)
  }
  editing.value = false
  if (panel.value) {
    editForm.value = { name: panel.value.name, description: panel.value.description || '' }
    snapshotEdit()
  }
  showDeleteDialog.value = false

  if (showSocketEdit.value && socketEditTarget.value) {
    restoreSocketFormFromTarget()
    socketEditError.value = ''
    snapshotSocket()
  }
}, { flush: 'sync' })

// Dismiss tooltip on any scroll (captures nested scrollable ancestors)
function onScrollDismiss() { hoveredSocket.value = null }

onMounted(async () => {
  const generation = permissionGeneration
  document.addEventListener('scroll', onScrollDismiss, { passive: true, capture: true })
  try {
    await fetchPanel()
    if (generation !== permissionGeneration) return
    if (!panel.value) {
      toast.add({ title: t('errors.notFound'), color: 'error' })
      await router.push(`/sites/${siteId.value}/patch-panels`)
    }
  } catch {
    if (generation !== permissionGeneration) return
    toast.add({ title: t('errors.notFound'), color: 'error' })
    await router.push(`/sites/${siteId.value}/patch-panels`)
  } finally {
    pageLoading.value = false
  }
})

onUnmounted(() => {
  document.removeEventListener('scroll', onScrollDismiss, { capture: true })
})
</script>
