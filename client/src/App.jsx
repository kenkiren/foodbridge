import { useEffect, useState } from 'react'
import axios from 'axios'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { ArrowRight, HeartHandshake, Leaf } from 'lucide-react'

function WelcomePage() {
  const [connection, setConnection] = useState('checking')

  useEffect(() => {
    let active = true

    axios
      .get('/api/health')
      .then(({ data }) => {
        if (active) setConnection(data.success ? 'connected' : 'error')
      })
      .catch(() => {
        if (active) setConnection('error')
      })

    return () => {
      active = false
    }
  }, [])

  const statusLabel = {
    checking: 'Checking connection',
    connected: 'Backend connected',
    error: 'Backend unavailable',
  }[connection]

  return (
    <main className="min-h-screen px-6 py-6 text-stone-900 sm:px-10 lg:px-16">
      <header className="mx-auto flex max-w-6xl items-center justify-between">
        <a href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-800 text-white">
            <Leaf size={19} aria-hidden="true" />
          </span>
          FoodBridge
        </a>
        <span className="hidden text-sm text-stone-500 sm:block">
          Good food, shared generously.
        </span>
      </header>

      <section className="mx-auto grid min-h-[calc(100vh-5rem)] max-w-6xl items-center gap-12 py-16 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-900/10 bg-white/70 px-4 py-2 text-sm text-emerald-900">
            <HeartHandshake size={16} aria-hidden="true" />
            A little less waste, a lot more care
          </p>
          <h1 className="max-w-2xl text-5xl font-semibold leading-[1.06] tracking-tight sm:text-6xl lg:text-7xl">
            Surplus food can make a <span className="text-emerald-800">difference.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-stone-600">
            FoodBridge is getting ready to connect extra food with the people and
            communities who can use it.
          </p>
          <a
            href="#connection"
            className="mt-9 inline-flex items-center gap-2 rounded-full bg-emerald-800 px-6 py-3 font-medium text-white transition hover:bg-emerald-900"
          >
            Explore the project <ArrowRight size={17} aria-hidden="true" />
          </a>
        </div>

        <aside
          id="connection"
          className="rounded-3xl border border-stone-200 bg-white p-7 shadow-sm sm:p-9"
        >
          <div className="flex size-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-900">
            <Leaf size={23} aria-hidden="true" />
          </div>
          <h2 className="mt-6 text-2xl font-semibold tracking-tight">
            A fresh start
          </h2>
          <p className="mt-3 leading-7 text-stone-600">
            The foundation is in place. We’re building a simple way to bring
            neighbors together around good food.
          </p>
          <div className="mt-8 flex items-center gap-3 border-t border-stone-100 pt-5">
            <span
              className={`size-2.5 rounded-full ${
                connection === 'connected'
                  ? 'bg-emerald-500'
                  : connection === 'error'
                    ? 'bg-red-500'
                    : 'animate-pulse bg-amber-500'
              }`}
            />
            <span className="text-sm font-medium text-stone-700" role="status">
              {statusLabel}
            </span>
          </div>
        </aside>
      </section>
    </main>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<WelcomePage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
