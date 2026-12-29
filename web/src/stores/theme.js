import { defineStore } from 'pinia'

export const useThemeStore = defineStore('theme', {
  state: () => ({ theme: document.documentElement.dataset.theme === 'light' ? 'light' : 'dark' }),
  actions: {
    toggleTheme() {
      this.theme = this.theme === 'light' ? 'dark' : 'light'
      const root = document.documentElement
      root.dataset.theme = this.theme
      root.style.colorScheme = this.theme
      try {
        localStorage.setItem('gigtrack-theme', this.theme)
      } catch {
        // The current page still uses the selected theme.
      }
    },
  },
})
