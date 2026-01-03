<template>
  <div class="page-content">
    <n-h1>{{ t('tasks.title') }}</n-h1>

    <n-form @submit.prevent="addTask">
      <n-form-item :label="t('tasks.newTask')">
        <n-input v-model:value="newTaskTitle" :placeholder="t('tasks.enterTaskName')" />
      </n-form-item>
      <n-form-item :label="t('tasks.tags')">
        <n-input v-model:value="newTaskTags" :placeholder="t('tasks.enterTags')" />
      </n-form-item>
      <n-form-item :label="t('tasks.priority')">
        <n-select
          v-model:value="newTaskPriority"
          :options="priorityOptions"
          :placeholder="t('tasks.selectPriority')"
          clearable
        />
      </n-form-item>
      <n-button strong secondary type="primary" @click="addTask">{{ t('tasks.addTask') }}</n-button>
    </n-form>

    <div class="filter-sort-search">
      <n-space align="center">
        <n-form-item :label="t('tasks.search')">
          <n-input
            v-model:value="searchQuery"
            :placeholder="t('tasks.searchByTitle')"
            clearable
            @input="applyFilters"
          />
        </n-form-item>
        <n-form-item :label="t('tasks.status')">
          <n-select
            v-model:value="statusFilter"
            :options="statusFilterOptions"
            :placeholder="t('tasks.filterByStatus')"
            clearable
            @update:value="applyFilters"
          />
        </n-form-item>
        <n-form-item :label="t('tasks.priority')">
          <n-select
            v-model:value="priorityFilter"
            :options="priorityFilterOptions"
            :placeholder="t('tasks.filterByPriority')"
            clearable
            @update:value="applyFilters"
          />
        </n-form-item>
        <n-form-item :label="t('tasks.tag')">
          <n-select
            v-model:value="tagFilter"
            :options="tagFilterOptions"
            :placeholder="t('tasks.filterByTags')"
            clearable
            @update:value="applyFilters"
          />
        </n-form-item>
        <n-form-item :label="t('tasks.sort')">
          <n-select
            v-model:value="sortOption"
            :options="sortOptions"
            :placeholder="t('tasks.sortBy')"
            clearable
            @update:value="applySort"
          />
        </n-form-item>
      </n-space>
    </div>

    <div class="task-list">
      <draggable
        v-model="filteredTasksSorted"
        item-key="id"
        :animation="200"
        tag="div"
        class="draggable-container"
        @end="saveTaskOrder"
      >
        <template #item="{ element: task }">
          <n-card :title="task.title" class="task-card">
            <div class="card-content">
              <p v-if="!projectId && task.projectId" class="project-label">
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
              <div class="priority-label" :class="getPriorityClass(task.priority)">
                <i class="fas fa-flag icon"></i> {{ t('tasks.priority') }}:
                {{ getLocalizedPriority(task.priority) }}
              </div>
              <div class="status-container">
                <i class="fas fa-check-circle icon"></i> {{ t('tasks.status') }}:
                <span :class="{ completed: task.completed }">{{
                  task.completed ? t('tasks.completed') : t('tasks.inProgress')
                }}</span>
              </div>
              <div v-if="task.tags && task.tags.length" class="tags-container">
                <i class="fas fa-tag icon"></i> {{ t('tasks.tags') }}:
                <span
                  v-for="tag in task.tags"
                  :key="tag"
                  class="tag"
                  :style="{ backgroundColor: task.tagColors[tag] || 'transparent' }"
                  >{{ tag }}</span
                >
              </div>
              <n-space>
                <n-button size="small" @click="toggleTaskStatus(task)">
                  {{ task.completed ? t('tasks.markUncomplete') : t('tasks.markComplete') }}
                </n-button>
                <n-button
                  strong
                  secondary
                  type="info"
                  size="small"
                  @click="
                    showEditDialog(
                      task.id,
                      task.title,
                      task.projectId,
                      task.deadline,
                      task.tags,
                      task.tagColors,
                      task.priority
                    )
                  "
                  >{{ t('tasks.edit') }}</n-button
                >
                <n-button
                  v-if="task.completed || (task.deadline && isDeadlineOverdue(task.deadline))"
                  strong
                  secondary
                  type="warning"
                  size="small"
                  @click="archiveTask(task)"
                  >{{ t('tasks.archive') }}</n-button
                >
                <n-button
                  strong
                  secondary
                  type="error"
                  size="small"
                  @click="showDeleteDialog(task.id)"
                  >{{ t('tasks.delete') }}</n-button
                >
              </n-space>
            </div>
          </n-card>
        </template>
      </draggable>
      <n-h2 v-if="!filteredTasksSorted.length">{{ t('tasks.noTasks') }}</n-h2>
    </div>

    <n-modal
      v-model:show="showEditModal"
      preset="dialog"
      :title="t('tasks.editModal.title')"
      :positive-text="t('tasks.editModal.save')"
      :negative-text="t('tasks.editModal.cancel')"
      :on-positive-click="handleEditTask"
      :on-negative-click="handleCancelEdit"
      :positive-button-props="{ type: 'primary' }"
      :negative-button-props="{ type: 'default' }"
      :mask-closable="true"
    >
      <n-form>
        <n-form-item :label="t('tasks.taskName')">
          <n-input v-model:value="editedTaskTitle" :placeholder="t('tasks.enterTaskName')" />
        </n-form-item>
        <n-form-item :label="t('tasks.project')">
          <n-select
            v-model:value="editedTaskProjectId"
            :options="projectOptions"
            :placeholder="t('tasks.selectProject')"
            clearable
          />
        </n-form-item>
        <n-form-item :label="t('tasks.deadline')">
          <n-date-picker
            v-model:value="editedTaskDeadlineTimestamp"
            type="datetime"
            :placeholder="t('tasks.selectDeadline')"
            clearable
          />
        </n-form-item>
        <n-form-item :label="t('tasks.tags')">
          <n-input v-model:value="editedTaskTags" :placeholder="t('tasks.enterTags')" />
        </n-form-item>
        <n-form-item :label="t('tasks.tagColors')">
          <n-color-picker
            v-model:value="editedTagColors"
            :modes="['rgb', 'hex']"
            :show-alpha="false"
            :actions="['clear']"
            clearable
            @update:value="syncEditedTagColors"
          />
        </n-form-item>
        <n-form-item :label="t('tasks.priority')">
          <n-select
            v-model:value="editedTaskPriority"
            :options="priorityOptions"
            :placeholder="t('tasks.selectPriority')"
            clearable
          />
        </n-form-item>
      </n-form>
    </n-modal>

    <n-modal
      v-model:show="showDeleteModal"
      preset="dialog"
      :title="t('tasks.deleteModal.title')"
      :content="t('tasks.deleteModal.content')"
      :positive-text="t('tasks.deleteModal.confirm')"
      :negative-text="t('tasks.deleteModal.cancel')"
      :on-positive-click="handleDeleteTask"
      :on-negative-click="handleCancelDelete"
      :positive-button-props="{ type: 'error' }"
      :negative-button-props="{ type: 'default' }"
      :mask-closable="true"
    />
  </div>
</template>

<script lang="ts">
import { defineComponent, ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import {
  NH1,
  NH2,
  NForm,
  NFormItem,
  NInput,
  NButton,
  NSpace,
  NCard,
  NModal,
  NSelect,
  type SelectOption,
  NDatePicker,
  NColorPicker,
  useNotification
} from 'naive-ui'
import router from '../router'
import { tasks, type Task, saveTasksToLocalStorage } from '../utils/storage'
import { projects } from '../utils/storage'
import { isDarkTheme } from '../store/theme'
import Draggable from 'vuedraggable'

export const notifiedTasks = ref<Set<number>>(new Set())

export default defineComponent({
  name: 'Tasks',
  components: {
    NH1,
    NH2,
    NForm,
    NFormItem,
    NInput,
    NButton,
    NSpace,
    NCard,
    NModal,
    NSelect,
    NDatePicker,
    NColorPicker,
    Draggable
  },
  setup() {
    const { t } = useI18n()
    const route = useRoute()
    const newTaskTitle = ref<string>('')
    const newTaskTags = ref<string>('')
    const newTagColors = ref<string | null>(null)
    const newTaskPriority = ref<string | null>(null)

    const showEditModal = ref<boolean>(false)
    const editedTaskId = ref<number | null>(null)
    const editedTaskTitle = ref<string>('')
    const editedTaskProjectId = ref<number | null>(null)
    const editedTaskDeadlineTimestamp = ref<number | null | undefined>(null)
    const editedTaskTags = ref<string>('')
    const editedTagColors = ref<string | null>(null)
    const editedTaskPriority = ref<string | null>(null)

    const showDeleteModal = ref<boolean>(false)
    const taskToDelete = ref<number | null>(null)

    const searchQuery = ref<string>('')
    const statusFilter = ref<string | null>(null)
    const priorityFilter = ref<string | null>(null)
    const tagFilter = ref<string | null>(null)
    const sortOption = ref<string | null>(null)

    const notification = useNotification()

    const areDeadlineNotificationsEnabled = ref<boolean>(
      localStorage.getItem('deadlineNotificationsEnabled')
        ? JSON.parse(localStorage.getItem('deadlineNotificationsEnabled')!)
        : true
    )

    const priorityOptions = [
      { label: t('tasks.priorities.low'), value: 'low' },
      { label: t('tasks.priorities.medium'), value: 'medium' },
      { label: t('tasks.priorities.high'), value: 'high' }
    ]

    const statusFilterOptions = [
      { label: t('tasks.statuses.all'), value: 'all' },
      { label: t('tasks.statuses.completed'), value: 'completed' },
      { label: t('tasks.statuses.inProgress'), value: 'inProgress' }
    ]

    const priorityFilterOptions = [
      { label: t('tasks.filters.priority.all'), value: 'all' },
      { label: t('tasks.filters.priority.low'), value: 'low' },
      { label: t('tasks.filters.priority.medium'), value: 'medium' },
      { label: t('tasks.filters.priority.high'), value: 'high' }
    ]

    const tagFilterOptions = computed((): SelectOption[] => {
      const allTags = new Set<string>()
      tasks.value.forEach((task) => {
        if (task.tags) {
          task.tags.forEach((tag) => allTags.add(tag))
        }
      })
      return [
        { label: t('tasks.filters.tags.all'), value: 'all' },
        ...Array.from(allTags).map((tag) => ({ label: tag, value: tag })),
        { label: t('tasks.filters.tags.noTags'), value: 'no-tags' }
      ]
    })

    const sortOptions = [
      { label: t('tasks.sorting.createdDesc'), value: 'createdDesc' },
      { label: t('tasks.sorting.createdAsc'), value: 'createdAsc' },
      { label: t('tasks.sorting.deadlineAsc'), value: 'deadlineAsc' },
      { label: t('tasks.sorting.deadlineDesc'), value: 'deadlineDesc' },
      { label: t('tasks.sorting.priorityDesc'), value: 'priorityDesc' },
      { label: t('tasks.sorting.priorityAsc'), value: 'priorityAsc' },
      { label: t('tasks.sorting.titleAsc'), value: 'titleAsc' },
      { label: t('tasks.sorting.titleDesc'), value: 'titleDesc' }
    ]

    const projectId = computed((): number | undefined => {
      const id = route.query.projectId
      return id ? parseInt(id as string, 10) : undefined
    })

    const projectName = computed((): string => {
      const project = projects.value.find((p) => p.id === projectId.value)
      return project ? project.name : ''
    })

    const getProjectName = (projectId: number): string => {
      const project = projects.value.find((p) => p.id === projectId)
      return project ? project.name : 'Без проекта'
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

    const projectOptions = computed((): SelectOption[] => {
      const options: SelectOption[] = [{ label: 'Без проекта', value: undefined }]
      options.push(
        ...projects.value.map((project) => ({
          label: project.name,
          value: project.id
        }))
      )
      return options
    })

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

    const getLocalizedPriority = (priority: string | undefined): string => {
      if (!priority) return t('tasks.notSet')
      return t(`tasks.priorities.${priority}`)
    }

    const applyFilters = (): Task[] => {
      let filtered = tasks.value.filter((task) => !task.archived)

      if (projectId.value !== undefined) {
        filtered = filtered.filter((task) => task.projectId === projectId.value)
      }

      if (statusFilter.value) {
        if (statusFilter.value === 'completed') {
          filtered = filtered.filter((task) => task.completed)
        } else if (statusFilter.value === 'inProgress') {
          filtered = filtered.filter((task) => !task.completed)
        }
      }

      if (priorityFilter.value && priorityFilter.value !== 'all') {
        filtered = filtered.filter((task) => task.priority === priorityFilter.value)
      }

      if (tagFilter.value !== null) {
        if (tagFilter.value === 'no-tags') {
          filtered = filtered.filter((task) => !task.tags || task.tags.length === 0)
        } else if (tagFilter.value === 'all') {
          filtered = filtered.filter((task) => task.tags && task.tags.length > 0)
        } else {
          filtered = filtered.filter(
            (task) => task.tags && task.tags.includes(tagFilter.value as string)
          )
        }
      }

      if (searchQuery.value.trim()) {
        const query = searchQuery.value.toLowerCase().trim()
        filtered = filtered.filter((task) => task.title.toLowerCase().includes(query))
      }

      return filtered
    }

    const applySort = (tasksToSort: Task[]): Task[] => {
      if (!sortOption.value) return tasksToSort

      const priorityOrder: { [key: string]: number } = {
        low: 1,
        medium: 2,
        high: 3
      }

      switch (sortOption.value) {
        case 'createdDesc':
          return [...tasksToSort].sort(
            (a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0)
          )
        case 'createdAsc':
          return [...tasksToSort].sort(
            (a, b) => (a.createdAt?.getTime() || 0) - (b.createdAt?.getTime() || 0)
          )
        case 'deadlineAsc':
          return [...tasksToSort].sort((a, b) => {
            const aTime = a.deadline ? a.deadline.getTime() : Infinity
            const bTime = b.deadline ? b.deadline.getTime() : Infinity
            return aTime - bTime
          })
        case 'deadlineDesc':
          return [...tasksToSort].sort((a, b) => {
            const aTime = a.deadline ? a.deadline.getTime() : -Infinity
            const bTime = b.deadline ? b.deadline.getTime() : -Infinity
            return bTime - aTime
          })
        case 'priorityAsc':
          return [...tasksToSort].sort((a, b) => {
            const aPriority = a.priority ? priorityOrder[a.priority] : 0
            const bPriority = b.priority ? priorityOrder[b.priority] : 0
            return aPriority - bPriority
          })
        case 'priorityDesc':
          return [...tasksToSort].sort((a, b) => {
            const aPriority = a.priority ? priorityOrder[a.priority] : 0
            const bPriority = b.priority ? priorityOrder[b.priority] : 0
            return bPriority - aPriority
          })
        case 'titleAsc':
          return [...tasksToSort].sort((a, b) =>
            a.title.toLowerCase().localeCompare(b.title.toLowerCase())
          )
        case 'titleDesc':
          return [...tasksToSort].sort((a, b) =>
            b.title.toLowerCase().localeCompare(a.title.toLowerCase())
          )
        default:
          return tasksToSort
      }
    }

    const filteredTasksSorted = computed({
      get(): Task[] {
        const filtered = applyFilters()
        return applySort(filtered)
      },
      set(newTasks: Task[]): void {
        if (projectId.value === undefined) {
          const archivedTasks = tasks.value.filter((task) => task.archived)
          tasks.value = [...newTasks, ...archivedTasks]
        } else {
          const otherTasks = tasks.value.filter(
            (task) => task.projectId !== projectId.value || task.archived
          )
          tasks.value = [...otherTasks, ...newTasks]
        }
        saveTasksToLocalStorage()
      }
    })

    // Сохранение порядка задач после drag-and-drop
    const saveTaskOrder = (): void => {
      saveTasksToLocalStorage()
    }

    const syncTagColors = (): void => {
      const tags = newTaskTags.value
        .split(',')
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0)
      if (newTagColors.value && tasks.value.length > 0) {
        const lastTask = tasks.value[tasks.value.length - 1]
        const tagColors = tags.reduce(
          (acc, tag) => {
            acc[tag] = newTagColors.value || 'transparent'
            return acc
          },
          {} as { [key: string]: string }
        )
        lastTask.tagColors = { ...lastTask.tagColors, ...tagColors }
        saveTasksToLocalStorage()
      }
    }

    const syncEditedTagColors = (): void => {
      const tags = editedTaskTags.value
        .split(',')
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0)
      if (editedTaskId.value !== null) {
        const taskIndex = tasks.value.findIndex((t) => t.id === editedTaskId.value)
        if (taskIndex !== -1) {
          const currentTask = tasks.value[taskIndex]
          const tagColors = tags.reduce(
            (acc, tag) => {
              acc[tag] = editedTagColors.value || currentTask.tagColors[tag] || 'transparent'
              return acc
            },
            {} as { [key: string]: string }
          )
          currentTask.tagColors = { ...currentTask.tagColors, ...tagColors }
          saveTasksToLocalStorage()
        }
      }
    }

    const addTask = (): void => {
      if (newTaskTitle.value.trim() === '') {
        return
      }
      const tags = newTaskTags.value
        .split(',')
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0)
      const newTask: Task = {
        id: tasks.value.length + 1,
        title: newTaskTitle.value,
        completed: false,
        projectId: projectId.value,
        archived: false,
        tags: tags,
        tagColors: {},
        priority: newTaskPriority.value || undefined,
        createdAt: new Date()
      }
      tasks.value.push(newTask)
      newTaskTitle.value = ''
      newTaskTags.value = ''
      newTagColors.value = null
      newTaskPriority.value = null
      saveTasksToLocalStorage()
    }

    const toggleTaskStatus = (task: Task): void => {
      task.completed = !task.completed
      saveTasksToLocalStorage()
    }

    const archiveTask = (task: Task): void => {
      const taskIndex = tasks.value.findIndex((t) => t.id === task.id)
      if (taskIndex !== -1) {
        tasks.value[taskIndex] = { ...task, archived: true }
        saveTasksToLocalStorage()
        notification.success({
          title: t('notifications.success'),
          content: t('tasks.notifications.archived'),
          duration: 3000
        })
      }
    }

    const showEditDialog = (
      taskId: number,
      currentTitle: string,
      currentProjectId: number | undefined,
      currentDeadline: Date | undefined,
      currentTags: string[],
      currentTagColors: { [key: string]: string },
      currentPriority: string | undefined
    ): void => {
      editedTaskId.value = taskId
      editedTaskTitle.value = currentTitle
      editedTaskProjectId.value = currentProjectId || null
      editedTaskDeadlineTimestamp.value = currentDeadline ? currentDeadline.getTime() : null
      editedTaskTags.value = currentTags.join(', ')
      editedTagColors.value = currentTagColors[currentTags[0]] || null
      editedTaskPriority.value = currentPriority || null
      showEditModal.value = true
    }

    const handleEditTask = (): void => {
      if (editedTaskId.value !== null && editedTaskTitle.value.trim() !== '') {
        const taskIndex = tasks.value.findIndex((t) => t.id === editedTaskId.value)
        if (taskIndex !== -1) {
          const tags = editedTaskTags.value
            .split(',')
            .map((tag) => tag.trim())
            .filter((tag) => tag.length > 0)
          const updatedTasks = [...tasks.value]
          const currentTask = updatedTasks[taskIndex]
          const newTagColorsObj: { [key: string]: string } = {}
          tags.forEach((tag) => {
            newTagColorsObj[tag] =
              editedTagColors.value !== null ? editedTagColors.value : 'transparent'
          })
          updatedTasks[taskIndex] = {
            ...currentTask,
            title: editedTaskTitle.value,
            projectId: editedTaskProjectId.value === null ? undefined : editedTaskProjectId.value,
            deadline: editedTaskDeadlineTimestamp.value
              ? new Date(editedTaskDeadlineTimestamp.value)
              : undefined,
            tags: tags,
            tagColors: newTagColorsObj,
            priority: editedTaskPriority.value || undefined
          }
          tasks.value = updatedTasks
        }
        editedTaskId.value = null
        editedTaskTitle.value = ''
        editedTaskProjectId.value = null
        editedTaskDeadlineTimestamp.value = null
        editedTaskTags.value = ''
        editedTagColors.value = null
        editedTaskPriority.value = null
        showEditModal.value = false
        saveTasksToLocalStorage()
      }
    }

    const handleCancelEdit = (): void => {
      editedTaskId.value = null
      editedTaskTitle.value = ''
      editedTaskProjectId.value = null
      editedTaskDeadlineTimestamp.value = null
      editedTaskTags.value = ''
      editedTagColors.value = null
      editedTaskPriority.value = null
      showEditModal.value = false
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

    const notifiedTasks = ref<Set<number>>(new Set())

    const checkDeadlines = (): void => {
      if (!areDeadlineNotificationsEnabled.value) {
        return
      }
      tasks.value.forEach((task) => {
        if (task.deadline && !task.archived && !notifiedTasks.value.has(task.id)) {
          if (isDeadlineApproaching(task.deadline)) {
            notification.warning({
              title: t('notifications.warning'),
              content: t('tasks.notifications.deadlineApproaching', {
                title: task.title,
                deadline: formatDateTime(task.deadline)
              }),
              duration: 3000
            })
            notifiedTasks.value.add(task.id)
          } else if (isDeadlineOverdue(task.deadline)) {
            notification.error({
              title: t('notifications.error'),
              content: t('tasks.notifications.deadlineOverdue', {
                title: task.title,
                deadline: formatDateTime(task.deadline)
              }),
              duration: 3000
            })
            notifiedTasks.value.add(task.id)
          }
        }
      })
    }

    onMounted(() => {
      // Добавляем createdAt для всех задач, если его нет
      tasks.value = tasks.value.map((task) => ({
        ...task,
        createdAt: task.createdAt || new Date()
      }))
      saveTasksToLocalStorage()
      checkDeadlines()
    })

    watch(tasks, () => {
      checkDeadlines()
    })

    return {
      t,
      filteredTasksSorted,
      newTaskTitle,
      newTaskTags,
      newTagColors,
      newTaskPriority,
      addTask,
      syncTagColors,
      toggleTaskStatus,
      archiveTask,
      projectId,
      projectName,
      getProjectName,
      showEditDialog,
      handleEditTask,
      handleCancelEdit,
      showEditModal,
      editedTaskTitle,
      editedTaskProjectId,
      editedTaskDeadlineTimestamp,
      editedTaskTags,
      editedTagColors,
      editedTaskPriority,
      syncEditedTagColors,
      showDeleteModal,
      taskToDelete,
      showDeleteDialog,
      handleDeleteTask,
      handleCancelDelete,
      viewProjectTasks,
      projectOptions,
      priorityOptions,
      statusFilterOptions,
      priorityFilterOptions,
      tagFilterOptions,
      sortOptions,
      searchQuery,
      statusFilter,
      priorityFilter,
      tagFilter,
      sortOption,
      applyFilters,
      applySort,
      saveTaskOrder,
      getPriorityClass,
      isDarkTheme,
      formatDateTime,
      isDeadlineApproaching,
      isDeadlineOverdue,
      getLocalizedPriority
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
.priority-label,
.status-container,
.tags-container {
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
  cursor: pointer;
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

.priority-label.priority-low {
  color: #4caf50;
}

.priority-label.priority-medium {
  color: #ff9800;
}

.priority-label.priority-high {
  color: #f44336;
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

/* Стили для меток с цветами */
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

.priority-label .icon {
  color: inherit;
}

.status-container .icon {
  color: v-bind('isDarkTheme ? "#4caf50" : "#388e3c"');
}

.tags-container .icon {
  color: v-bind('isDarkTheme ? "#888888" : "#666666"');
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

/* Стили для панели фильтров, сортировки и поиска */
.filter-sort-search {
  margin: 20px 0;
  padding: 15px;
  background: v-bind('isDarkTheme ? "#2a2a2a" : "#f5f5f5"');
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.filter-sort-search .n-form-item {
  margin-right: 20px; /* Увеличенный отступ между элементами */
}

:deep(.filter-sort-search .n-form-item__label) {
  white-space: nowrap; /* Предотвращаем перенос текста в лейбле */
  margin-right: 10px;
}

:deep(.filter-sort-search .n-input),
:deep(.filter-sort-search .n-select) {
  width: 200px !important;
  min-width: 200px; /* Минимальная ширина для предотвращения сжатия */
}

:deep(.filter-sort-search .n-select .n-select-selection) {
  width: 100%;
}

:deep(.filter-sort-search .n-form-item .n-form-item-blank) {
  flex-grow: 1; /* Позволяем элементу растягиваться */
}
</style>
