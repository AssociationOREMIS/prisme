<script setup lang="ts">
import { computed } from 'vue'

export interface PrSkeletonProps {
  variant?: 'text' | 'block' | 'circle'
}

const props = withDefaults(defineProps<PrSkeletonProps>(), {
  variant: 'block',
})

// Its size and corners come from layout.css, in a layer: a class given to the placeholder wins.
const skeletonClass = computed(() => [
  'pr-skeleton pr:block pr:overflow-hidden pr:bg-[linear-gradient(90deg,var(--pr-color-skeleton),var(--pr-color-skeleton-shine),var(--pr-color-skeleton))] pr:bg-[length:200%_100%] pr:animate-[pr-skeleton_1.4s_ease-in-out_infinite]',
  `pr-skeleton--${props.variant}`,
])
</script>

<template>
  <span :class="skeletonClass" aria-hidden="true" />
</template>
