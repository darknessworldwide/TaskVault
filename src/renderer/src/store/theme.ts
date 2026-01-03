import { ref, computed, watch } from 'vue'
import { darkTheme } from 'naive-ui'

export const isDarkTheme = ref<boolean>(false)

const savedTheme = localStorage.getItem('theme')
if (savedTheme) {
  isDarkTheme.value = savedTheme === 'dark'
}

const saveTheme = (): void => {
  localStorage.setItem('theme', isDarkTheme.value ? 'dark' : 'light')
}

watch(isDarkTheme, saveTheme)

export const currentTheme = computed(() => (isDarkTheme.value ? darkTheme : null))
