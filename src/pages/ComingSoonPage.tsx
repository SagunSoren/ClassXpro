import { AppShell, PageHeader } from '../components/layout/AppShell'

/** Temporary stand-in for screens that have not been built yet. */
export function ComingSoonPage({ title }: { title: string }) {
  return (
    <AppShell title={title}>
      <PageHeader title={title} description="This page has not been built yet." />
    </AppShell>
  )
}
