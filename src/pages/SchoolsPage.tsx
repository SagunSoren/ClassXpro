import { useState } from 'react'
import { AppShell } from '../components/layout/AppShell'
import { BannerHeader } from '../components/layout/BannerHeader'
import { SchoolCard } from '../components/schools/SchoolCard'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { SearchInput } from '../components/ui/SearchInput'
import { deleteSchool, useSchools } from '../data/schoolStore'
import type { School } from '../data/schools'

export function SchoolsPage() {
  const schools = useSchools()
  const [query, setQuery] = useState('')
  const [deleting, setDeleting] = useState<School | null>(null)

  const q = query.trim().toLowerCase()
  const visibleSchools = schools.filter(
    (s) =>
      !q ||
      [s.name, s.code, s.address, s.principals[0]?.name ?? s.contactPerson, s.phone].some((field) =>
        field.toLowerCase().includes(q),
      ),
  )

  return (
    <AppShell title="School Management">
      <div className="@container">
        <BannerHeader
          title="All Schools"
          description="View, add, edit, activate/deactivate, or open any school workspace."
          actionLabel="Add School"
          actionTo="/schools/new"
        />

        <div className="mt-4 rounded-card border border-line bg-surface p-3">
          <SearchInput
            label="Search schools"
            placeholder="Search school..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full @2xl:w-[305px]"
          />
        </div>

        {visibleSchools.length === 0 ? (
          <p className="mt-5 rounded-card border border-line bg-surface px-4 py-10 text-center text-body text-copy">
            {q ? `No schools match “${query.trim()}”.` : 'No schools yet. Add your first school to get started.'}
          </p>
        ) : (
          <ul className="mt-5 grid gap-4 @lg:grid-cols-2 @2xl:grid-cols-3 @4xl:grid-cols-4">
            {visibleSchools.map((school) => (
              <SchoolCard
                key={school.code}
                school={school}
                // Only inactive schools can be deleted, so an active school can't be removed by mistake.
                onDelete={school.status === 'inactive' ? () => setDeleting(school) : undefined}
              />
            ))}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={deleting !== null}
        tone="danger"
        title={`Delete ${deleting?.name ?? 'school'}?`}
        confirmLabel="Delete School"
        onConfirm={() => {
          // TODO: call the backend instead of the in-memory store.
          if (deleting) deleteSchool(deleting.code)
          setDeleting(null)
        }}
        onCancel={() => setDeleting(null)}
      >
        This permanently removes {deleting?.name} and its principal accounts. This cannot be undone.
      </ConfirmDialog>
    </AppShell>
  )
}
