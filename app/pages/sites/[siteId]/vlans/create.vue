<template>
  <div class="mx-auto w-full max-w-5xl px-6 py-6">
    <div class="mb-6 flex items-start gap-3">
      <UButton icon="i-heroicons-arrow-left" variant="ghost" :to="`/sites/${siteId}/vlans`" :aria-label="$t('common.back')" />
      <div>
        <h1 class="text-2xl font-bold">{{ $t('vlans.create') }}</h1>
        <p class="mt-1 text-sm text-muted">{{ $t('vlans.createDescription') }}</p>
      </div>
    </div>

    <div v-if="!authResolved" class="flex justify-center py-12" role="status" aria-live="polite">
      <UIcon name="i-heroicons-arrow-path" class="h-6 w-6 animate-spin text-muted" />
    </div>
    <div v-else-if="!canEditInfrastructure" class="space-y-4">
      <SharedViewOnlyNotice />
      <UButton color="neutral" variant="subtle" :to="`/sites/${siteId}/vlans`">{{ $t('common.back') }}</UButton>
    </div>

    <UForm v-else :state="form" :validate="validate" :validate-on="['blur', 'change']" novalidate @submit.prevent="onSubmit">
      <div class="space-y-6">
        <div class="list-container rounded-lg bg-default p-5">
          <h2 class="mb-4 text-sm font-semibold uppercase tracking-wider text-muted">VLAN</h2>
          <div class="space-y-4">
            <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
              <UFormField :label="$t('vlans.fields.vlanId')" name="vlan_id" required>
                <UInput v-model.number="form.vlan_id" type="number" :min="1" :max="4094" :placeholder="$t('vlans.fields.vlanId')" class="w-full" />
              </UFormField>
              <UFormField :label="$t('vlans.fields.name')" name="name" required>
                <UInput v-model="form.name" :placeholder="$t('vlans.fields.name')" class="w-full" />
              </UFormField>
              <UFormField :label="$t('vlans.fields.status')">
                <USelect v-model="form.status" :items="statusOptions" class="w-full" />
              </UFormField>
              <UFormField :label="$t('vlans.fields.routingDevice')">
                <UInput v-model="form.routing_device" :placeholder="$t('vlans.fields.routingDevice')" class="w-full" />
              </UFormField>
            </div>
            <UFormField :label="$t('common.description')">
              <UTextarea v-model="form.description" :placeholder="$t('common.description')" :rows="2" class="w-full" />
            </UFormField>
            <UFormField :label="$t('vlans.fields.color')" name="color" required>
              <div class="flex items-center gap-2">
                <label class="relative flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-md border border-default">
                  <input v-model="form.color" type="color" class="absolute inset-0 h-full w-full cursor-pointer opacity-0">
                  <span class="h-5 w-5 rounded" :style="{ backgroundColor: form.color }" />
                </label>
                <UInput v-model="form.color" placeholder="#FF5733" class="w-32 font-mono" />
              </div>
            </UFormField>
          </div>
        </div>
      </div>

      <div class="mt-4 flex justify-end gap-3">
        <UButton variant="ghost" color="neutral" :to="`/sites/${siteId}/vlans`">
          {{ $t('common.cancel') }}
        </UButton>
        <!-- mousedown.prevent: the blur would remove a field error and move the button before the click lands -->
        <UButton type="submit" :loading="submitting" icon="i-heroicons-check" @mousedown.prevent>
          {{ $t('common.save') }}
        </UButton>
      </div>
    </UForm>
  </div>
</template>

<script setup lang="ts">
import type { VLAN } from '~~/types/vlan'

definePageMeta({
  middleware: [async (to) => {
    const auth = useAuth()
    if (!auth.authResolved.value) await auth.fetchUser()
    if (!auth.canEditInfrastructure.value) {
      return navigateTo({
        path: `/sites/${to.params.siteId}/vlans`,
        query: { access: 'readonly' }
      })
    }
  }]
})

const route = useRoute()
const siteId = computed(() => route.params.siteId as string)
const { t } = useI18n()
useHead({ title: t('vlans.create') })
const toast = useToast()
const router = useRouter()
const { authResolved, canEditInfrastructure, handleInfrastructureForbidden } = useAuth()
const { create } = useVlans()
let permissionGeneration = 0
let accessChangeNoticeShown = false

function noticeAccessChanged() {
  if (accessChangeNoticeShown) return
  accessChangeNoticeShown = true
  toast.add({ title: t('permissions.accessChanged'), color: 'warning' })
}

const submitting = ref(false)

const form = ref({
  vlan_id: null as number | null,
  name: '',
  description: '',
  status: 'active',
  routing_device: '',
  color: '#3498DB'
})

const statusOptions = computed(() => [
  { label: t('common.active'), value: 'active' },
  { label: t('common.inactive'), value: 'inactive' }
])

const { clearDirty } = useUnsavedChanges(form)

// Try to fetch suggested color on mount
onMounted(async () => {
  if (!authResolved.value || !canEditInfrastructure.value) return
  const generation = permissionGeneration
  try {
    const suggestion = await $fetch<{ color?: string }>('/api/vlans/suggest-color')
    if (generation === permissionGeneration && canEditInfrastructure.value && suggestion?.color) {
      form.value.color = suggestion.color
    }
  } catch (err: unknown) {
    const access = await handleInfrastructureForbidden(err)
    if (access === 'demoted') noticeAccessChanged()
    if (access === 'demoted' || access === 'already-handled') return
    // Use default color
  }
  if (generation !== permissionGeneration || !canEditInfrastructure.value) return
  await nextTick()
  if (generation !== permissionGeneration || !canEditInfrastructure.value) return
  clearDirty()
})

function validate(state: typeof form.value) {
  const errors: { name: string; message: string }[] = []
  if (!state.vlan_id || state.vlan_id < 1 || state.vlan_id > 4094) {
    errors.push({ name: 'vlan_id', message: t('networks.validation.vlanIdRange') })
  }
  if (!state.name?.trim()) {
    errors.push({ name: 'name', message: t('networks.validation.nameRequired') })
  }
  if (!state.color?.match(/^#[0-9A-Fa-f]{6}$/)) {
    errors.push({ name: 'color', message: t('networks.validation.colorFormat') })
  }
  return errors
}

async function onSubmit() {
  if (!authResolved.value || !canEditInfrastructure.value) return
  const generation = permissionGeneration
  submitting.value = true
  let result: unknown
  try {
    const body: Record<string, unknown> = {
      vlan_id: form.value.vlan_id,
      name: form.value.name.trim(),
      description: form.value.description.trim() || undefined,
      status: form.value.status,
      routing_device: form.value.routing_device.trim() || undefined,
      color: form.value.color.toUpperCase()
    }
    if (siteId.value && siteId.value !== 'all') {
      body.site_id = siteId.value
    }
    result = await create(body)
    if (generation !== permissionGeneration || !canEditInfrastructure.value) return
    clearDirty()
    toast.add({ title: t('vlans.messages.created'), color: 'success' })
  } catch (err: unknown) {
    const access = await handleInfrastructureForbidden(err)
    if (access === 'demoted') {
      noticeAccessChanged()
      return
    }
    if (access === 'already-handled') return
    const error = err as { data?: { message?: string } }
    toast.add({ title: error?.data?.message || t('errors.serverError'), color: 'error' })
    return
  } finally {
    submitting.value = false
  }
  if (generation === permissionGeneration && canEditInfrastructure.value) {
    await router.push(`/sites/${siteId.value}/vlans/${(result as VLAN).id}`)
  }
}

watch(canEditInfrastructure, (canEdit, wasEditable) => {
  if (!wasEditable || canEdit || !authResolved.value) return
  permissionGeneration++
  form.value = {
    vlan_id: null,
    name: '',
    description: '',
    status: 'active',
    routing_device: '',
    color: '#3498DB'
  }
  // Discard revoked draft state without opening the unsaved-changes flow.
  clearDirty()
  void navigateTo({ path: `/sites/${siteId.value}/vlans`, query: { access: 'readonly' } })
}, { flush: 'sync' })
</script>
