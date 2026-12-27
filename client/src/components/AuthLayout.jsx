import { HeartHandshake, Leaf } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function AuthLayout({ title, description, children, footer }) {
  return (
    <main className="min-h-screen px-5 py-6 text-stone-900 sm:px-8 sm:py-10">
      <div className="mx-auto max-w-6xl">
        <Link to="/" className="inline-flex items-center gap-2 font-semibold tracking-tight">
          <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-800 text-white">
            <Leaf size={19} aria-hidden="true" />
          </span>
          FoodBridge
        </Link>
        <div className="grid items-center gap-10 py-10 lg:grid-cols-[1fr_0.9fr] lg:py-14">
          <section className="hidden rounded-3xl bg-emerald-900 p-10 text-white lg:block">
            <HeartHandshake size={34} aria-hidden="true" />
            <h1 className="mt-8 max-w-md text-4xl font-semibold leading-tight">
              Good food goes further when we share it.
            </h1>
            <p className="mt-4 max-w-md leading-7 text-emerald-100">
              Join a community helping surplus food reach the people who need it.
            </p>
          </section>
          <section className="mx-auto w-full max-w-lg rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-9">
            <h2 className="text-3xl font-semibold tracking-tight">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-stone-600">{description}</p>
            <div className="mt-7">{children}</div>
            {footer && <div className="mt-6 border-t border-stone-100 pt-5">{footer}</div>}
          </section>
        </div>
      </div>
    </main>
  )
}
