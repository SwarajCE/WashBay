import { ArrowRight, CalendarCheck, MapPin, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

export function HomePage() {
  return (
    <div>
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_0.8fr] lg:py-28">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-teal-300">
              WashBay
            </p>
            <h1 className="mt-4 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              Book. Wash. Drive.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">
              Discover trusted washing centers, compare services, and reserve a wash bay in minutes.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/centers"
                className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-teal-500 px-5 font-semibold text-navy-950 hover:bg-teal-400"
              >
                Explore centers <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex min-h-12 items-center rounded-lg border border-slate-600 px-5 font-semibold text-white hover:bg-white/10"
              >
                Sign in
              </Link>
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-300">
              A cleaner drive starts here
            </p>
            <div className="mt-6 grid gap-4">
              {[
                {
                  icon: MapPin,
                  title: 'Find nearby centers',
                  text: 'Browse active centers by location and service.',
                },
                {
                  icon: CalendarCheck,
                  title: 'Reserve a time',
                  text: 'Choose a service, bay, and convenient slot.',
                },
                {
                  icon: ShieldCheck,
                  title: 'Manage with confidence',
                  text: 'Clear status and ownership controls for every role.',
                },
              ].map((item) => (
                <div key={item.title} className="flex gap-4 rounded-xl bg-white/5 p-4">
                  <item.icon className="mt-0.5 h-5 w-5 shrink-0 text-teal-300" />
                  <div>
                    <h2 className="font-semibold">{item.title}</h2>
                    <p className="mt-1 text-sm text-slate-300">{item.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      <section id="about" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h2 className="text-2xl font-bold text-navy-950">Built for every WashBay role</h2>
          <p className="mt-3 max-w-3xl text-slate-600">
            Customers discover and book. Center owners manage their operations. Administrators
            oversee the platform.
          </p>
        </div>
      </section>
    </div>
  )
}
