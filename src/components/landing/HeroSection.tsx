import { Play, Plus, ArrowRight, Clock } from 'lucide-react'

const queue = [
  { token: 12, name: 'Priya Sharma',  status: 'serving',  wait: '—'     },
  { token: 13, name: 'Ravi Kumar',    status: 'waiting',  wait: '3 min' },
  { token: 14, name: 'Meena Iyer',    status: 'late',     wait: '12 min'},
  { token: 15, name: 'Arjun Patel',   status: 'waiting',  wait: '8 min' },
]

const statusConfig = {
  serving: { bg: 'bg-[#4F46E5]',                  badge: 'bg-white/20 text-white',              label: 'Serving' },
  waiting: { bg: 'bg-gray-50 border border-gray-100/80', badge: 'bg-amber-50 text-amber-600 border border-amber-100', label: 'Waiting' },
  late:    { bg: 'bg-rose-50 border border-rose-100/80', badge: 'bg-rose-100 text-rose-600 border border-rose-200',   label: 'Late'    },
}

export default function HeroSection() {
  return (
    <section className="relative bg-white overflow-hidden">
      {/* Ambient glow — top left, breathing */}
      <div
        className="absolute -top-40 -left-40 w-[800px] h-[800px] bg-indigo-100/60 rounded-full blur-[140px] pointer-events-none animate-glow-breathe"
        aria-hidden="true"
      />
      {/* Ambient glow — bottom right */}
      <div
        className="absolute -bottom-24 -right-24 w-[600px] h-[600px] bg-violet-50/70 rounded-full blur-[120px] pointer-events-none"
        style={{ animationDelay: '2.5s' }}
        aria-hidden="true"
      />

      <div className="relative max-w-6xl mx-auto px-4 md:px-8 pt-20 pb-28 md:pt-28 md:pb-36">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-8 items-center">

          {/* ── Left: Copy ── */}
          <div className="flex flex-col items-start lg:pr-8">
            {/* Badge */}
            <span className="inline-flex items-center gap-2 bg-indigo-50 border border-indigo-200/60 text-[#4F46E5] text-xs font-semibold px-3.5 py-1.5 rounded-full mb-8 tracking-wide">
              <span className="w-1.5 h-1.5 bg-[#4F46E5] rounded-full animate-pulse-dot" aria-hidden="true" />
              Clinic management, simplified
            </span>

            {/* H1 — dominant, tight */}
            <h1 className="text-5xl md:text-[64px] font-bold text-[#111827] leading-[1.02] tracking-tight">
              Run your clinic<br />
              <span className="text-[#4F46E5]">without chaos.</span>
            </h1>

            {/* Subheadline — reduced density */}
            <p className="text-lg text-[#6B7280] mt-6 leading-relaxed max-w-[380px]">
              Patients. Prescriptions. Follow-ups.<br />
              One system. Works from day one.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-3 mt-10">
              <a
                href="/signup"
                className="btn-press inline-flex items-center justify-center gap-2 bg-[#4F46E5] text-white px-7 py-3.5 rounded-xl font-bold text-sm hover:bg-[#6366F1] transition-all duration-200 shadow-lg shadow-indigo-300/40 hover:shadow-xl hover:shadow-indigo-300/50 hover:-translate-y-0.5"
              >
                Start free — 14 days
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <a
                href="#contact"
                className="btn-press inline-flex items-center justify-center bg-white border border-gray-200 text-[#111827] px-7 py-3.5 rounded-xl font-semibold text-sm hover:border-gray-300 hover:bg-gray-50/80 transition-all duration-200 shadow-sm hover:-translate-y-0.5"
              >
                Book a demo
              </a>
            </div>

            <p className="text-xs text-[#9CA3AF] mt-4">
              No credit card required. Cancel anytime.
            </p>
          </div>

          {/* ── Right: Product UI — dominant element ── */}
          <div className="relative flex items-center justify-center lg:justify-end">
            {/* Deep glow behind card */}
            <div
              className="absolute inset-[-30px] bg-gradient-to-br from-indigo-200/50 via-indigo-100/25 to-violet-100/20 rounded-3xl blur-3xl pointer-events-none animate-glow-breathe"
              style={{ animationDelay: '1s' }}
              aria-hidden="true"
            />

            {/* Card — offset, dominant, floating */}
            <div className="relative w-full max-w-[380px] lg:max-w-[420px] lg:translate-x-6 rotate-[0.8deg] hover:rotate-0 transition-transform duration-500 animate-float-slow">
              <div className="bg-white rounded-2xl shadow-[0_32px_80px_-12px_rgba(79,70,229,0.25),0_8px_24px_-4px_rgba(0,0,0,0.08)] border border-gray-200/60 overflow-hidden">

                {/* Window chrome */}
                <div className="bg-gray-50/90 px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-400/80" aria-hidden="true" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" aria-hidden="true" />
                    <span className="w-2.5 h-2.5 rounded-full bg-green-400/80" aria-hidden="true" />
                  </div>
                  <span className="text-[11px] font-medium text-gray-400 tracking-wide">Front Desk — Qflowx</span>
                  <span className="flex items-center gap-1 text-[11px] text-green-600 font-semibold">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse-dot" aria-hidden="true" />
                    Live
                  </span>
                </div>

                {/* Stats — asymmetric weight */}
                <div className="grid grid-cols-2 divide-x divide-gray-100 border-b border-gray-100">
                  <div className="px-5 py-5 text-center">
                    <p className="text-[10px] text-gray-400 uppercase tracking-widest mb-2">Now Serving</p>
                    <p className="text-[52px] font-mono font-black text-[#111827] leading-none">12</p>
                  </div>
                  <div className="px-5 py-5 text-center">
                    <p className="text-[10px] text-gray-400 uppercase tracking-widest mb-2">Waiting</p>
                    <p className="text-[52px] font-mono font-black text-[#4F46E5] leading-none">4</p>
                  </div>
                </div>

                {/* Queue rows — varied states, hover feedback */}
                <div className="px-4 py-3.5 space-y-2">
                  {queue.map((row, i) => {
                    const cfg = statusConfig[row.status as keyof typeof statusConfig]
                    return (
                      <div
                        key={row.token}
                        className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 ${cfg.bg} ${
                          row.status !== 'serving' ? 'queue-row-hover cursor-default' : ''
                        } ${row.status === 'serving' ? 'animate-token-serve' : ''}`}
                        style={i > 0 ? { animationDelay: `${i * 0.1}s` } : undefined}
                      >
                        <span
                          className={`w-7 h-7 rounded-lg flex items-center justify-center text-[11px] font-mono font-bold shrink-0 ${
                            row.status === 'serving'
                              ? 'bg-white/20 text-white'
                              : row.status === 'late'
                              ? 'bg-rose-100 text-rose-600'
                              : 'bg-indigo-100 text-[#4F46E5]'
                          }`}
                        >
                          {row.token}
                        </span>
                        <span
                          className={`text-sm font-medium flex-1 ${
                            row.status === 'serving' ? 'text-white' : 'text-[#111827]'
                          }`}
                        >
                          {row.name}
                        </span>
                        {row.status !== 'serving' && (
                          <span className="flex items-center gap-1 text-[10px] text-gray-400 mr-1">
                            <Clock className="w-3 h-3" aria-hidden="true" />
                            {row.wait}
                          </span>
                        )}
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${cfg.badge}`}>
                          {cfg.label}
                        </span>
                      </div>
                    )
                  })}
                </div>

                {/* Action buttons */}
                <div className="px-4 pb-4 pt-1 flex gap-2.5">
                  <button
                    className="flex-1 bg-[#4F46E5] text-white py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 pointer-events-none"
                    tabIndex={-1}
                    aria-hidden="true"
                  >
                    <Play className="w-3 h-3" />
                    Call Next
                  </button>
                  <button
                    className="flex-1 border border-gray-200 text-[#6B7280] py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 pointer-events-none"
                    tabIndex={-1}
                    aria-hidden="true"
                  >
                    <Plus className="w-3 h-3" />
                    Add Patient
                  </button>
                </div>
              </div>
            </div>

            {/* Floating chip — top right, offset */}
            <div
              className="hidden lg:flex absolute -right-4 top-4 items-center gap-2 bg-white border border-gray-200/80 rounded-xl px-3.5 py-2 shadow-xl shadow-gray-200/60 z-10 animate-float-chip"
              aria-hidden="true"
            >
              <span className="w-2 h-2 bg-green-500 rounded-full shrink-0 animate-pulse-dot" />
              <span className="text-xs font-semibold text-[#111827]">Queue updates live</span>
            </div>

            {/* Floating chip — bottom left, offset differently */}
            <div
              className="hidden lg:flex absolute -left-6 bottom-8 items-center gap-2 bg-white border border-gray-200/80 rounded-xl px-3.5 py-2 shadow-xl shadow-gray-200/60 z-10 animate-float-chip-rev"
              aria-hidden="true"
            >
              <span className="w-2 h-2 bg-[#4F46E5] rounded-full shrink-0" />
              <span className="text-xs font-semibold text-[#111827]">Token in 5 seconds</span>
            </div>
          </div>

        </div>
      </div>
    </section>
  )
}
