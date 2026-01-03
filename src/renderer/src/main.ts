import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import NaiveUI from 'naive-ui'
import '@fortawesome/fontawesome-free/css/all.css'
import { i18n } from './i18n'

const app = createApp(App)

app.use(NaiveUI)
app.use(router)
app.use(i18n)
app.mount('#app')
