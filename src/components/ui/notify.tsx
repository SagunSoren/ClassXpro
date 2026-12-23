import { toast, ToastContainer } from 'react-toastify'

/** Green "saved" toast with a tick: a bold title and an optional detail line. */
export function notifySuccess(title: string, detail?: string) {
  toast.success(
    <div>
      <p className="text-body font-semibold">{title}</p>
      {detail && <p className="mt-0.5 text-caption">{detail}</p>}
    </div>,
  )
}

/** Mounted once at the app root. */
export function Toasts() {
  return <ToastContainer position="top-right" autoClose={3000} theme="colored" newestOnTop pauseOnFocusLoss={false} />
}
