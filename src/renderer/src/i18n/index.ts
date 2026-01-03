import { createI18n } from 'vue-i18n'
import en from '../locales/en.json'
import ru from '../locales/ru.json'

export enum Locale {
  EN = 'en',
  RU = 'ru'
}

export const i18n = createI18n({
  legacy: false,
  locale: localStorage.getItem('language') || Locale.RU,
  fallbackLocale: Locale.EN,
  messages: {
    en,
    ru
  },
  runtimeOnly: false,
  useScope: 'global',
  allowComposition: true,
  warnHtmlMessage: false,
  escapeParameter: true
})

export const setLocale = (locale: Locale): void => {
  i18n.global.locale.value = locale
  localStorage.setItem('language', locale)
}
