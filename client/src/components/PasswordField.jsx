import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'

export default function PasswordField({ id = 'password', label = 'Password', ...props }) {
  const [visible, setVisible] = useState(false)

  return (
    <label className="block text-sm font-medium text-stone-700" htmlFor={id}>
      {label}
      <span className="relative mt-2 block">
        <input
          {...props}
          id={id}
          name={props.name || id}
          type={visible ? 'text' : 'password'}
          className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 pr-12 outline-none transition placeholder:text-stone-400 focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
        />
        <button
          type="button"
          className="absolute inset-y-0 right-0 flex items-center px-4 text-stone-500 hover:text-emerald-800"
          aria-label={visible ? 'Hide password' : 'Show password'}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </span>
    </label>
  )
}
