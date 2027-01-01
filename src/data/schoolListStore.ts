import { useSyncExternalStore } from 'react'

/**
 * In-memory list per school (classes, teachers, students…), so every page sees the
 * same data. Each school starts with `sample` until changed; changes are lost on
 * reload. TODO: replace with API calls once there is a backend.
 */
export function createSchoolListStore<T extends { id: string }>(sample: T[]) {
  let state: Record<string, T[]> = {}
  const listeners = new Set<() => void>()
  const none: T[] = []

  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }
  const listOf = (schoolCode: string) => state[schoolCode] ?? sample

  /** Replace the school's list with `change(currentList)`. */
  const update = (schoolCode: string, change: (list: T[]) => T[]) => {
    state = { ...state, [schoolCode]: change(listOf(schoolCode)) }
    listeners.forEach((listener) => listener())
  }

  return {
    /** The school's list; empty while the school is unknown. */
    useList: (schoolCode: string | undefined) =>
      useSyncExternalStore(subscribe, () => (schoolCode ? listOf(schoolCode) : none)),
    /** The school's current list, outside React. */
    list: listOf,
    update,
    add: (schoolCode: string, items: T[]) => update(schoolCode, (list) => [...list, ...items]),
    /** Replace items that share an id with one in `items`, and add the rest. */
    upsert: (schoolCode: string, items: T[]) =>
      update(schoolCode, (list) => {
        const byId = new Map(items.map((item) => [item.id, item]))
        const kept = list.map((item) => byId.get(item.id) ?? item)
        return [...kept, ...items.filter((item) => !list.some((x) => x.id === item.id))]
      }),
    remove: (schoolCode: string, id: string) => update(schoolCode, (list) => list.filter((item) => item.id !== id)),
  }
}
