import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LoaderCircle, UserPlus } from 'lucide-react'
import AuthLayout from '../../components/AuthLayout'
import PasswordField from '../../components/PasswordField'
import { registerAccount } from '../../services/auth.service'

const initialForm = {
  role: 'DONOR',
  name: '',
  email: '',
  password: '',
  organisationName: '',
  description: '',
  phone: '',
  address: '',
  city: '',
  latitude: '',
  longitude: '',
}

function Field({ label, name, value, onChange, type = 'text', required = true, ...props }) {
  return (
    <label className="block text-sm font-medium text-stone-700" htmlFor={name}>
      {label}
      <input
        {...props}
        id={name}
        name={name}
        type={type}
        required={required}
        value={value}
        onChange={onChange}
        className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-4 py-3 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
      />
    </label>
  )
}

export default function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState(initialForm)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const isOrganisation = form.role === 'DONOR' || form.role === 'NGO'

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (new TextEncoder().encode(form.password).length > 72) {
      setError('Password must not exceed 72 UTF-8 bytes.')
      return
    }
    if (form.password.length < 12) {
      setError('Password must be at least 12 characters.')
      return
    }

    setIsSubmitting(true)
    const { password, latitude, longitude, ...details } = form
    const request = {
      ...details,
      email: form.email.trim().toLowerCase(),
      password,
    }

    if (isOrganisation) {
      request.latitude = Number(latitude)
      request.longitude = Number(longitude)
    } else {
      delete request.organisationName
      delete request.description
      delete request.address
    }
    for (const key of ['description', 'phone']) {
      if (!request[key]) delete request[key]
    }

    try {
      const result = await registerAccount(request)
      setSuccess(result.message)
      navigate('/login', { replace: true, state: { notice: result.message } })
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to create your account.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      description="Join FoodBridge and help good food reach further."
      footer={
        <p className="text-center text-sm text-stone-600">
          Already registered?{' '}
          <Link className="font-semibold text-emerald-800 hover:underline" to="/login">
            Log in
          </Link>
        </p>
      }
    >
      {error && (
        <p className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {error}
        </p>
      )}
      {success && (
        <p className="mb-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900" role="status">
          {success}
        </p>
      )}
      <form className="space-y-4" onSubmit={submit}>
        <label className="block text-sm font-medium text-stone-700" htmlFor="role">
          I’m joining as
          <select
            id="role"
            name="role"
            value={form.role}
            onChange={update}
            className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-4 py-3 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
          >
            <option value="DONOR">Food donor</option>
            <option value="NGO">Non-profit organisation</option>
            <option value="VOLUNTEER">Volunteer</option>
          </select>
        </label>
        <Field label="Your name" name="name" autoComplete="name" value={form.name} onChange={update} />
        <Field label="Email address" name="email" type="email" autoComplete="email" value={form.email} onChange={update} />
        <PasswordField
          name="password"
          autoComplete="new-password"
          minLength={12}
          required
          value={form.password}
          onChange={update}
        />
        {isOrganisation ? (
          <>
            <Field label="Organisation name" name="organisationName" value={form.organisationName} onChange={update} />
            <Field label="Description" name="description" value={form.description} onChange={update} required={false} />
            <Field label="Phone" name="phone" type="tel" value={form.phone} onChange={update} required={false} />
            <Field label="Address" name="address" autoComplete="street-address" value={form.address} onChange={update} />
            <Field label="City" name="city" autoComplete="address-level2" value={form.city} onChange={update} />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Latitude" name="latitude" type="number" step="any" value={form.latitude} onChange={update} />
              <Field label="Longitude" name="longitude" type="number" step="any" value={form.longitude} onChange={update} />
            </div>
            <p className="text-xs leading-5 text-stone-500">
              New organisations require verification before using organisation services.
            </p>
          </>
        ) : (
          <>
            <Field label="City" name="city" autoComplete="address-level2" value={form.city} onChange={update} />
            <Field label="Phone" name="phone" type="tel" value={form.phone} onChange={update} required={false} />
          </>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 font-semibold text-white transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? <LoaderCircle className="animate-spin" size={18} /> : <UserPlus size={18} />}
          {isSubmitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthLayout>
  )
}
