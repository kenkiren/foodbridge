import { LoaderCircle, Save } from 'lucide-react'
import { useState } from 'react'

export default function DonationForm({ initialValues, submitLabel, busy, error, onSubmit, onCancel }) {
  const [values, setValues] = useState(initialValues)

  function update(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
  }

  return (
    <form onSubmit={(event) => { event.preventSubmit = true; event.preventDefault(); onSubmit(values) }} className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-8">
      {error && <p className="mb-5 rounded-xl bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="text-sm font-medium sm:col-span-2">
          Food title
          <input name="title" required value={values.title} onChange={update} className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3" />
        </label>
        <label className="text-sm font-medium sm:col-span-2">
          Description
          <textarea name="description" rows={4} value={values.description} onChange={update} className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3" />
        </label>
        <label className="text-sm font-medium">
          Food type
          <select name="foodType" value={values.foodType} onChange={update} className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-4 py-3">
            <option value="VEG">Vegetarian</option>
            <option value="NON_VEG">Non-vegetarian</option>
            <option value="MIXED">Mixed</option>
          </select>
        </label>
        <label className="text-sm font-medium">
          Quantity (meal portions)
          <input name="totalQuantity" type="number" min="1" step="1" required value={values.totalQuantity} onChange={update} className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3" />
        </label>
        <label className="text-sm font-medium">
          Preparation date and time
          <input name="preparedAt" type="datetime-local" required value={values.preparedAt} onChange={update} className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3" />
        </label>
        <label className="text-sm font-medium">
          Pickup deadline
          <input name="pickupDeadline" type="datetime-local" required value={values.pickupDeadline} onChange={update} className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3" />
        </label>
        <label className="text-sm font-medium sm:col-span-2">
          Pickup address
          <input name="pickupAddress" required value={values.pickupAddress} onChange={update} className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3" />
        </label>
        <label className="text-sm font-medium">
          Latitude (optional)
          <input name="latitude" type="number" step="any" min="-90" max="90" value={values.latitude} onChange={update} className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3" />
        </label>
        <label className="text-sm font-medium">
          Longitude (optional)
          <input name="longitude" type="number" step="any" min="-180" max="180" value={values.longitude} onChange={update} className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3" />
        </label>
        <label className="text-sm font-medium sm:col-span-2">
          HTTPS image URL (optional)
          <input name="imageUrl" type="url" value={values.imageUrl} onChange={update} className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3" />
        </label>
      </div>
      <div className="mt-7 flex justify-end gap-3">
        {onCancel && <button type="button" onClick={onCancel} disabled={busy} className="rounded-xl border border-stone-300 px-5 py-3 text-sm font-semibold">Cancel</button>}
        <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-semibold text-white disabled:opacity-60">
          {busy ? <LoaderCircle size={17} className="animate-spin" /> : <Save size={17} />} {submitLabel}
        </button>
      </div>
    </form>
  )
}
