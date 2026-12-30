import { useEffect, useState } from 'react'
import { ArrowLeft, LoaderCircle } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import DonationForm from '../../components/donations/DonationForm'
import { fromLocalDateTime, toLocalDateTime } from '../../utils/donationDates'
import { useAuth } from '../../context/useAuth'
import { createDonation, getDonation, updateDonation } from '../../services/auth.service'

function initialForNew(user) {
  const now = new Date()
  const prepared = new Date(now.getTime() - 30 * 60000)
  const deadline = new Date(now.getTime() + 6 * 3600000)
  return {
    title: '',
    description: '',
    foodType: 'VEG',
    totalQuantity: '20',
    imageUrl: '',
    pickupAddress: user?.organisation?.address || '',
    latitude: user?.organisation?.latitude ?? '',
    longitude: user?.organisation?.longitude ?? '',
    preparedAt: toLocalDateTime(prepared),
    pickupDeadline: toLocalDateTime(deadline),
  }
}

export default function DonationEditor() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const { user } = useAuth()
  const [initialValues, setInitialValues] = useState(() => initialForNew(user))
  const [isLoading, setIsLoading] = useState(isEdit)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isEdit) return
    let active = true
    getDonation(id)
      .then((donation) => {
        if (!active) return
        setInitialValues({
          title: donation.title,
          description: donation.description || '',
          foodType: donation.foodType,
          totalQuantity: String(donation.totalQuantity),
          imageUrl: donation.imageUrl || '',
          pickupAddress: donation.pickupAddress,
          latitude: String(donation.latitude),
          longitude: String(donation.longitude),
          preparedAt: toLocalDateTime(donation.preparedAt),
          pickupDeadline: toLocalDateTime(donation.pickupDeadline),
        })
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Unable to load donation.')
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [id, isEdit])

  async function submit(values) {
    setBusy(true)
    setError('')
    const payload = {
      title: values.title,
      description: values.description || null,
      foodType: values.foodType,
      totalQuantity: Number(values.totalQuantity),
      imageUrl: values.imageUrl || null,
      pickupAddress: values.pickupAddress,
      latitude: values.latitude === '' ? undefined : Number(values.latitude),
      longitude: values.longitude === '' ? undefined : Number(values.longitude),
      preparedAt: fromLocalDateTime(values.preparedAt),
      pickupDeadline: fromLocalDateTime(values.pickupDeadline),
    }
    Object.keys(payload).forEach((key) => {
      if (payload[key] === undefined) delete payload[key]
    })
    try {
      const donation = isEdit
        ? await updateDonation(id, payload)
        : await createDonation(payload)
      navigate(`/donor/donations/${donation.id}`, { replace: true })
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save donation.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f6f1] px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <Link to={isEdit ? `/donor/donations/${id}` : '/donor/donations'} className="inline-flex items-center gap-2 text-sm font-medium text-emerald-800">
          <ArrowLeft size={16} /> Back
        </Link>
        <header className="mt-5">
          <p className="text-sm font-medium text-emerald-800">Donor tools</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">{isEdit ? 'Edit donation' : 'Publish donation'}</h1>
          <p className="mt-2 text-sm leading-6 text-stone-600">Donor-provided food details are not independently verified food safety information.</p>
        </header>
        <div className="mt-6">
          {isLoading ? (
            <p className="flex items-center gap-2 text-stone-600" role="status"><LoaderCircle size={18} className="animate-spin" /> Loading donation…</p>
          ) : (
            <DonationForm
              initialValues={initialValues}
              submitLabel={isEdit ? 'Save changes' : 'Publish donation'}
              busy={busy}
              error={error}
              onSubmit={submit}
              onCancel={() => navigate(isEdit ? `/donor/donations/${id}` : '/donor/donations')}
            />
          )}
        </div>
      </div>
    </main>
  )
}
