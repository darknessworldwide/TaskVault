<template>
  <n-notification-provider>
    <slot />
  </n-notification-provider>
</template>

<script lang="ts" setup>
import { NNotificationProvider } from 'naive-ui'

// Ничего не экспортируем через defineExpose, так как нам не нужно предоставлять методы/свойства родительскому компоненту
defineExpose({})
</script>
