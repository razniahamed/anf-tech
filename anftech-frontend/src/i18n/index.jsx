/* eslint-disable react-refresh/only-export-components */
/**
 * Centralised translations for the public website.
 *
 *   const { t, lang, setLang } = useI18n()
 *   t('nav.home')                         → "Home" / "முகப்பு" / "මුල් පිටුව"
 *   t('product.by', { author })           → "{author}" placeholders are filled in
 *   t('common.items', { count })          → uses "items_one" when count === 1 and that key exists
 *   tx(settings['business.tagline'], 'footer.tagline')
 *                                         → text an admin typed in Settings (stored in one language) is shown
 *                                           in English mode; Tamil/Sinhala use the built-in translation
 *
 * All text lives in ./translations/<code>.js (one file per language, same key tree).
 * A key missing in Tamil/Sinhala falls back to English, so a new string never shows up blank.
 * To add a language: add a dictionary file and an entry to LANGUAGES.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { storage } from '../utils'
import en from './translations/en'
import ta from './translations/ta'
import si from './translations/si'

// display order of the language options (Tamil · English · Sinhala); English stays the default
export const LANGUAGES = [
  { code: 'ta', short: 'TA', nativeName: 'தமிழ்', englishName: 'Tamil' },
  { code: 'en', short: 'EN', nativeName: 'English', englishName: 'English' },
  { code: 'si', short: 'SI', nativeName: 'සිංහල', englishName: 'Sinhala' },
]
const DICTIONARIES = { en, ta, si }
export const DEFAULT_LANGUAGE = 'en'
const STORAGE_KEY = 'anf.lang'

const isSupported = (code) => Object.hasOwn(DICTIONARIES, code)
const lookup = (dict, key) => key.split('.').reduce((node, part) => (node == null ? undefined : node[part]), dict)

function translate(lang, key, vars) {
  const dicts = [DICTIONARIES[lang], DICTIONARIES[DEFAULT_LANGUAGE]]
  let value
  for (const dict of dicts) {
    if (vars && vars.count === 1) value = lookup(dict, `${key}_one`)
    if (typeof value !== 'string') value = lookup(dict, key)
    if (typeof value === 'string') break
  }
  if (typeof value !== 'string') {
    if (import.meta.env.DEV) console.warn(`[i18n] missing key "${key}"`)
    return key
  }
  return vars ? value.replace(/\{(\w+)\}/g, (m, name) => (vars[name] ?? m)) : value
}

const makeApi = (lang) => {
  const t = (key, vars) => translate(lang, key, vars)
  const tx = (adminValue, key, vars) => (lang === DEFAULT_LANGUAGE && adminValue ? adminValue : t(key, vars))
  return { lang, t, tx }
}

const I18nCtx = createContext(null)

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    const saved = storage.get(STORAGE_KEY)
    return isSupported(saved) ? saved : DEFAULT_LANGUAGE
  })

  const setLang = useCallback((code) => {
    if (!isSupported(code)) return
    setLangState(code)
    storage.set(STORAGE_KEY, code)
  }, [])

  // <html lang> drives screen readers, hyphenation and the Tamil/Sinhala line-height rules in index.css
  useEffect(() => { document.documentElement.lang = lang }, [lang])

  // keep other open tabs in step
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return
      try { const v = JSON.parse(e.newValue); if (isSupported(v)) setLangState(v) } catch { /* ignore */ }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const value = useMemo(() => ({ ...makeApi(lang), setLang, languages: LANGUAGES }), [lang, setLang])
  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>
}

/**
 * Pins a subtree to one language without changing the visitor's saved choice.
 * Used for the admin panel, which is English-only.
 */
export function ForceLanguage({ lang = DEFAULT_LANGUAGE, children }) {
  const parent = useContext(I18nCtx)
  const value = useMemo(() => ({ ...parent, ...makeApi(lang) }), [parent, lang])
  const parentLang = parent?.lang
  useEffect(() => {
    document.documentElement.lang = lang
    return () => { if (parentLang) document.documentElement.lang = parentLang }
  }, [lang, parentLang])
  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>
}

export function useI18n() {
  const ctx = useContext(I18nCtx)
  if (!ctx) throw new Error('useI18n must be used inside <LanguageProvider>')
  return ctx
}
