import { useSyncExternalStore } from 'react'
import { schools as initialSchools, type PrincipalAccount, type School, type SchoolStatus } from './schools'

// In-memory store so every page sees the same school list. Changes are lost on
// reload. TODO: replace with API calls once there is a backend.

let state: School[] = initialSchools
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useSchools() {
  return useSyncExternalStore(subscribe, () => state)
}

export function useSchool(code: string | undefined) {
  const all = useSchools()
  return all.find((s) => s.code.toLowerCase() === code?.toLowerCase())
}

function update(next: School[]) {
  state = next
  listeners.forEach((listener) => listener())
}

export function setSchoolStatus(code: string, status: SchoolStatus) {
  update(state.map((s) => (s.code === code ? { ...s, status } : s)))
}

export function addSchool(school: School) {
  update([...state, school])
}

/** Removes the school and, with it, its principal accounts. */
export function deleteSchool(code: string) {
  update(state.filter((s) => s.code !== code))
}

/** Applies `changes` to the school currently saved under `code` (the code itself may change). */
export function updateSchool(code: string, changes: Partial<School>) {
  update(state.map((s) => (s.code === code ? { ...s, ...changes } : s)))
}

export function addPrincipal(schoolCode: string, principal: PrincipalAccount) {
  update(state.map((s) => (s.code === schoolCode ? { ...s, principals: [...s.principals, principal] } : s)))
}

/** Updates the principal saved under `email`, moving them to `schoolCode` if it changed. */
export function updatePrincipal(email: string, schoolCode: string, changes: Pick<PrincipalAccount, 'name' | 'email'>) {
  const existing = state.flatMap((s) => s.principals).find((p) => p.email === email)
  if (!existing) return
  const updated = { ...existing, ...changes }
  update(
    state.map((s) => {
      const others = s.principals.filter((p) => p.email !== email)
      return s.code === schoolCode ? { ...s, principals: [...others, updated] } : { ...s, principals: others }
    }),
  )
}

/** Make this principal the school's main principal, moving them from any other school. */
export function linkPrincipal(email: string, schoolCode: string) {
  const existing = state.flatMap((s) => s.principals).find((p) => p.email === email)
  if (!existing) return
  update(
    state.map((s) => {
      const others = s.principals.filter((p) => p.email !== email)
      return s.code === schoolCode ? { ...s, principals: [existing, ...others] } : { ...s, principals: others }
    }),
  )
}

export function setPrincipalStatus(email: string, status: SchoolStatus) {
  update(
    state.map((s) =>
      s.principals.some((p) => p.email === email)
        ? { ...s, principals: s.principals.map((p) => (p.email === email ? { ...p, status } : p)) }
        : s,
    ),
  )
}

/** The principal with this login email, plus the school they are mapped to. */
export function usePrincipal(email: string | undefined) {
  const all = useSchools()
  for (const school of all) {
    const principal = school.principals.find((p) => p.email.toLowerCase() === email?.toLowerCase())
    if (principal) return { principal, school }
  }
  return undefined
}

/** Principal emails are login IDs, so they must be unique. Pass `exceptEmail` when editing that principal. */
export function isPrincipalEmailTaken(email: string, exceptEmail?: string) {
  const wanted = email.trim().toLowerCase()
  return state.some((s) => s.principals.some((p) => p.email.toLowerCase() === wanted && p.email !== exceptEmail))
}

/** True if another school already uses `code`. Pass `exceptCode` when editing that school. */
export function isSchoolCodeTaken(code: string, exceptCode?: string) {
  const wanted = code.trim().toLowerCase()
  return state.some((s) => s.code.toLowerCase() === wanted && s.code !== exceptCode)
}
