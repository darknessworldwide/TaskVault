import { ref } from 'vue'
import { type Task } from '../store/tasks'
import { type Project } from '../store/projects'

export { type Task, type Project }

export const tasks = ref<Task[]>([])
export const projects = ref<Project[]>([])

// Временный интерфейс для данных из localStorage
interface RawTask {
  id: number
  title: string
  completed: boolean
  projectId?: number
  deadline?: string
  archived: boolean
  tags?: string[]
  tagColors?: { [key: string]: string }
  priority?: string
  createdAt?: string
}

export const saveTasksToLocalStorage = (): void => {
  localStorage.setItem(
    'tasks',
    JSON.stringify(tasks.value, (key, value) => {
      if (key === 'deadline' || key === 'createdAt') {
        return value instanceof Date ? value.toISOString() : value
      }
      return value
    })
  )
}

export const loadTasksFromLocalStorage = (): Task[] => {
  const savedTasks = localStorage.getItem('tasks')
  if (!savedTasks) {
    return []
  }

  try {
    const parsedTasks = JSON.parse(savedTasks) as RawTask[]
    return parsedTasks.map((task: RawTask) => ({
      ...task,
      deadline: task.deadline ? new Date(task.deadline) : undefined,
      createdAt: task.createdAt ? new Date(task.createdAt) : new Date(),
      archived: task.archived ?? false,
      tags: task.tags || [],
      tagColors: task.tagColors || {}
    }))
  } catch (error) {
    console.error('Ошибка при загрузке задач из localStorage:', error)
    return []
  }
}

export const saveProjectsToLocalStorage = (): void => {
  localStorage.setItem('projects', JSON.stringify(projects.value))
}

export const loadProjectsFromLocalStorage = (): Project[] => {
  const savedProjects = localStorage.getItem('projects')
  if (!savedProjects) {
    return []
  }

  try {
    return JSON.parse(savedProjects) as Project[]
  } catch (error) {
    console.error('Ошибка при загрузке проектов из localStorage:', error)
    return []
  }
}

tasks.value = loadTasksFromLocalStorage()
projects.value = loadProjectsFromLocalStorage()
