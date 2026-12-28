<template>
  <USlideover :open="open" :ui="isIpv6 && editTarget ? { header: 'pe-14 sm:pe-14' } : undefined" @update:open="handleOpenChange">
    <template #title>
      <div v-if="editTarget" class="flex items-center gap-2" :class="{ 'flex-wrap': isIpv6 }">
        <code class="font-mono text-sm" :class="{ 'break-all': isIpv6 }">{{ editTarget.ip_address }}</code>
        <span v-if="editTarget.hostname" class="text-sm text-muted">{{ editTarget.hostname }}</span>
      </div>
      <span v-else>{{ $t('ipAddresses.add') }}</span>
    </template>

    <template #actions>
      <div v-if="editTarget && !readonly" class="flex items-center gap-1">
        <UButton icon="i-heroicons-trash" variant="ghost" color="error" size="sm" :title="$t('common.delete')" @click="onDelete" />
      </div>
    </template>

    <template #body>
      <div v-if="error && !readonly" class="mb-4 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-600 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400">
        {{ error }}
      </div>

      <dl v-if="readonly" class="grid gap-4 sm:grid-cols-2">
        <div class="rounded-lg border border-default bg-elevated/40 p-3 sm:col-span-2">
          <dt class="text-xs font-medium uppercase tracking-wide text-muted">{{ $t('ipAddresses.fields.ipAddress') }}</dt>
          <dd class="mt-1"><code class="font-mono text-base font-semibold text-highlighted">{{ editTarget?.ip_address || '—' }}</code></dd>
        </div>
        <div>
          <dt class="text-xs font-medium uppercase tracking-wide text-muted">{{ $t('ipAddresses.fields.hostname') }}</dt>
          <dd class="mt-1 text-sm text-highlighted">{{ editTarget?.hostname || '—' }}</dd>
        </div>
        <div>
          <dt class="text-xs font-medium uppercase tracking-wide text-muted">{{ $t('ipAddresses.fields.macAddress') }}</dt>
          <dd class="mt-1 font-mono text-sm text-highlighted">{{ editTarget?.mac_address || '—' }}</dd>
        </div>
        <div class="sm:col-span-2">
          <dt class="text-xs font-medium uppercase tracking-wide text-muted">{{ $t('ipAddresses.fields.network') }}</dt>
          <dd class="mt-1 flex flex-wrap items-center gap-2 text-sm">
            <span class="font-medium text-highlighted">{{ editTarget?.network_name || '—' }}</span>
            <code v-if="editTarget?.network_subnet" class="rounded bg-primary-50 px-2 py-0.5 font-mono text-xs text-primary-700 dark:bg-primary-500/10 dark:text-primary-300">{{ editTarget?.network_subnet }}</code>
          </dd>
        </div>
        <div>
          <dt class="text-xs font-medium uppercase tracking-wide text-muted">{{ $t('ipAddresses.fields.vlan') }}</dt>
          <dd class="mt-1 text-sm text-highlighted">
            <span v-if="editTarget && editTarget.vlan_tag !== null" class="inline-flex items-center gap-2">
              <span class="size-2.5 rounded-full" :style="{ backgroundColor: editTarget.vlan_color || '#6B7280' }" />
              <span>VLAN {{ editTarget.vlan_tag }}<template v-if="editTarget.vlan_name"> · {{ editTarget.vlan_name }}</template></span>
            </span>
            <span v-else>—</span>
          </dd>
        </div>
        <div>
          <dt class="text-xs font-medium uppercase tracking-wide text-muted">{{ $t('ipAddresses.fields.site') }}</dt>
          <dd class="mt-1 text-sm text-highlighted">{{ editTarget?.site_name || '—' }}</dd>
        </div>
        <div>
          <dt class="text-xs font-medium uppercase tracking-wide text-muted">{{ $t('ipAddresses.fields.deviceType') }}</dt>
          <dd class="mt-1 text-sm text-highlighted">{{ optionLabel(deviceTypeOptions, editTarget?.device_type) }}</dd>
        </div>
        <div>
          <dt class="text-xs font-medium uppercase tracking-wide text-muted">{{ $t('ipAddresses.fields.status') }}</dt>
          <dd class="mt-1 text-sm text-highlighted">{{ optionLabel(allocStatusOptions, editTarget?.status) }}</dd>
        </div>
        <div class="sm:col-span-2">
          <dt class="text-xs font-medium uppercase tracking-wide text-muted">{{ $t('common.description') }}</dt>
          <dd class="mt-1 whitespace-pre-wrap text-sm text-highlighted">{{ editTarget?.description || '—' }}</dd>
        </div>
      </dl>

      <form v-else class="space-y-4" @submit.prevent="onSubmit">
        <UFormField :label="$t('ipAddresses.fields.ipAddress')" :help="isIpv6 && editTarget ? $t('networks.ipv6.addressEditHint') : undefined" required>
          <UInput v-model="form.ip_address" :placeholder="isIpv6 ? '2001:db8:10::10' : '10.0.1.10'" :disabled="isIpv6 && !!editTarget" required :color="error ? 'error' : undefined" class="w-full" />
        </UFormField>

        <!-- Network: editable + auto-preselected (add); read-only (edit) -->
        <UFormField :label="$t('ipAddresses.fields.network')" required>
          <div v-if="editTarget" class="flex items-center gap-2 text-sm">
            <span class="font-medium text-highlighted">{{ editTarget.network_name }}</span>
            <code class="rounded bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary-600 dark:bg-primary-500/10 dark:text-primary-400">{{ editTarget.network_subnet }}</code>
          </div>
          <template v-else>
            <USelect v-model="manualNetworkId" :items="networkOptions" :placeholder="$t('ipAddresses.fields.network')" class="w-full" />
            <p v-if="showNoMatchHint" class="mt-1 text-xs text-amber-600 dark:text-amber-400">{{ $t('ipAddresses.noNetworkMatch') }}</p>
            <p v-else-if="!isIpv6 && form.ip_address.includes(':')" class="mt-1 text-xs text-amber-600 dark:text-amber-400">{{ $t('networks.ipv6.chooseNetwork') }}</p>
          </template>
        </UFormField>

        <!-- VLAN derived from the selected network (read-only) -->
        <UFormField v-if="selectedVlan" :label="$t('ipAddresses.fields.vlan')">
          <div class="flex items-center gap-2 text-sm">
            <span class="inline-block h-2.5 w-2.5 rounded-full" :style="{ backgroundColor: selectedVlan.color }" />
            <span>VLAN {{ selectedVlan.vlan_id }} · {{ selectedVlan.name }}</span>
          </div>
        </UFormField>

        <UFormField :label="$t('ipAddresses.fields.hostname')">
          <UInput v-model="form.hostname" class="w-full" />
        </UFormField>

        <div class="grid grid-cols-2 gap-3">
          <UFormField :label="$t('ipAddresses.fields.deviceType')">
            <USelect v-model="form.device_type" :items="deviceTypeOptions" :disabled="!deviceTypesReady" placeholder="-" class="w-full" />
            <p v-if="!deviceTypesReady" class="mt-1 text-xs text-muted">{{ $t('settings.categories.selectionUnavailable') }}</p>
          </UFormField>
          <UFormField :label="$t('ipAddresses.fields.status')">
            <USelect v-model="form.status" :items="allocStatusOptions" class="w-full" />
          </UFormField>
        </div>

        <UFormField :label="$t('ipAddresses.fields.macAddress')">
          <UInput v-model="form.mac_address" placeholder="AA:BB:CC:DD:EE:FF" class="w-full" />
        </UFormField>
        <UFormField :label="$t('common.description')">
          <UInput v-model="form.description" class="w-full" />
        </UFormField>
      </form>
    </template>

    <template #footer>
      <div class="flex justify-end gap-2">
        <UButton v-if="readonly" variant="subtle" color="neutral" @click="requestClose">{{ $t('common.close') }}</UButton>
        <template v-else>
          <UButton variant="subtle" color="neutral" @click="requestClose">{{ $t('common.cancel') }}</UButton>
          <UButton :loading="saving" :disabled="!effectiveNetworkId" @click="onSubmit">
            {{ editTarget ? $t('common.save') : $t('common.add') }}
          </UButton>
        </template>
      </div>
    </template>
  </USlideover>
</template>

<script setup lang="ts">
import type { IPAllocation, IpAllocationEnriched, DeviceType, AllocationStatus } from '~~/types/ipAllocation'
import type { Network } from '~~/types/network'
import type { VLAN } from '~~/types/vlan'

interface FormState {
  ip_address: string
  hostname: string
  mac_address: string
  device_type: string
  status: string
  description: string
}

const props = withDefaults(defineProps<{
  open: boolean
  readonly?: boolean
  editTarget: IpAllocationEnriched | null
  networks: Network[]
  vlans: VLAN[]
  deviceTypeOptions: { label: string; value: string }[]
  deviceTypesReady: boolean
  allocStatusOptions: { label: string; value: string }[]
  error: string
  saving: boolean
}>(), { readonly: false })

const emit = defineEmits<{
  'update:open': [value: boolean]
  submit: [payload: { networkId: string; body: Partial<IPAllocation> }]
  delete: []
  close: []
}>()

function blankForm(): FormState {
  return { ip_address: '', hostname: '', mac_address: '', device_type: '', status: 'active', description: '' }
}

const form = ref<FormState>(blankForm())
const manualNetworkId = ref('')

// Unsaved-changes guard. Closing routes through @close (parent owns open state).
const { takeSnapshot, requestClose: guardedRequestClose, onOpenChange: guardedOnOpenChange } = useSlideoverGuard(
  () => ({ ...form.value, manualNetworkId: manualNetworkId.value }),
  () => emit('close')
)

const networkOptions = computed(() =>
  props.networks.map(n => ({ label: `${n.name} (${n.subnet})`, value: n.id }))
)

// Auto-derive the network from the typed IP (add mode only); the user can override.
const derivedNetwork = computed(() => {
  if (props.editTarget) return null
  return findNetworkForIP(form.value.ip_address.trim(), props.networks.filter(n => n.address_family !== 6))
})
watch(derivedNetwork, (net) => {
  // An IPv6 network is only ever chosen explicitly, so a typed address never replaces it.
  if (net && !isIpv6.value) manualNetworkId.value = net.id
})

const effectiveNetworkId = computed(() =>
  props.editTarget ? props.editTarget.network_id : manualNetworkId.value
)

const selectedNetwork = computed(() =>
  props.networks.find(n => n.id === effectiveNetworkId.value) ?? null
)
// An entry names its own subnet, so editing does not depend on the loaded list.
const isIpv6 = computed(() => props.editTarget
  ? isIpv6PrefixText(props.editTarget.network_subnet)
  : selectedNetwork.value?.address_family === 6)
const selectedVlan = computed(() => {
  const vlanId = selectedNetwork.value?.vlan_id
  return vlanId ? props.vlans.find(v => v.id === vlanId) ?? null : null
})

const showNoMatchHint = computed(() =>
  !props.editTarget &&
  isValidIPv4(form.value.ip_address.trim()) &&
  !derivedNetwork.value &&
  !manualNetworkId.value
)

watch([() => props.open, () => props.editTarget, () => props.readonly], ([open]) => {
  if (!open) return
  if (props.editTarget) {
    const t = props.editTarget
    form.value = {
      ip_address: t.ip_address,
      hostname: t.hostname ?? '',
      mac_address: t.mac_address ?? '',
      device_type: t.device_type ?? '',
      status: t.status,
      description: t.description ?? ''
    }
    manualNetworkId.value = t.network_id
  } else {
    form.value = blankForm()
    manualNetworkId.value = ''
  }
  // derivedNetwork watch may still set manualNetworkId from a typed IP; snapshot
  // next tick so that auto-fill is part of the baseline, not a phantom edit.
  nextTick(takeSnapshot)
}, { flush: 'post' })

function optionLabel(options: { label: string; value: string }[], value?: string | null) {
  if (!value) return '—'
  return options.find(option => option.value === value)?.label ?? value
}

function requestClose() {
  if (props.readonly) {
    emit('close')
    return
  }
  guardedRequestClose()
}

function handleOpenChange(open: boolean) {
  if (open) {
    emit('update:open', true)
    return
  }
  if (props.readonly) emit('close')
  else guardedOnOpenChange(false)
}

function onDelete() {
  if (!props.readonly) emit('delete')
}

function onSubmit() {
  if (props.readonly || !effectiveNetworkId.value) return
  const body: Partial<IPAllocation> = {
    // The server refuses the address of an IPv6 entry, even unchanged.
    ...(isIpv6.value && props.editTarget ? {} : { ip_address: form.value.ip_address.trim() }),
    hostname: form.value.hostname.trim() || undefined,
    mac_address: form.value.mac_address.trim() || undefined,
    device_type: (form.value.device_type || undefined) as DeviceType | undefined,
    description: form.value.description.trim() || undefined,
    status: form.value.status as AllocationStatus
  }
  emit('submit', { networkId: effectiveNetworkId.value, body })
}
</script>
