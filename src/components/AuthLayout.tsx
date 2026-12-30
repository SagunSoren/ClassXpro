import type { ReactNode } from 'react'
import logo from '../assets/classxpro-logo.png'
import photo from '../assets/sign-in-photo.webp'

/** Bordered card with the form on the left and a photo panel on the right. Used by Sign in and Forgot Password. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas p-4 sm:p-8">
      <div className="flex w-full max-w-[928px] gap-2.5 rounded-panel border border-line bg-surface p-2.5 md:min-h-[538px]">
        {/* Form column */}
        <section className="flex min-w-0 flex-1 flex-col px-4 pt-4 pb-3 sm:px-8 sm:pt-5 md:max-w-[396px]">
          <img src={logo} alt="ClassXpro" className="h-9 w-fit object-contain max-md:mx-auto" />
          <div className="flex flex-1 flex-col justify-center py-10">{children}</div>
          <p className="border-t border-line pt-3.5 text-caption text-muted max-md:text-center">
            Powered by <span className="font-semibold text-copy">SDR Technologies</span>
          </p>
        </section>

        {/* Photo panel, hidden on phones */}
        <section className="relative hidden flex-1 overflow-hidden rounded-card md:block">
          <img src={photo} alt="" className="absolute inset-0 size-full object-cover object-[center_40%]" />
          <div className="absolute inset-0 bg-linear-to-t from-primary via-primary/30 via-30% to-transparent to-55%" />
          <div className="absolute inset-x-0 bottom-0 p-6">
            <span className="block h-1 w-8 rounded-full bg-[#facc15]" />
            <p className="mt-3 text-heading font-medium text-white">Smart School. Brighter Future.</p>
            <p className="mt-1 text-caption text-white/90">
              Secure portal for school administration, teachers, and parents.
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}
