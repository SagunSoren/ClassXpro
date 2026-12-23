import { toast, ToastContainer } from 'react-toastify'

/** Green "saved" toast with a tick: a bold title and an optional detail line. */
export function notifySuccess(title: string, detail?: string) {
  toast.success(
    <div>
      <p className="text-subheading font-semibold">{title}</p>
      {detail && <p className="mt-1 text-body">{detail}</p>}
    </div>,
  )
}

/** Mounted once at the app root. */
export function Toasts() {
  return <ToastContainer position="bottom-right" autoClose={3000} theme="colored" newestOnTop pauseOnFocusLoss={false} />
}
