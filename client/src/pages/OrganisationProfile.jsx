import { useEffect, useState } from 'react'
import { ArrowLeft, LoaderCircle, RotateCcw, Save } from 'lucide-react'
import { Link } from 'react-router-dom'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../context/useAuth'
import {
  getMyOrganisation,
  resubmitMyOrganisation,
  updateMyOrganisation,
} from '../services/auth.service'

const editableFields = [
  ['name', 'Organisation name', 'text'],
  ['description', 'Description', 'text'],
  ['phone', 'Phone', 'tel'],
  ['address', 'Address', 'text'],
  ['city', 'City', 'text'],
  ['latitude', 'Latitude', 'number'],
  ['longitude', 'Longitude', 'number'],
]

function toForm(organisation) {
  return Object.fromEntries(
    editableFields.map(([key]) => [
      key,
      organisation[key] === null || organisation[key] === undefined
        ? ''
        : String(organisation[key]),
    ]),
  )
}

export default function OrganisationProfile() {
  const { user, refreshUser } = useAuth()
  const [organisation, setOrganisation] = useState(user.organisation)
  const [form, setForm] = useState(() => toForm(user.organisation || {}))
  const [isLoading, setIsLoading] = useState(!user.organisation)
  const [isSaving, setIsSaving] = useState(false)
  const [isResubmitting, setIsResubmitting] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const dashboardPath = user.role === 'DONOR' ? '/donor/dashboard' : '/ngo/dashboard'

  useEffect(() => {
    let active = true
    getMyOrganisation()
      .then((profile) => {
        if (!active) return
        setOrganisation(profile)
        setForm(toForm(profile))
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Unable to load organisation profile.')
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  function cancel() {
    setForm(toForm(organisation))
    setError('')
    setNotice('')
  }

  async function save(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    setIsSaving(true)
    const changes = {
      ...form,
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
    }
    if (!changes.description) changes.description = null
    if (!changes.phone) changes.phone = null

    try {
      const result = await updateMyOrganisation(changes)
      setOrganisation(result.organisation)
      setForm(toForm(result.organisation))
      setNotice(result.message)
      try {
        await refreshUser()
      } catch {
        setError('Profile saved, but session details could not refresh. Reload the page to update them.')
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save organisation profile.')
    } finally {
      setIsSaving(false)
    }
  }

  async function resubmit() {
    setError('')
    setNotice('')
    setIsResubmitting(true)
    try {
      const result = await resubmitMyOrganisation()
      setOrganisation(result.organisation)
      setForm(toForm(result.organisation))
      setNotice(result.message)
      try {
        await refreshUser()
      } catch {
        setError('Profile resubmitted, but session details could not refresh. Reload the page to update them.')
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to resubmit organisation.')
    } finally {
      setIsResubmitting(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f6f1] px-4 py-6 text-stone-900 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <Link to={dashboardPath} className="inline-flex items-center gap-2 text-sm font-medium text-emerald-800 hover:underline">
          <ArrowLeft size={16} aria-hidden="true" /> Back to dashboard
        </Link>
        <header className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-emerald-800">Organisation profile</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">Your details</h1>
          </div>
          {organisation && <StatusBadge status={organisation.verificationStatus} />}
        </header>

        {organisation?.verificationStatus === 'PENDING' && (
          <p className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
            Your organisation is awaiting review. Material changes to its identity or location will return it to pending verification.
          </p>
        )}
        {organisation?.verificationStatus === 'REJECTED' && (
          <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-900">
            <p className="font-semibold">Your verification request was rejected.</p>
            <p className="mt-1">{organisation.verificationNote || 'No reason was provided.'}</p>
            <button
              type="button"
              onClick={resubmit}
              disabled={isResubmitting}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 font-semibold text-white hover:bg-emerald-900 disabled:opacity-60"
            >
              {isResubmitting ? <LoaderCircle size={16} className="animate-spin" /> : <RotateCcw size={16} />}
              Resubmit for verification
            </button>
          </div>
        )}

        {error && <p className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-800" role="alert">{error}</p>}
        {notice && <p className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900" role="status">{notice}</p>}

        <form onSubmit={save} className="mt-6 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-8">
          {isLoading ? (
            <p className="flex items-center gap-2 py-8 text-stone-600" role="status">
              <LoaderCircle className="animate-spin" size={18} /> Loading profile…
            </p>
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2">
                {editableFields.map(([name, label, type]) => (
                  <label
                    className={`block text-sm font-medium text-stone-700 ${name === 'description' || name === 'address' ? 'sm:col-span-2' : ''}`}
                    htmlFor={name}
                    key={name}
                  >
                    {label}
                    <input
                      id={name}
                      name={name}
                      type={type}
                      step={type === 'number' ? 'any' : undefined}
                      min={name === 'latitude' ? -90 : name === 'longitude' ? -180 : undefined}
                      max={name === 'latitude' ? 90 : name === 'longitude' ? 180 : undefined}
                      required={!['description', 'phone'].includes(name)}
                      value={form[name]}
                      onChange={update}
                      className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
                    />
                  </label>
                ))}
              </div>
              <div className="mt-7 flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  onClick={cancel}
                  disabled={isSaving}
                  className="rounded-xl border border-stone-300 px-5 py-3 text-sm font-semibold hover:bg-stone-50 disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving || isLoading}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60"
                >
                  {isSaving ? <LoaderCircle size={17} className="animate-spin" /> : <Save size={17} />}
                  Save changes
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </main>
  )
}
