export interface Task {
  id: number
  title: string
  completed: boolean
  projectId?: number
  deadline?: Date
  archived: boolean
  tags: string[]
  tagColors: { [key: string]: string }
  priority?: string
  createdAt?: Date
}
