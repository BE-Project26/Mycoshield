import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  FileSearch,
  History,
  Layers,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Upload
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { DETECTION_CATEGORIES } from '../data/categories';

const steps = [
  {
    icon: Upload,
    title: '1. Upload mushroom photo',
    text: 'Drop or select a clear JPG, PNG, or WebP photo of your oyster mushroom caps, pins, or colonized substrate.'
  },
  {
    icon: Sparkles,
    title: '2. AI visual screening',
    text: 'The backend validates the image and routes it to the FastAPI vision model for multi-class classification.'
  },
  {
    icon: FileSearch,
    title: '3. Actionable result',
    text: 'Review the predicted category, confidence score, uncertainty alerts, and recommended next cultivation steps.'
  }
];

const benefits = [
  {
    icon: ScanSearch,
    title: '8 visual health & contamination classes',
    text: 'Built specifically for oyster mushroom visual screening from healthy white mycelium to green/pink mold and blotch.'
  },
  {
    icon: ShieldCheck,
    title: 'Confidence-aware guidance',
    text: 'Low-confidence predictions are clearly flagged so growers never confuse an assistive AI screen with a lab diagnosis.'
  },
  {
    icon: History,
    title: 'Searchable batch records',
    text: 'Every screening image and result is stored securely per account for tracking batch health over time.'
  },
  {
    icon: Layers,
    title: 'Role-based team governance',
    text: 'Separate user accounts and administrator oversight for monitoring screening activity across growers.'
  }
];

export default function Landing() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-bark-50 text-forest-900">
      <header className="border-b border-bark-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-8">
          <Link to="/" className="flex items-center gap-2.5 text-forest-900">
            <Logo size={32} className="text-forest-700" />
            <span className="font-display text-2xl font-medium">MycoShield</span>
          </Link>
          <div className="flex items-center gap-3">
            {user ? (
              <Link to="/dashboard" className="btn-primary">
                Open Dashboard
                <ArrowRight size={16} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-ghost">
                  Sign in
                </Link>
                <Link to="/register" className="btn-primary">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="border-b border-bark-100 bg-white">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-8 lg:grid-cols-12 lg:items-center lg:py-24">
            <div className="space-y-6 lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full bg-forest-50 px-3.5 py-1.5 text-xs font-semibold text-forest-700 ring-1 ring-forest-200">
                <ShieldCheck size={14} />
                Visual Oyster Mushroom Health & Contamination Screening
              </span>
              <h1 className="text-4xl font-medium leading-tight text-forest-950 sm:text-6xl">
                Catch mushroom contamination early from a single photo.
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-bark-600 sm:text-lg">
                MycoShield is an AI-powered image screening platform for oyster mushroom growers. Upload photos of fruiting
                clusters or substrate blocks to screen across eight visual health and contamination categories.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link to={user ? '/screen' : '/register'} className="btn-primary !px-6 !py-3">
                  {user ? 'Screen an Image' : 'Get Started'}
                  <ArrowRight size={17} />
                </Link>
                <a href="#categories" className="btn-ghost !px-6 !py-3">
                  View Detection Classes
                </a>
              </div>
            </div>

            <div className="card bg-forest-900 p-6 text-forest-50 sm:p-8 lg:col-span-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-forest-300">
                Screening Pipeline
              </div>
              <h2 className="mt-2 text-2xl font-medium text-white">Focused purely on visual inspection</h2>
              <ul className="mt-6 space-y-4 text-sm text-forest-100">
                <li className="flex items-start gap-3">
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-forest-300" />
                  <span>Validates JPG, PNG, and WebP photos (up to 10 MB) on upload.</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-forest-300" />
                  <span>Screens directly through the connected vision model without fabricated predictions.</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-forest-300" />
                  <span>Highlights uncertainty whenever model confidence is below threshold.</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-forest-300" />
                  <span>Saves every batch check and recommendation in your private history.</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-8">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-medium sm:text-4xl">How image screening works</h2>
            <p className="mt-2 text-bark-600">
              Three straightforward steps from photo capture to structured screening notes.
            </p>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {steps.map(({ icon: Icon, title, text }) => (
              <div key={title} className="card p-6">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-forest-50 text-forest-700">
                  <Icon size={22} />
                </span>
                <h3 className="mt-4 text-xl font-medium">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-bark-600">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="categories" className="border-y border-bark-100 bg-white py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-8">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-medium sm:text-4xl">Eight visual screening categories</h2>
              <p className="mt-2 text-bark-600">
                Every uploaded sample is evaluated across these eight oyster mushroom visual classes.
              </p>
            </div>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {DETECTION_CATEGORIES.map((cat) => (
                <div key={cat.name} className="rounded-2xl border border-bark-100 bg-bark-50/50 p-5">
                  <StatusBadge status={cat.status} />
                  <h3 className="mt-3 text-lg font-medium text-forest-900">{cat.name}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-bark-600">{cat.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-8">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-medium sm:text-4xl">Built for real cultivation workflows</h2>
            <p className="mt-2 text-bark-600">
              Practical tooling for consistent daily visual checks and record keeping.
            </p>
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            {benefits.map(({ icon: Icon, title, text }) => (
              <div key={title} className="card flex gap-4 p-6">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-forest-50 text-forest-700">
                  <Icon size={21} />
                </span>
                <div>
                  <h3 className="text-xl font-medium">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-bark-600">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-bark-100 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm text-bark-500 sm:px-8">
          <div className="flex items-center gap-2 font-medium text-forest-800">
            <Logo size={20} className="text-forest-700" />
            MycoShield
          </div>
          <p>AI screening is assistive only and does not replace laboratory confirmation.</p>
        </div>
      </footer>
    </div>
  );
}
