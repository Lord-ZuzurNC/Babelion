import en from './locales/en.json' with { type: 'json' }
import fr from './locales/fr.json' with { type: 'json' }
import de from './locales/de.json' with { type: 'json' }
import es from './locales/es.json' with { type: 'json' }
import it from './locales/it.json' with { type: 'json' }
import pt from './locales/pt.json' with { type: 'json' }

export const catalogs = { en, fr, de, es, it, pt }
export type Language = keyof typeof catalogs
export const names = { en: 'English', fr: 'Français', de: 'Deutsch', es: 'Español', it: 'Italiano', pt: 'Português' }
export let language: Language = 'en'
const listeners: (() => void)[] = []

export function onLanguage(refresh: () => void) {
  listeners.push(refresh)
}

export function setLanguage(next: Language) {
  language = next
  for (const refresh of listeners) refresh()
}

export function t(key: string, values?: Record<string, string | number | bigint>) {
  const text = catalogs[language][key as keyof typeof en]
  return values ? text.replace(/\{(\w+)\}/g, (_, name) => String(values[name])) : text
}
