import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import { detectLanguage, type Language } from '@/i18n/languages'

export type Theme = 'light' | 'dark' | 'system'

interface UiState {
  theme: Theme
  language: Language
  /** Desktop sidebar: expanded (true) or collapsed to icons (false). */
  sidebarOpen: boolean
  setTheme: (theme: Theme) => void
  setLanguage: (language: Language) => void
  setSidebarOpen: (open: boolean) => void
}

/**
 * UI preferences only. Server data lives in TanStack Query, never here.
 * Persisted to localStorage under `storely-ui`; index.html reads the same key
 * before React loads to avoid a flash of the wrong theme or direction.
 */
export const UI_STORE_KEY = 'storely-ui'

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      theme: 'system',
      language: detectLanguage(),
      sidebarOpen: true,
      setTheme: (theme) => set({ theme }),
      setLanguage: (language) => set({ language }),
      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
    }),
    {
      name: UI_STORE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ theme, language, sidebarOpen }) => ({ theme, language, sidebarOpen }),
    },
  ),
)
