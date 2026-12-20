import type { ReactNode } from 'react'
import logo from '../assets/classxpro-logo.png'

/** Centered two-panel card used by Sign in and Forgot Password. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="flex w-full max-w-[896px] md:min-h-[466px] overflow-hidden rounded-panel border border-black/20 bg-surface shadow-card max-md:flex-col">
        {/* Brand panel: on top and centred on phones, on the left on desktop. */}
        <section className="bg-sidebar p-6 max-md:text-center sm:p-10 md:w-[374px] md:shrink-0 md:pt-[41px] md:pl-[41px]">
          <div className="flex h-15 w-[254px] max-w-full items-center max-md:mx-auto rounded-card bg-surface p-[9px] shadow-card">
            <img src={logo} alt="ClassXpro" className="h-[42px] w-full object-contain" />
          </div>
          <p className="mt-[27px] text-title leading-[33px] font-semibold tracking-tight text-white">
            ClassXpro School ERP
          </p>
          <p className="mt-4 max-w-[283px] text-body max-md:mx-auto leading-relaxed text-white">
            Manage schools, principal accounts, classes, teachers, students, academic calendars, daily attendance
            records, and Excel reports from one unified portal.
          </p>
        </section>

        {/* Content panel */}
        <section className="flex flex-1 flex-col justify-center px-6 py-8 sm:px-10 sm:py-14">{children}</section>
      </div>
    </main>
  )
}
