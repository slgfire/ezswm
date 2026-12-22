<template>
  <!-- UIcon always sets aria-hidden, so the label sits on a wrapper -->
  <span role="img" :aria-label="$t('dashboard.favorite')" class="flex shrink-0">
    <UIcon name="i-heroicons-star-solid" class="h-3.5 w-3.5 text-amber-400" />
  </span>
</template>
