<template>
  <div class="page-content">
    <div class="header-section">
      <n-card class="welcome-card">
        <div class="welcome-content">
          <i class="fas fa-bell custom-icon"></i>
          <div>
            <h1 class="welcome-title">{{ t('home.title') }}</h1>
            <p class="welcome-text">
              {{ t('home.tasksSummary', { overdue: overdueTasks, inProgress: tasksInProgress }) }}
            </p>
            <n-button strong secondary type="primary" class="action-button" @click="goToTasks">
              {{ t('home.viewTasks') }}
            </n-button>
          </div>
        </div>
      </n-card>
    </div>

    <!-- Метрики -->
    <n-h2>{{ t('home.overview') }}</n-h2>
    <n-space class="metrics-grid">
      <n-card class="metric-card">
        <template #header>
          <div class="metric-header">
            <i class="fas fa-tasks icon"></i>
            <span class="metric-title">{{ t('home.metrics.totalTasks') }}</span>
          </div>
        </template>
        <n-h2>{{ totalTasks }}</n-h2>
        <p class="metric-subtext">{{ t('home.metrics.inProgress', { count: tasksInProgress }) }}</p>
      </n-card>
      <n-card class="metric-card">
        <template #header>
          <div class="metric-header">
            <i class="fas fa-check-circle icon"></i>
            <span class="metric-title">{{ t('home.metrics.completed') }}</span>
          </div>
        </template>
        <n-h2>{{ tasksCompleted }}</n-h2>
        <p class="metric-subtext">
          {{ t('home.metrics.progress', { percentage: completionPercentage }) }}
        </p>
        <n-progress
          type="line"
          status="success"
          :percentage="completionPercentage"
          :show-indicator="false"
          :height="10"
          :border-radius="5"
          :processing="true"
        />
      </n-card>
      <n-card class="metric-card">
        <template #header>
          <div class="metric-header">
            <i class="fas fa-exclamation-triangle icon"></i>
            <span class="metric-title">{{ t('home.metrics.overdue') }}</span>
          </div>
        </template>
        <n-h2>{{ overdueTasks }}</n-h2>
        <p class="metric-subtext">{{ t('home.metrics.needsAttention') }}</p>
      </n-card>
      <n-card class="metric-card">
        <template #header>
          <div class="metric-header">
            <i class="fas fa-folder-open icon"></i>
            <span class="metric-title">{{ t('home.metrics.activeProjects') }}</span>
          </div>
        </template>
        <n-h2>{{ activeProjects }}</n-h2>
        <p class="metric-subtext">{{ t('home.metrics.withActiveTasks') }}</p>
      </n-card>
    </n-space>

    <n-space :size="20" />

    <!-- Список ближайших задач -->
    <n-h2>{{ t('home.upcomingTasks') }}</n-h2>
    <n-space vertical>
      <n-card
        v-for="task in tasksInProgressList"
        :key="task.id"
        :title="task.title"
        class="task-card"
      >
        <div class="task-content">
          <p>
            {{ t('home.status') }}:
            <span class="status-in-progress">{{ t('home.statusInProgress') }}</span>
          </p>
          <p v-if="task.deadline" :class="getDeadlineClass(task.deadline)">
            {{ t('home.deadline') }}: {{ formatDateTime(task.deadline) }}
            <span v-if="isDeadlineOverdue(task.deadline)" class="overdue-label">
              {{ t('home.deadlineOverdue') }}
            </span>
            <span v-else-if="isDeadlineApproaching(task.deadline)" class="approaching-label">
              {{ t('home.deadlineApproaching') }}
            </span>
          </p>
          <p v-else>{{ t('home.noDeadline') }}</p>
          <p v-if="task.priority" :class="getPriorityClass(task.priority)">
            {{ t('home.priority') }}: {{ task.priority }}
          </p>
        </div>
      </n-card>
      <n-button strong secondary type="primary" class="action-button" @click="goToTasks">
        {{ t('home.addNewTask') }}
      </n-button>
    </n-space>

    <!-- Последние завершённые задачи -->
    <n-h2>{{ t('home.recentlyCompleted') }}</n-h2>
    <n-space vertical>
      <n-card
        v-for="task in recentlyCompletedList"
        :key="task.id"
        :title="task.title"
        class="task-card completed-card"
      >
        <div class="task-content">
          <p>
            {{ t('home.status') }}:
            <span class="status-completed">{{ t('home.statusCompleted') }}</span>
          </p>
          <p v-if="task.deadline">{{ t('home.deadline') }}: {{ formatDateTime(task.deadline) }}</p>
          <p v-else>{{ t('home.noDeadline') }}</p>
        </div>
      </n-card>
      <p v-if="!recentlyCompletedList.length" class="no-tasks">{{ t('home.noCompletedTasks') }}</p>
    </n-space>
  </div>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue'
import { useRouter } from 'vue-router'
import { NH2, NCard, NSpace, NButton, NProgress } from 'naive-ui'
import { tasks } from '../utils/storage'
import { isDarkTheme } from '../store/theme'
import { useI18n } from 'vue-i18n'

export default defineComponent({
  name: 'Home',
  components: {
    NH2,
    NCard,
    NSpace,
    NButton,
    NProgress
  },
  setup() {
    const router = useRouter()
    const { t } = useI18n()

    const currentDate = computed(() => {
      return new Date().toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      })
    })

    const totalTasks = computed(() => tasks.value.length)

    const tasksInProgress = computed(
      () => tasks.value.filter((task) => !task.completed && !task.archived).length
    )

    const tasksCompleted = computed(
      () => tasks.value.filter((task) => task.completed && !task.archived).length
    )

    const completionPercentage = computed(() => {
      if (totalTasks.value === 0) return 0
      return Math.round((tasksCompleted.value / totalTasks.value) * 100)
    })

    const overdueTasks = computed(() => {
      const now = new Date()
      return tasks.value.filter(
        (task) => !task.completed && !task.archived && task.deadline && task.deadline < now
      ).length
    })

    const activeProjects = computed(() => {
      const projectsWithTasks = new Set(
        tasks.value
          .filter((task) => !task.completed && !task.archived && task.projectId)
          .map((task) => task.projectId)
      )
      return projectsWithTasks.size
    })

    const tasksInProgressList = computed(() =>
      tasks.value
        .filter((task) => !task.completed && !task.archived)
        .sort((a, b) => {
          const aTime = a.deadline ? a.deadline.getTime() : Infinity
          const bTime = b.deadline ? b.deadline.getTime() : Infinity
          return aTime - bTime
        })
        .slice(0, 3)
    )

    const recentlyCompletedList = computed(() =>
      tasks.value
        .filter((task) => task.completed && !task.archived)
        .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0))
        .slice(0, 3)
    )

    const formatDateTime = (date: Date): string => {
      return date.toLocaleString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    }

    const isDeadlineOverdue = (deadline: Date): boolean => {
      const now = new Date()
      return deadline < now
    }

    const isDeadlineApproaching = (deadline: Date): boolean => {
      const now = new Date()
      const diffMs = deadline.getTime() - now.getTime()
      const diffHours = diffMs / (1000 * 60 * 60)
      return diffHours <= 24 && diffHours > 0 && !isDeadlineOverdue(deadline)
    }

    const getDeadlineClass = (deadline: Date): string => {
      if (isDeadlineOverdue(deadline)) return 'deadline-overdue'
      if (isDeadlineApproaching(deadline)) return 'deadline-approaching'
      return ''
    }

    const getPriorityClass = (priority: string | undefined): string => {
      switch (priority) {
        case 'Низкий':
          return 'priority-low'
        case 'Средний':
          return 'priority-medium'
        case 'Высокий':
          return 'priority-high'
        default:
          return ''
      }
    }

    const goToTasks = (): void => {
      router.push('/tasks')
    }

    return {
      currentDate,
      totalTasks,
      tasksInProgress,
      tasksCompleted,
      completionPercentage,
      overdueTasks,
      activeProjects,
      tasksInProgressList,
      recentlyCompletedList,
      formatDateTime,
      isDeadlineOverdue,
      isDeadlineApproaching,
      getDeadlineClass,
      getPriorityClass,
      goToTasks,
      isDarkTheme,
      t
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

/* Стили для приветственного блока */
.header-section {
  margin-bottom: 30px;
  text-align: center;
}

.welcome-card {
  background: linear-gradient(135deg, #c8e6c9, #81c784);
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.welcome-content {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 15px;
}

.custom-icon {
  font-size: 40px;
  color: #ffffff;
  animation: fadeIn 1s ease-in;
}

.welcome-title {
  font-size: 24px;
  font-weight: bold;
  color: #ffffff;
  margin: 0;
}

.welcome-text {
  font-size: 16px;
  color: #ffffff;
  margin: 10px 0 15px 0;
}

/* Стили только для кнопки "Посмотреть задачи" в приветственном блоке */
.welcome-card .action-button {
  background: #ffffff;
  color: #2e7d32;
  border: none;
  transition:
    background 0.3s ease,
    color 0.3s ease;
}

.welcome-card .action-button:hover {
  background: #e0e0e0;
  color: #1b5e20;
}

/* Сетка для метрик */
.metrics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

/* Стили для карточек метрик */
.metric-card {
  background: v-bind(
    'isDarkTheme ? "linear-gradient(135deg, #2a2a2a, #1a1a1a)" : "linear-gradient(135deg, #f5f5f5, #e0e0e0)"'
  );
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease;
  text-align: center;
  min-width: 250px;
  max-width: 250px;
  min-height: 250px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 15px;
}

.metric-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
}

.metric-header {
  display: flex;
  align-items: center;
  justify-content: center;
  color: v-bind('isDarkTheme ? "#ffffff" : "#333333"');
}

.metric-header .icon {
  margin-right: 8px;
  font-size: 20px;
  color: v-bind('isDarkTheme ? "#888888" : "#666666"');
  flex-shrink: 0;
}

.metric-title {
  font-size: 18px;
  font-weight: bold;
  white-space: normal;
  overflow-wrap: break-word;
  line-height: 1.2;
  text-align: left;
}

.metric-subtext {
  font-size: 14px;
  color: v-bind('isDarkTheme ? "#cccccc" : "#666666"');
  margin-top: 5px;
  flex-grow: 1;
  display: flex;
  align-items: center;
  justify-content: center;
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

.task-content p {
  margin: 5px 0;
  font-size: 14px;
  color: v-bind('isDarkTheme ? "#cccccc" : "#666666"');
}

.status-in-progress {
  color: #ff9800;
  font-weight: bold;
}

.status-completed {
  color: #81c784;
  font-weight: bold;
}

.deadline-overdue {
  color: #f44336;
  font-weight: bold;
}

.deadline-approaching {
  color: #ff9800;
  font-weight: bold;
}

.overdue-label {
  color: #f44336;
  font-weight: bold;
  margin-left: 5px;
}

.approaching-label {
  color: #ff9800;
  font-weight: bold;
  margin-left: 5px;
}

.priority-low {
  color: #4caf50;
}

.priority-medium {
  color: #ff9800;
}

.priority-high {
  color: #f44336;
}

.completed-card {
  border-left: 4px solid #81c784;
}

/* Стили для текста "Нет задач" */
.no-tasks {
  font-size: 16px;
  color: v-bind('isDarkTheme ? "#888888" : "#666666"');
  text-align: center;
  margin-top: 20px;
}

/* Анимация появления */
@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
</style>
