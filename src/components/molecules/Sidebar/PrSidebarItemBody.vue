<script setup lang="ts">
import { computed } from 'vue'
import {
  sidebarItemDescriptionClass,
  sidebarItemLabelActiveClass,
  sidebarItemLabelBaseClass,
} from './sidebarItemStyles'

const props = defineProps<{
  label: string
  description?: string
  active?: boolean
}>()

const labelClass = computed(() => [
  sidebarItemLabelBaseClass,
  props.active ? sidebarItemLabelActiveClass : '',
])
</script>

<template>
  <!-- minmax(0,1fr): a word too long for the menu in a large text breaks instead of sticking out. -->
  <span class="pr-sidebar-item__body pr:grid pr:grid-cols-[minmax(0,1fr)] pr:min-w-0 pr:flex-auto pr:gap-0.5">
    <span :class="labelClass">
      {{ label }}
    </span>
    <span v-if="description" :class="sidebarItemDescriptionClass">{{ description }}</span>
  </span>
</template>
