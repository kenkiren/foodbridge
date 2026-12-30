import { useState } from 'react'

export default function DeadlineIndicator({ pickupDeadline }) {
  const deadline = new Date(pickupDeadline)
  const [now] = useState(() => Date.now())
  const hours = (deadline.getTime() - now) / 3600000
  let label
  let style
  if (!Number.isFinite(hours) || hours <= 0) {
    label = 'Deadline passed'
    style = 'text-stone-600'
  } else if (hours <= 24) {
    label = `Due in ${Math.max(1, Math.ceil(hours))} hours`
    style = 'text-red-700'
  } else {
    label = `Pickup by ${deadline.toLocaleString()}`
    style = 'text-stone-600'
  }
  return <p className={`text-sm ${style}`}>{label}</p>
}
