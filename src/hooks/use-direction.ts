import { getDirection, type Direction, type Language } from '@/i18n/languages'
import { useUiStore } from '@/stores/ui-store'

/** Current language and text direction from the UI store. */
export function useDirection(): { language: Language; dir: Direction; isRtl: boolean } {
  const language = useUiStore((state) => state.language)
  const dir = getDirection(language)
  return { language, dir, isRtl: dir === 'rtl' }
}
