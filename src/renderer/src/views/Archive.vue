<template>
  <div class="page-content">
    <n-h1>{{ t('archive.title') }}</n-h1>

    <div class="task-list">
      <draggable
        v-model="archivedTasksSorted"
        item-key="id"
        :animation="200"
        tag="div"
        class="draggable-container"
      >
        <template #item="{ element: task }">
          <n-card :title="task.title" class="task-card">
            <div class="card-content">
              <p v-if="task.projectId" class="project-label">
                <i class="fas fa-folder icon"></i> {{ t('tasks.project') }}:
                <a @click="viewProjectTasks(task.projectId)">{{
                  getProjectName(task.projectId)
                }}</a>
              </p>
              <p v-if="task.deadline" class="deadline-label">
                <i class="fas fa-clock icon"></i> {{ t('tasks.deadline') }}:
                {{ formatDateTime(task.deadline) }}
                <span v-if="isDeadlineApproaching(task.deadline)" class="deadline-warning">
                  <i class="fas fa-exclamation-triangle"></i> {{ t('tasks.deadlineApproaching') }}
                </span>
                <span v-if="isDeadlineOverdue(task.deadline)" class="deadline-overdue">
                  <i class="fas fa-times-circle"></i> {{ t('tasks.deadlineOverdue') }}
                </span>
              </p>
              <div
                v-if="task.priority"
                class="priority-label"
                :class="getPriorityClass(task.priority)"
              >
                <i class="fas fa-flag icon"></i> {{ t('tasks.priority') }}:
                {{ getLocalizedPriority(task.priority) }}
              </div>
              <div class="status-container">
                <i class="fas fa-check-circle icon"></i> {{ t('tasks.status') }}:
                <span :class="{ completed: task.completed }">{{
                  task.completed ? t('tasks.statuses.completed') : t('tasks.statuses.inProgress')
                }}</span>
              </div>
              <div v-if="task.tags && task.tags.length" class="tags-container">
                <i class="fas fa-tags icon"></i> {{ t('tasks.tags') }}:
                <span
                  v-for="tag in task.tags"
                  :key="tag"
                  class="tag"
                  :style="{ backgroundColor: task.tagColors[tag] || 'transparent' }"
                  >{{ tag }}</span
                >
              </div>
              <n-space>
                <n-button strong secondary type="primary" size="small" @click="restoreTask(task)">
                  {{ t('archive.restore') }}
                </n-button>
                <n-button
                  strong
                  secondary
                  type="error"
                  size="small"
                  @click="showDeleteDialog(task.id)"
                >
                  {{ t('archive.delete') }}
                </n-button>
              </n-space>
            </div>
          </n-card>
        </template>
      </draggable>
      <n-h2 v-if="!archivedTasksSorted.length">{{ t('archive.noTasks') }}</n-h2>
    </div>

    <n-modal
      v-model:show="showDeleteModal"
      :mask-closable="false"
      preset="dialog"
      :title="t('tasks.deleteModal.title')"
      :content="t('tasks.deleteModal.content')"
      :positive-text="t('tasks.deleteModal.confirm')"
      :negative-text="t('tasks.deleteModal.cancel')"
      @positive-click="handleDeleteTask"
      @negative-click="handleCancelDelete"
    />
  </div>
</template>

<script lang="ts">
import { defineComponent, ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { NH1, NH2, NSpace, NCard, NModal, NButton, useNotification } from 'naive-ui'
import { tasks, type Task, saveTasksToLocalStorage, projects } from '../utils/storage'
import { isDarkTheme } from '../store/theme'
import Draggable from 'vuedraggable'
import { useI18n } from 'vue-i18n'

export default defineComponent({
  name: 'Archive',
  components: {
    NH1,
    NH2,
    NSpace,
    NCard,
    NModal,
    NButton,
    Draggable
  },
  setup() {
    const router = useRouter()
    const notification = useNotification()
    const { t } = useI18n()

    const showDeleteModal = ref<boolean>(false)
    const taskToDelete = ref<number | null>(null)

    const getProjectName = (projectId: number): string => {
      const project = projects.value.find((p) => p.id === projectId)
      return project ? project.name : t('tasks.noProject')
    }

    const getLocalizedPriority = (priority: string | undefined): string => {
      if (!priority) return t('tasks.notSet')
      return t(`tasks.priorities.${priority}`)
    }

    const getPriorityClass = (priority: string | undefined): string => {
      switch (priority) {
        case 'low':
          return 'priority-low'
        case 'medium':
          return 'priority-medium'
        case 'high':
          return 'priority-high'
        default:
          return ''
      }
    }

    const formatDateTime = (date: Date): string => {
      return date.toLocaleString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    }

    const isDeadlineApproaching = (deadline: Date): boolean => {
      const now = new Date()
      const diffMs = deadline.getTime() - now.getTime()
      const diffHours = diffMs / (1000 * 60 * 60)
      return diffHours <= 24 && diffHours > 0 && !isDeadlineOverdue(deadline)
    }

    const isDeadlineOverdue = (deadline: Date): boolean => {
      const now = new Date()
      return deadline < now
    }

    const archivedTasksSorted = computed({
      get(): Task[] {
        return tasks.value.filter((task) => task.archived)
      },
      set(newTasks: Task[]): void {
        const nonArchivedTasks = tasks.value.filter((task) => !task.archived)
        tasks.value = [...nonArchivedTasks, ...newTasks]
        saveTasksToLocalStorage()
      }
    })

    const restoreTask = (task: Task): void => {
      const taskIndex = tasks.value.findIndex((t) => t.id === task.id)
      if (taskIndex !== -1) {
        tasks.value[taskIndex] = { ...task, archived: false }
        saveTasksToLocalStorage()
        notification.success({
          title: t('notifications.success'),
          content: t('tasks.notifications.restored', { title: task.title }),
          duration: 3000
        })
      }
    }

    const showDeleteDialog = (taskId: number): void => {
      taskToDelete.value = taskId
      showDeleteModal.value = true
    }

    const handleDeleteTask = (): void => {
      if (taskToDelete.value !== null) {
        tasks.value = tasks.value.filter((task) => task.id !== taskToDelete.value)
        taskToDelete.value = null
        saveTasksToLocalStorage()
        notification.success({
          title: t('notifications.success'),
          content: t('tasks.notifications.deleted'),
          duration: 3000
        })
      }
      showDeleteModal.value = false
    }

    const handleCancelDelete = (): void => {
      taskToDelete.value = null
      showDeleteModal.value = false
    }

    const viewProjectTasks = (projectId: number): void => {
      router.push({ path: '/tasks', query: { projectId: projectId.toString() } })
    }

    return {
      t,
      archivedTasksSorted,
      getProjectName,
      formatDateTime,
      isDeadlineApproaching,
      isDeadlineOverdue,
      getLocalizedPriority,
      getPriorityClass,
      restoreTask,
      showDeleteDialog,
      handleDeleteTask,
      handleCancelDelete,
      showDeleteModal,
      taskToDelete,
      viewProjectTasks,
      isDarkTheme
    }
  }
})
</script>

<style scoped>
.page-content {
  padding: 20px;
  background-color: v-bind('isDarkTheme ? "#1a1a1a" : "#ffffff"');
  color: v-bind('isDarkTheme ? "#ffffff" : "#000000"');
}

.task-list {
  margin-top: 20px;
}

/* Кастомные стили для модального окна */
:deep(.n-modal) {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  max-width: 400px;
  width: 100%;
  margin: 0;
}

/* Стили для пространства между карточками */
.draggable-container {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* Стили для карточек задач */
.task-card {
  background: v-bind('isDarkTheme ? "linear-gradient(135deg, #2a2a2a, #1a1a1a)" : "#ffffff"');
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease;
}

.task-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
}

.card-content {
  padding: 16px;
}

.project-label,
.deadline-label,
.status-container {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
  font-size: 14px;
  color: v-bind('isDarkTheme ? "#cccccc" : "#666666"');
}

.project-label a {
  margin-left: 4px;
  color: v-bind('isDarkTheme ? "#a0a0a0" : "#444444"');
  text-decoration: none;
  transition: color 0.3s ease;
}

.project-label a:hover {
  color: v-bind('isDarkTheme ? "#ffffff" : "#000000"');
  text-decoration: underline;
}

.deadline-label .deadline-warning {
  color: #ff9800;
  margin-left: 8px;
  font-weight: bold;
  display: flex;
  align-items: center;
}

.deadline-label .deadline-warning i {
  margin-right: 4px;
}

.deadline-label .deadline-overdue {
  color: #f44336;
  margin-left: 8px;
  font-weight: bold;
  display: flex;
  align-items: center;
}

.deadline-label .deadline-overdue i {
  margin-right: 4px;
}

.status-container {
  margin-bottom: 12px;
}

.status-container .completed {
  color: #4caf50;
  font-weight: bold;
  margin-left: 4px;
}

.status-container span:not(.completed) {
  color: #ff9800;
  margin-left: 4px;
}

/* Стили для иконок Font Awesome */
.icon {
  margin-right: 8px;
  font-size: 16px;
  color: v-bind('isDarkTheme ? "#888888" : "#666666"');
  transition: color 0.3s ease;
}

.project-label .icon {
  color: v-bind('isDarkTheme ? "#a0a0a0" : "#555555"');
}

.deadline-label .icon {
  color: v-bind('isDarkTheme ? "#ff9800" : "#e68900"');
}

.status-container .icon {
  color: v-bind('isDarkTheme ? "#4caf50" : "#388e3c"');
}

.deadline-label .deadline-warning i {
  color: #ff9800;
}

.deadline-label .deadline-overdue i {
  color: #f44336;
}

/* Эффекты при перетаскивании */
:deep(.sortable-ghost) {
  opacity: 0.5;
  background: v-bind('isDarkTheme ? "#333333" : "#f0f0f0"');
  border-radius: 12px;
}

:deep(.sortable-chosen) {
  border: 2px dashed #409eff;
}

/* Стили для приоритета */
.priority-label.priority-low {
  color: #4caf50;
}

.priority-label.priority-medium {
  color: #ff9800;
}

.priority-label.priority-high {
  color: #f44336;
}

/* Стили для меток с цветами */
.tags-container {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
  font-size: 14px;
  color: v-bind('isDarkTheme ? "#cccccc" : "#666666"');
}

.tags-container .tag {
  background-color: v-bind('isDarkTheme ? "#333333" : "#e0e0e0"');
  color: v-bind('isDarkTheme ? "#ffffff" : "#333333"');
  padding: 2px 8px;
  border-radius: 12px;
  margin-left: 4px;
  font-size: 12px;
  display: inline-block;
  transition: background-color 0.3s ease;
}

.tags-container .tag:hover {
  filter: brightness(1.2);
  cursor: pointer;
}

.tags-container .icon {
  color: v-bind('isDarkTheme ? "#888888" : "#666666"');
}

.priority-label {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
  font-size: 14px;
  color: v-bind('isDarkTheme ? "#cccccc" : "#666666"');
}

.priority-label .icon {
  color: inherit;
}
</style>
