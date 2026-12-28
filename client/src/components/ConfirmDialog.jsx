import { useEffect } from 'react'

export default function ConfirmDialog({
  title,
  description,
  confirmLabel = 'Confirm',
  busy = false,
  confirmDisabled = false,
  tone = 'primary',
  onConfirm,
  onCancel,
  children,
}) {
  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape' && !busy) onCancel()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [busy, onCancel])

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-stone-950/40 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-description"
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
      >
        <h2 className="text-xl font-semibold text-stone-900" id="confirm-title">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-6 text-stone-600" id="confirm-description">
          {description}
        </p>
        {children && <div className="mt-5">{children}</div>}
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            disabled={busy || confirmDisabled}
            onClick={onCancel}
            className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-50 disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 ${
              tone === 'danger' ? 'bg-red-700 hover:bg-red-800' : 'bg-emerald-800 hover:bg-emerald-900'
            }`}
          >
            {busy ? 'Please wait…' : confirmLabel}
          </button>
        </div>
      </section>
    </div>
  )
}
