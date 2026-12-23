import { useSyncExternalStore } from 'react'

// The signed-in super admin. In-memory, so edits are lost on reload.
// TODO: load from and save to the backend once there is one.

export type Profile = { name: string; email: string; role: string }

let state: Profile = { name: 'Admin User', email: 'admin@admin.com', role: 'Super Admin' }
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useProfile() {
  return useSyncExternalStore(subscribe, () => state)
}

export function saveProfile(changes: Pick<Profile, 'name' | 'email'>) {
  state = { ...state, ...changes }
  listeners.forEach((l) => l())
}
