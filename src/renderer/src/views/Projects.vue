<template>
  <div class="page-content">
    <n-h1>{{ t('projects.title') }}</n-h1>

    <n-form @submit.prevent="addProject">
      <n-form-item :label="t('projects.newProject')">
        <n-input v-model:value="newProjectName" :placeholder="t('projects.projectName')" />
      </n-form-item>
      <n-button strong secondary type="primary" @click="addProject">{{
        t('projects.addProject')
      }}</n-button>
    </n-form>

    <div class="project-list">
      <draggable
        v-model="projectsSorted"
        item-key="id"
        :animation="200"
        tag="div"
        class="draggable-container"
      >
        <template #item="{ element: project }">
          <n-card :title="project.name">
            <n-space>
              <n-button @click="viewProjectTasks(project.id)">{{
                t('projects.viewTasks')
              }}</n-button>
              <n-button
                strong
                secondary
                type="info"
                @click="showEditDialog(project.id, project.name)"
                >{{ t('projects.edit') }}</n-button
              >
              <n-button strong secondary type="error" @click="showDeleteDialog(project.id)">{{
                t('projects.delete')
              }}</n-button>
            </n-space>
          </n-card>
        </template>
      </draggable>
      <n-h2 v-if="!projectsSorted.length">{{ t('projects.noProjects') }}</n-h2>
    </div>

    <n-modal
      v-model:show="showEditModal"
      preset="dialog"
      :title="t('projects.editModal.title')"
      :positive-text="t('projects.editModal.save')"
      :negative-text="t('projects.editModal.cancel')"
      :on-positive-click="handleEditProject"
      :on-negative-click="handleCancelEdit"
      :positive-button-props="{ type: 'primary' }"
      :negative-button-props="{ type: 'default' }"
      :mask-closable="true"
    >
      <n-form>
        <n-form-item :label="t('projects.projectName')">
          <n-input v-model:value="editedProjectName" :placeholder="t('projects.projectName')" />
        </n-form-item>
      </n-form>
    </n-modal>

    <n-modal
      v-model:show="showDeleteModal"
      preset="dialog"
      :title="t('projects.deleteModal.title')"
      :content="t('projects.deleteModal.content')"
      :positive-text="t('projects.deleteModal.confirm')"
      :negative-text="t('projects.deleteModal.cancel')"
      :on-positive-click="handleDeleteProject"
      :on-negative-click="handleCancelDelete"
      :positive-button-props="{ type: 'error' }"
      :negative-button-props="{ type: 'default' }"
      :mask-closable="true"
    />
  </div>
</template>

<script lang="ts">
import { defineComponent, ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { NH1, NH2, NForm, NFormItem, NInput, NButton, NSpace, NCard, NModal } from 'naive-ui'
import { projects, type Project, saveProjectsToLocalStorage } from '../utils/storage'
import { tasks, saveTasksToLocalStorage } from '../utils/storage'
import { isDarkTheme } from '../store/theme'
import Draggable from 'vuedraggable'

export default defineComponent({
  name: 'Projects',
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
    Draggable
  },
  setup() {
    const { t } = useI18n()
    const router = useRouter()
    const newProjectName = ref<string>('')

    const showEditModal = ref<boolean>(false)
    const editedProjectId = ref<number | null>(null)
    const editedProjectName = ref<string>('')

    const showDeleteModal = ref<boolean>(false)
    const projectToDelete = ref<number | null>(null)

    const projectsSorted = computed({
      get() {
        return projects.value
      },
      set(newProjects: Project[]) {
        projects.value = [...newProjects]
        saveProjectsToLocalStorage()
      }
    })

    const addProject = (): void => {
      if (newProjectName.value.trim() === '') {
        return
      }
      projects.value.push({
        id: projects.value.length + 1,
        name: newProjectName.value
      })
      newProjectName.value = ''
      saveProjectsToLocalStorage()
    }

    const showEditDialog = (projectId: number, currentName: string): void => {
      editedProjectId.value = projectId
      editedProjectName.value = currentName
      showEditModal.value = true
    }

    const handleEditProject = (): void => {
      if (editedProjectId.value !== null && editedProjectName.value.trim() !== '') {
        const project = projects.value.find((p) => p.id === editedProjectId.value)
        if (project) {
          project.name = editedProjectName.value
        }
        editedProjectId.value = null
        editedProjectName.value = ''
        showEditModal.value = false
        saveProjectsToLocalStorage()
      }
    }

    const handleCancelEdit = (): void => {
      editedProjectId.value = null
      editedProjectName.value = ''
      showEditModal.value = false
    }

    const showDeleteDialog = (projectId: number): void => {
      projectToDelete.value = projectId
      showDeleteModal.value = true
    }

    const handleDeleteProject = (): void => {
      if (projectToDelete.value !== null) {
        projects.value = projects.value.filter((project) => project.id !== projectToDelete.value)
        tasks.value = tasks.value.filter((task) => task.projectId !== projectToDelete.value)
        projectToDelete.value = null
        saveProjectsToLocalStorage()
        saveTasksToLocalStorage()
      }
      showDeleteModal.value = false
    }

    const handleCancelDelete = (): void => {
      projectToDelete.value = null
      showDeleteModal.value = false
    }

    const viewProjectTasks = (projectId: number): void => {
      router.push({ path: '/tasks', query: { projectId: projectId.toString() } })
    }

    return {
      t,
      projectsSorted,
      newProjectName,
      addProject,
      showEditDialog,
      handleEditProject,
      handleCancelEdit,
      showEditModal,
      editedProjectName,
      showDeleteModal,
      projectToDelete,
      showDeleteDialog,
      handleDeleteProject,
      handleCancelDelete,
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

.project-list {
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
  gap: 10px;
}

/* Эффекты при перетаскивании */
:deep(.sortable-ghost) {
  opacity: 0.5;
  background: v-bind('isDarkTheme ? "#333333" : "#f0f0f0"');
}

:deep(.sortable-chosen) {
  border: 2px solid #409eff;
}
</style>
