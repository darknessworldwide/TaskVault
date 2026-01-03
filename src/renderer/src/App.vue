<template>
  <n-config-provider :theme="currentTheme">
    <notification-wrapper>
      <div class="app-container">
        <side-menu :current-theme="currentTheme" />
        <div class="content">
          <router-view />
        </div>
      </div>
    </notification-wrapper>
  </n-config-provider>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { NConfigProvider } from 'naive-ui'
import { currentTheme, isDarkTheme } from './store/theme'
import NotificationWrapper from './components/NotificationWrapper.vue'
import SideMenu from './components/SideMenu.vue'

export default defineComponent({
  name: 'App',
  components: {
    NConfigProvider,
    NotificationWrapper,
    SideMenu
  },
  setup() {
    return {
      currentTheme,
      isDarkTheme
    }
  }
})
</script>

<style scoped>
.app-container {
  display: flex;
  min-height: 100vh;
  background-color: v-bind('isDarkTheme ? "#1a1a1a" : "#f0f2f5"');
}

.content {
  flex: 1;
  margin-left: 250px;
  min-height: 100vh;
  width: calc(100% - 250px);
  box-sizing: border-box;
}
</style>
