import { useState } from 'react'
import { Check, Phone, User, Building2 } from 'lucide-react'

const features = [
  'Unlimited patients per day',
  'Live token queue system',
  'Digital prescriptions + PDF',
  'Full patient visit history',
  'Follow-up scheduling',
  'Automatic WhatsApp reminders',
  'All future updates included',
]

function ContactForm() {
  const [form, setForm] = useState({ name: '', phone: '', clinic: '' })
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim() || !form.phone.trim()) return
    setLoading(true)
    await new Promise(r => setTimeout(r, 800))
    setLoading(false)
    setSubmitted(true)
  }

  if (submitted) {
    return (
      <div className="text-center py-10 animate-fade-up">
        <div className="w-12 h-12 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-4 border border-green-500/20">
          <Check className="w-6 h-6 text-green-400" aria-hidden="true" />
        </div>
        <p className="text-sm font-bold text-white mb-1">We'll call you soon</p>
        <p className="text-xs text-gray-500">Our team will reach out within a few hours.</p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {[
        { name: 'name',   label: 'Your Name',   Icon: User,      type: 'text', placeholder: 'Dr. Ramesh Nair',    required: true },
        { name: 'phone',  label: 'Phone',        Icon: Phone,     type: 'tel',  placeholder: '9876543210',         required: true },
        { name: 'clinic', label: 'Clinic Name',  Icon: Building2, type: 'text', placeholder: 'City Health Clinic', required: false },
      ].map(field => (
        <div key={field.name}>
          <label className="block text-[10px] font-bold text-gray-500 mb-1.5 uppercase tracking-[0.15em]">
            {field.label}{field.required && <span className="text-red-400 ml-0.5">*</span>}
          </label>
          <div className="relative">
            <field.Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" aria-hidden="true" />
            <input
              name={field.name}
              required={field.required}
              type={field.type}
              inputMode={field.type === 'tel' ? 'tel' : undefined}
              value={form[field.name as keyof typeof form]}
              onChange={handleChange}
              className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all duration-200 hover:border-white/20"
              placeholder={field.placeholder}
            />
          </div>
        </div>
      ))}
      <button
        type="submit"
        disabled={loading}
        className="btn-press w-full bg-white text-[#111827] py-3.5 rounded-xl font-bold text-sm hover:bg-gray-100 transition-all duration-200 disabled:opacity-60 mt-2 hover:-translate-y-0.5 hover:shadow-lg"
      >
        {loading ? 'Sending…' : 'Book free demo'}
      </button>
      <p className="text-center text-xs text-gray-600">We'll call you within a few hours.</p>
    </form>
  )
}

export default function PricingSection() {
  return (
    <section id="pricing" className="bg-[#0B0F1A] relative overflow-hidden">
      {/* Ambient glow — breathing */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-indigo-900/30 rounded-full blur-[130px] pointer-events-none animate-glow-breathe"
        aria-hidden="true"
      />
      {/* Bottom depth glow */}
      <div
        className="absolute bottom-0 left-1/4 w-[500px] h-[300px] bg-violet-900/15 rounded-full blur-[100px] pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative max-w-6xl mx-auto px-4 md:px-8 py-24 md:py-32">

        {/* Header */}
        <div className="text-center mb-16">
          <p className="text-indigo-400 text-xs font-semibold uppercase tracking-[0.2em] mb-5">
            Pricing
          </p>
          <h2 className="text-4xl md:text-5xl font-bold text-white leading-[1.05] tracking-tight">
            One simple plan. No surprises.
          </h2>
          <p className="text-gray-500 text-base mt-4 max-w-sm mx-auto">
            Everything included. No hidden fees.
          </p>
        </div>

        {/* Two-column layout — slightly offset for depth */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-4xl mx-auto md:items-start">

          {/* Pricing card — elevated */}
          <div className="bg-white rounded-2xl overflow-hidden shadow-[0_32px_80px_-12px_rgba(79,70,229,0.3),0_8px_24px_-4px_rgba(0,0,0,0.15)] md:translate-y-4">
            {/* Trial banner */}
            <div className="bg-[#4F46E5] px-6 py-3 text-center">
              <span className="text-xs font-bold text-white uppercase tracking-[0.15em]">
                14-day free trial — no credit card
              </span>
            </div>

            <div className="p-8">
              {/* Price */}
              <div className="mb-8">
                <div className="flex items-end gap-1 leading-none">
                  <span className="text-xl font-bold text-gray-400 mb-1.5">₹</span>
                  <span className="text-6xl font-extrabold text-[#111827]">499</span>
                  <span className="text-gray-400 mb-1.5 ml-1.5 text-base">/ month</span>
                </div>
                <p className="text-xs text-gray-400 mt-2.5">No setup cost. Cancel anytime.</p>
              </div>

              {/* Features */}
              <ul className="space-y-3.5 mb-8">
                {features.map(f => (
                  <li key={f} className="flex items-center gap-3 group/item">
                    <span className="w-5 h-5 bg-indigo-50 rounded-full flex items-center justify-center shrink-0 border border-indigo-100 group-hover/item:bg-indigo-100 transition-colors duration-150">
                      <Check className="w-3 h-3 text-[#4F46E5]" aria-hidden="true" />
                    </span>
                    <span className="text-sm text-[#111827]">{f}</span>
                  </li>
                ))}
              </ul>

              <a
                href="/signup"
                className="btn-press block w-full bg-[#4F46E5] text-white text-center py-4 rounded-xl font-bold text-sm hover:bg-[#6366F1] transition-all duration-200 shadow-lg shadow-indigo-300/30 hover:shadow-xl hover:shadow-indigo-300/40 hover:-translate-y-0.5"
              >
                Start free — 14 days
              </a>
            </div>
          </div>

          {/* Demo / contact card — glassmorphism */}
          <div
            id="contact"
            className="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-8 backdrop-blur-sm hover:border-white/[0.12] transition-colors duration-300"
          >
            <p className="text-xs font-bold text-indigo-400 uppercase tracking-[0.15em] mb-2">
              Prefer a walkthrough?
            </p>
            <h3 className="text-xl font-bold text-white mb-2 leading-snug">
              Book a free demo.
            </h3>
            <p className="text-sm text-gray-500 mb-7 leading-relaxed">
              We'll call you, show you how it works, and set everything up in under 10 minutes.
            </p>
            <ContactForm />
          </div>

        </div>

        {/* Reassurances */}
        <div className="flex flex-wrap justify-center gap-x-8 gap-y-3 mt-14">
          {['No setup cost', 'No credit card for trial', 'Cancel anytime', 'WhatsApp support'].map(r => (
            <span key={r} className="flex items-center gap-2 text-xs text-gray-600 hover:text-gray-400 transition-colors duration-200 cursor-default">
              <Check className="w-3 h-3 text-indigo-500 shrink-0" aria-hidden="true" />
              {r}
            </span>
          ))}
        </div>

      </div>
    </section>
  )
}
