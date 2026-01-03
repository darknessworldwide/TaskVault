<template>
  <n-menu
    :options="menuOptions"
    :value="activeKey"
    class="fixed-menu"
    @update:value="handleMenuSelect"
  />
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue'
import { NMenu, type MenuOption } from 'naive-ui'
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { h } from 'vue'
import { isDarkTheme } from '../store/theme'

export default defineComponent({
  name: 'SideMenu',
  components: {
    NMenu
  },
  setup() {
    const router = useRouter()
    const route = useRoute()
    const { t } = useI18n()

    const menuOptions: MenuOption[] = [
      {
        label: () => t('menu.home'),
        key: 'home',
        path: '/',
        icon: () => h('i', { class: 'fas fa-home' })
      },
      {
        label: () => t('menu.projects'),
        key: 'projects',
        path: '/projects',
        icon: () => h('i', { class: 'fas fa-folder' })
      },
      {
        label: () => t('menu.tasks'),
        key: 'tasks',
        path: '/tasks',
        icon: () => h('i', { class: 'fas fa-tasks' })
      },
      {
        label: () => t('menu.archive'),
        key: 'archive',
        path: '/archive',
        icon: () => h('i', { class: 'fas fa-archive' })
      },
      {
        label: () => t('menu.settings'),
        key: 'settings',
        path: '/settings',
        icon: () => h('i', { class: 'fas fa-cog' })
      }
    ]

    const activeKey = computed(() => {
      const currentPath = route.path
      const matchedOption = menuOptions.find((option) => option.path === currentPath)
      return matchedOption ? matchedOption.key : 'home'
    })

    const handleMenuSelect = (key: string): void => {
      const selected = menuOptions.find((option) => option.key === key)
      if (selected?.path) {
        router.push(selected.path)
      }
    }

    return {
      menuOptions,
      activeKey,
      handleMenuSelect,
      isDarkTheme
    }
  }
})
</script>

<style scoped>
.fixed-menu {
  position: fixed;
  left: 0;
  top: 0;
  bottom: 0;
  width: 250px;
  z-index: 1;
  background-color: v-bind('isDarkTheme ? "#1a1a1a" : "#ffffff"');
}

:deep(.n-menu) {
  background-color: v-bind('isDarkTheme ? "#1a1a1a" : "#f0f2f5"');
}

:deep(.n-menu-item-content) {
  color: v-bind('isDarkTheme ? "#ffffff" : "#666666"') !important;
  display: flex;
  align-items: center;
}

:deep(.n-menu-item-content--selected) {
  background-color: v-bind('isDarkTheme ? "#3a3a3a" : "#d4edda"') !important;
  color: v-bind('isDarkTheme ? "#ffffff" : "#155724"') !important;
}

:deep(.n-menu-item-content::before),
:deep(.n-menu-item-content::after) {
  display: none !important;
}

:deep(.n-menu-item-content:hover) {
  background-color: v-bind('isDarkTheme ? "#2a2a2a" : "#e0e0e0"') !important;
  transition: background-color 0.3s ease;
}

:deep(.n-menu-item-content i) {
  margin-right: 10px;
  font-size: 18px;
}
</style>
