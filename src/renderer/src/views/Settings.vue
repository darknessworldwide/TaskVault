<template>
  <div class="page-content">
    <n-h1>{{ t('settings.title') }}</n-h1>

    <n-space vertical size="large">
      <n-card :title="t('settings.language.title')">
        <n-space align="center">
          <n-select
            v-model:value="currentLanguage"
            :options="languageOptions"
            style="min-width: 140px"
          />
        </n-space>
      </n-card>

      <n-card :title="t('settings.theme.title')">
        <n-space align="center">
          <span>{{ t('settings.theme.darkMode') }}</span>
          <n-switch v-model:value="isDarkTheme" />
        </n-space>
      </n-card>

      <n-card :title="t('settings.notifications.title')">
        <n-space align="center">
          <span>{{ t('settings.notifications.enableDeadlines') }}</span>
          <n-switch v-model:value="areDeadlineNotificationsEnabled" />
        </n-space>
      </n-card>

      <n-card :title="t('settings.dataManagement.title')">
        <n-space>
          <n-button type="primary" @click="exportData">
            <template #icon>
              <i class="fas fa-download"></i>
            </template>
            {{ t('settings.dataManagement.export') }}
          </n-button>

          <n-button type="info" @click="triggerImport">
            <template #icon>
              <i class="fas fa-upload"></i>
            </template>
            {{ t('settings.dataManagement.import') }}
          </n-button>
          <input
            ref="fileInput"
            type="file"
            style="display: none"
            accept=".json"
            @change="handleFileImport"
          />
        </n-space>
      </n-card>

      <n-card :title="t('settings.dataClear.title')">
        <n-space vertical>
          <n-button strong secondary type="error" @click="showClearStorageDialog">
            {{ t('settings.dataClear.button') }}
          </n-button>
          <p class="warning-text">
            {{ t('settings.dataClear.warning') }}
          </p>
        </n-space>
      </n-card>
    </n-space>

    <n-modal
      v-model:show="showClearStorageModal"
      preset="dialog"
      :title="t('settings.dataClear.modal.title')"
      :content="t('settings.dataClear.modal.content')"
      :positive-text="t('settings.dataClear.modal.confirm')"
      :negative-text="t('settings.dataClear.modal.cancel')"
      :on-positive-click="handleClearStorage"
      :on-negative-click="handleCancelClearStorage"
      :positive-button-props="{ type: 'error' }"
      :negative-button-props="{ type: 'default' }"
      :mask-closable="true"
    />
  </div>
</template>

<script lang="ts">
import { defineComponent, ref, watch } from 'vue'
import { useNotification } from 'naive-ui'
import { NH1, NCard, NSpace, NSwitch, NButton, NModal, NSelect } from 'naive-ui'
import { isDarkTheme } from '../store/theme'
import {
  tasks,
  projects,
  saveTasksToLocalStorage,
  saveProjectsToLocalStorage
} from '../utils/storage'
import { notifiedTasks } from './Tasks.vue'
import { useI18n } from 'vue-i18n'
import { setLocale, Locale } from '../i18n'

interface ImportedTask {
  id: number
  title: string
  completed: boolean
  projectId?: number
  deadline?: string
  archived: boolean
  tags: string[]
  tagColors: { [key: string]: string }
  priority?: string
  createdAt?: string
}

export default defineComponent({
  name: 'Settings',
  components: {
    NH1,
    NCard,
    NSpace,
    NSwitch,
    NButton,
    NModal,
    NSelect
  },
  setup() {
    const { t } = useI18n()
    const notification = useNotification()
    const fileInput = ref<HTMLInputElement | null>(null)

    const showClearStorageModal = ref<boolean>(false)
    const currentLanguage = ref<Locale>((localStorage.getItem('language') as Locale) || Locale.RU)

    const languageOptions = [
      { label: 'Русский', value: Locale.RU },
      { label: 'English', value: Locale.EN }
    ]

    const areDeadlineNotificationsEnabled = ref<boolean>(
      localStorage.getItem('deadlineNotificationsEnabled')
        ? JSON.parse(localStorage.getItem('deadlineNotificationsEnabled')!)
        : true
    )

    watch(areDeadlineNotificationsEnabled, (newValue) => {
      localStorage.setItem('deadlineNotificationsEnabled', JSON.stringify(newValue))
      if (!newValue) {
        notifiedTasks.value.clear()
      }
    })

    watch(currentLanguage, (newValue) => {
      setLocale(newValue)
    })

    const showClearStorageDialog = (): void => {
      showClearStorageModal.value = true
    }

    const handleClearStorage = (): void => {
      localStorage.removeItem('tasks')
      localStorage.removeItem('projects')
      tasks.value = []
      projects.value = []
      saveTasksToLocalStorage()
      saveProjectsToLocalStorage()

      notification.success({
        title: t('settings.dataClear.success'),
        duration: 3000
      })

      showClearStorageModal.value = false
    }

    const handleCancelClearStorage = (): void => {
      showClearStorageModal.value = false
    }

    const exportData = (): void => {
      const exportData = {
        tasks: tasks.value,
        projects: projects.value,
        settings: {
          language: localStorage.getItem('language'),
          deadlineNotificationsEnabled: localStorage.getItem('deadlineNotificationsEnabled'),
          theme: localStorage.getItem('theme')
        }
      }

      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `taskmanager-backup-${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      notification.success({
        title: t('notifications.success'),
        content: t('settings.dataManagement.exportSuccess'),
        duration: 3000
      })
    }

    const triggerImport = (): void => {
      if (fileInput.value) {
        fileInput.value.click()
      }
    }

    const handleFileImport = (event: Event): void => {
      const target = event.target as HTMLInputElement
      const file = target.files?.[0]

      if (file) {
        const reader = new FileReader()
        reader.onload = (e): void => {
          try {
            const importedData = JSON.parse(e.target?.result as string)

            if (!importedData.tasks || !importedData.projects) {
              throw new Error('Invalid file format')
            }

            // Преобразование строковых дат в объекты Date для задач
            const processedTasks = importedData.tasks.map((task: ImportedTask) => ({
              ...task,
              deadline: task.deadline ? new Date(task.deadline) : undefined,
              createdAt: task.createdAt ? new Date(task.createdAt) : new Date()
            }))

            tasks.value = processedTasks
            projects.value = importedData.projects
            saveTasksToLocalStorage()
            saveProjectsToLocalStorage()

            if (importedData.settings) {
              if (importedData.settings.language) {
                localStorage.setItem('language', importedData.settings.language)
                currentLanguage.value = importedData.settings.language
              }
              if (importedData.settings.deadlineNotificationsEnabled !== undefined) {
                localStorage.setItem(
                  'deadlineNotificationsEnabled',
                  importedData.settings.deadlineNotificationsEnabled
                )
                areDeadlineNotificationsEnabled.value = JSON.parse(
                  importedData.settings.deadlineNotificationsEnabled
                )
              }
              if (importedData.settings.theme) {
                localStorage.setItem('theme', importedData.settings.theme)
                isDarkTheme.value = importedData.settings.theme === 'dark'
              }
            }

            notifiedTasks.value.clear()

            notification.success({
              title: t('notifications.success'),
              content: t('settings.dataManagement.importSuccess'),
              duration: 3000
            })

            if (fileInput.value) {
              fileInput.value.value = ''
            }
          } catch (error) {
            notification.error({
              title: t('notifications.error'),
              content: t('settings.dataManagement.importError' + error),
              duration: 3000
            })
          }
        }
        reader.readAsText(file)
      }
    }

    return {
      t,
      isDarkTheme,
      areDeadlineNotificationsEnabled,
      showClearStorageModal,
      currentLanguage,
      languageOptions,
      showClearStorageDialog,
      handleClearStorage,
      handleCancelClearStorage,
      exportData,
      triggerImport,
      handleFileImport,
      fileInput
    }
  }
})
</script>

<style scoped>
.page-content {
  padding: 20px;
  min-height: 100vh;
  width: 100%;
  box-sizing: border-box;
  background-color: v-bind('isDarkTheme ? "#1a1a1a" : "#f0f2f5"');
}

.warning-text {
  color: v-bind('isDarkTheme ? "#ff4d4f" : "#ff4d4f"');
  font-size: 14px;
  margin-top: 8px;
}

:deep(.n-card) {
  background-color: v-bind('isDarkTheme ? "#2a2a2a" : "#ffffff"');
}

:deep(.n-card-header__title) {
  color: v-bind('isDarkTheme ? "#ffffff" : "#000000"');
}

:deep(.n-card__content) {
  color: v-bind('isDarkTheme ? "#cccccc" : "#666666"');
}

:deep(.n-h1) {
  color: v-bind('isDarkTheme ? "#ffffff" : "#000000"');
  margin-bottom: 24px;
}

:deep(.n-space) {
  width: 100%;
}

.settings-section {
  margin-bottom: 20px;
}

.settings-section .n-space {
  margin-top: 16px;
}
</style>
