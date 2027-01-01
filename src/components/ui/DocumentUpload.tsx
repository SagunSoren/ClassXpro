import { useState, type ChangeEvent } from 'react'

export type UploadedDocument = { name: string; url: string }
const maxBytes = 5 * 1024 * 1024

/**
 * "Upload Notification (PDF / Image)" box with the chosen file's name, Replace and Remove.
 * TODO: upload to the backend; the preview link only works until the page is reloaded.
 */
export function DocumentUpload({
  label,
  value,
  onChange,
}: {
  label: string
  value: UploadedDocument | undefined
  onChange: (doc: UploadedDocument | undefined) => void
}) {
  const [error, setError] = useState<string>()

  function pick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!/^(application\/pdf|image\/)/.test(file.type)) return setError('Choose a PDF or image.')
    if (file.size > maxBytes) return setError('The file must be 5 MB or smaller.')
    setError(undefined)
    onChange({ name: file.name, url: URL.createObjectURL(file) })
  }

  return (
    <div>
      <p className="text-body font-medium text-ink">{label}</p>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-card border border-line-strong/50 bg-subtle px-4 py-2.5 text-caption font-semibold text-copy transition-colors focus-within:outline-2 focus-within:outline-primary hover:bg-line/50">
          <FileIcon />
          {value ? 'Replace File' : 'Upload Notification (PDF / Image)'}
          <input type="file" accept="application/pdf,image/*" className="sr-only" onChange={pick} />
        </label>
        {value && (
          <span className="flex min-w-0 items-center gap-2 text-caption">
            <a href={value.url} target="_blank" rel="noreferrer" className="truncate text-primary hover:underline">
              {value.name}
            </a>
            <button
              type="button"
              className="cursor-pointer text-danger hover:underline"
              onClick={() => onChange(undefined)}
            >
              Remove
            </button>
          </span>
        )}
      </div>
      {error && <p className="mt-2 text-caption text-danger">{error}</p>}
    </div>
  )
}

/** Link to an attached document, for cards. */
export function DocumentLink({ doc }: { doc: UploadedDocument }) {
  return (
    <a
      href={doc.url}
      target="_blank"
      rel="noreferrer"
      className="mt-2 inline-flex min-w-0 items-center gap-1.5 self-start text-caption font-medium text-primary hover:underline"
    >
      <FileIcon />
      <span className="truncate">{doc.name}</span>
    </a>
  )
}

function FileIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="size-4.5 shrink-0"
      aria-hidden="true"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
      <path d="M14 2v6h6" />
    </svg>
  )
}
