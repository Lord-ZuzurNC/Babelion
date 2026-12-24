import { type Entry, validRoom } from './places.ts'

type Page = 'recent' | 'stars'
type Edit = (entries: Entry[]) => Entry[]

const database = new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open('babelion-navigation', 1)
  request.onupgradeneeded = () => request.result.createObjectStore('lists')
  request.onblocked = request.onerror = () => reject()
  request.onsuccess = () => {
    const db = request.result
    db.onversionchange = () => db.close()
    resolve(db)
  }
}).catch(() => null)

const memory: Record<Page, Entry[]> = { recent: [], stars: [] }
const temporary = { recent: false, stars: false }

// Read and edit under one IndexedDB transaction so two tabs cannot lose each other's changes.
export async function page(key: Page, edit?: Edit) {
  const db = await database
  if (db && !temporary[key]) {
    try {
      memory[key] = await new Promise<Entry[]>((resolve, reject) => {
        const tx = db.transaction('lists', edit ? 'readwrite' : 'readonly')
        const store = tx.objectStore('lists')
        const request = store.get(key)
        let entries: Entry[]
        request.onsuccess = () => {
          const saved = request.result ?? []
          entries = Array.isArray(saved) ? saved.filter(item =>
            validRoom(item?.address) && typeof item.name === 'string') : []
          // A list that does not read back whole is never written over: its readable part serves this session only.
          if (!Array.isArray(saved) || entries.length !== saved.length) {
            if (!temporary[key]) memory[key] = entries
            return tx.abort()
          }
          if (edit) {
            if (!temporary[key]) memory[key] = entries
            entries = edit(entries)
            store.put(entries, key)
          }
        }
        tx.oncomplete = () => resolve(entries)
        tx.onabort = () => reject()
      })
    } catch {
      temporary[key] = true
    }
  } else temporary[key] = true
  if (temporary[key] && edit) memory[key] = edit(memory[key])
  return { entries: memory[key], temporary: temporary[key] }
}

// An import replaces both lists in one transaction, or changes nothing and rejects.
export async function replace(lists: Record<Page, Entry[]>) {
  const db = await database
  if (!db) throw Error('Storage unavailable')
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction('lists', 'readwrite')
    for (const key of ['recent', 'stars'] as const) tx.objectStore('lists').put(lists[key], key)
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error ?? Error('Storage unavailable'))
  })
  Object.assign(memory, lists)
  temporary.recent = temporary.stars = false
}
