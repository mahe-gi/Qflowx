import { Play, FileText, Bell, Clock, Plus } from 'lucide-react'

const chips = [
  { icon: Play,     label: 'Call next instantly',        style: 'bg-[#4F46E5] text-white shadow-lg shadow-indigo-400/40',                   pos: 'top-8 -left-4 lg:-left-16',   anim: 'animate-float-chip'     },
  { icon: FileText, label: 'Prescription in 30 seconds', style: 'bg-white text-[#111827] border border-gray-200/80 shadow-lg shadow-gray-200/50', pos: 'top-1/4 -right-4 lg:-right-16', anim: 'animate-float-chip-rev' },
  { icon: Bell,     label: 'Auto WhatsApp reminder',     style: 'bg-white text-[#111827] border border-gray-200/80 shadow-lg shadow-gray-200/50', pos: 'bottom-1/3 -left-4 lg:-left-16', anim: 'animate-float-chip'    },
  { icon: Clock,    label: 'Full patient history',       style: 'bg-white text-[#111827] border border-gray-200/80 shadow-lg shadow-gray-200/50', pos: 'bottom-8 -right-4 lg:-right-14', anim: 'animate-float-chip-rev' },
]

const queueRows = [
  { t: 12, n: 'Priya Sharma',  s: 'serving' },
  { t: 13, n: 'Ravi Kumar',    s: 'waiting' },
  { t: 14, n: 'Meena Iyer',    s: 'late'    },
]

const meds = [
  { name: 'Paracetamol 500mg', freq: '1-0-1', dur: '5 days' },
  { name: 'Cetirizine 10mg',   freq: '0-0-1', dur: '3 days' },
]

export default function SolutionSection() {
  return (
    <section id="product" className="bg-[#EEF2FF]/40 relative overflow-hidden">
      {/* Background glow — breathing */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1000px] h-[700px] bg-indigo-100/70 rounded-full blur-[140px] pointer-events-none animate-glow-breathe"
        aria-hidden="true"
      />

      <div className="relative max-w-6xl mx-auto px-4 md:px-8 py-24 md:py-32">

        {/* Header */}
        <div className="text-center mb-20">
          <p className="text-[#4F46E5] text-xs font-semibold uppercase tracking-[0.2em] mb-5">
            The product
          </p>
          <h2 className="text-4xl md:text-5xl font-bold text-[#111827] leading-[1.05] tracking-tight">
            One system. Complete control.
          </h2>
          <p className="text-[#6B7280] text-base mt-4 max-w-xs mx-auto">
            Everything your clinic needs. Nothing it doesn't.
          </p>
        </div>

        {/* Product showcase */}
        <div className="relative flex justify-center">
          {/* Deep glow behind card */}
          <div
            className="absolute inset-0 flex items-center justify-center pointer-events-none"
            aria-hidden="true"
          >
            <div className="w-[700px] h-[550px] bg-indigo-200/35 rounded-full blur-[90px] animate-glow-breathe" style={{ animationDelay: '1.5s' }} />
          </div>

          {/* Offset card — not perfectly centered */}
          <div className="relative w-full max-w-3xl lg:translate-x-4">
            {/* Floating chips — desktop, each with different animation phase */}
            {chips.map((c, i) => {
              const Icon = c.icon
              return (
                <div
                  key={c.label}
                  className={`hidden md:flex absolute z-20 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${c.style} ${c.pos} ${c.anim}`}
                  style={{ animationDelay: `${i * 0.7}s` }}
                  aria-hidden="true"
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  {c.label}
                </div>
              )
            })}

            {/* Main product window */}
            <div className="relative bg-white rounded-2xl shadow-[0_40px_100px_-20px_rgba(79,70,229,0.2),0_8px_32px_-8px_rgba(0,0,0,0.08)] border border-gray-200/50 overflow-hidden">

              {/* Chrome */}
              <div className="bg-gray-50/90 px-5 py-3.5 border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-400/80" aria-hidden="true" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" aria-hidden="true" />
                  <span className="w-2.5 h-2.5 rounded-full bg-green-400/80" aria-hidden="true" />
                </div>
                <span className="text-[11px] font-medium text-gray-400 tracking-wide">Qflowx — Front Desk</span>
                <span className="flex items-center gap-1.5 text-[11px] text-green-600 font-semibold">
                  <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse-dot" aria-hidden="true" />
                  Live
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-gray-100">

                {/* Queue panel */}
                <div className="p-6">
                  <div className="flex items-center justify-between mb-5">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.15em]">Queue</p>
                    <div className="flex items-center gap-5">
                      <div className="text-center">
                        <p className="text-[9px] text-gray-400 uppercase tracking-widest">Serving</p>
                        <p className="text-2xl font-mono font-black text-[#111827] leading-none mt-0.5">12</p>
                      </div>
                      <div className="text-center">
                        <p className="text-[9px] text-gray-400 uppercase tracking-widest">Waiting</p>
                        <p className="text-2xl font-mono font-black text-[#4F46E5] leading-none mt-0.5">4</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 mb-5">
                    {queueRows.map(r => (
                      <div
                        key={r.t}
                        className={`flex items-center gap-3 rounded-xl px-3.5 py-3 ${
                          r.s === 'serving'
                            ? 'bg-[#4F46E5] animate-token-serve'
                            : r.s === 'late'
                            ? 'bg-rose-50 border border-rose-100/80 queue-row-hover cursor-default'
                            : 'bg-gray-50 border border-gray-100 queue-row-hover cursor-default'
                        }`}
                      >
                        <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-mono font-bold shrink-0 ${
                          r.s === 'serving' ? 'bg-white/20 text-white'
                          : r.s === 'late'  ? 'bg-rose-100 text-rose-600'
                          : 'bg-indigo-100 text-[#4F46E5]'
                        }`}>
                          {r.t}
                        </span>
                        <span className={`text-sm font-medium flex-1 ${r.s === 'serving' ? 'text-white' : 'text-[#111827]'}`}>
                          {r.n}
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          r.s === 'serving' ? 'bg-white/20 text-white'
                          : r.s === 'late'  ? 'bg-rose-100 text-rose-600 border border-rose-200'
                          : 'bg-amber-50 text-amber-600 border border-amber-100'
                        }`}>
                          {r.s === 'serving' ? 'Now' : r.s === 'late' ? 'Late' : 'Wait'}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-2.5">
                    <button className="flex-1 bg-[#4F46E5] text-white py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 pointer-events-none" tabIndex={-1} aria-hidden="true">
                      <Play className="w-3 h-3" /> Call Next
                    </button>
                    <button className="flex-1 border border-gray-200 text-[#6B7280] py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 pointer-events-none" tabIndex={-1} aria-hidden="true">
                      <Plus className="w-3 h-3" /> Add
                    </button>
                  </div>
                </div>

                {/* Prescription panel */}
                <div className="p-6">
                  <div className="flex items-center justify-between mb-5">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.15em]">Prescription</p>
                    <span className="text-[10px] bg-green-50 text-green-700 font-bold px-2.5 py-1 rounded-full border border-green-100">
                      Priya Sharma
                    </span>
                  </div>

                  <div className="bg-gray-50 rounded-xl p-3.5 mb-3.5 border border-gray-100">
                    <p className="text-[9px] text-gray-400 uppercase tracking-widest mb-1.5 font-semibold">Clinical Notes</p>
                    <p className="text-xs text-[#6B7280] leading-relaxed">Viral fever, mild cough. No allergies reported.</p>
                  </div>

                  <div className="space-y-2 mb-4">
                    {meds.map(m => (
                      <div key={m.name} className="bg-gray-50 rounded-xl px-3.5 py-3 border border-gray-100 queue-row-hover cursor-default">
                        <p className="text-xs font-semibold text-[#111827]">{m.name}</p>
                        <p className="text-[10px] text-gray-400 mt-0.5">{m.freq} &middot; {m.dur}</p>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between bg-indigo-50 rounded-xl px-3.5 py-3 border border-indigo-100/80 mb-4">
                    <div>
                      <p className="text-[9px] text-[#4F46E5] font-bold uppercase tracking-widest">Follow-up</p>
                      <p className="text-xs font-bold text-[#4F46E5] mt-0.5">In 7 days — reminder set</p>
                    </div>
                    <Bell className="w-4 h-4 text-[#4F46E5]/60" aria-hidden="true" />
                  </div>

                  <button
                    className="w-full bg-[#4F46E5] text-white py-2.5 rounded-xl text-xs font-bold pointer-events-none"
                    tabIndex={-1}
                    aria-hidden="true"
                  >
                    Save Prescription
                  </button>
                </div>

              </div>
            </div>

            {/* Mobile chips */}
            <div className="md:hidden flex flex-wrap gap-2 mt-6 justify-center">
              {chips.map(c => {
                const Icon = c.icon
                return (
                  <span
                    key={c.label}
                    className="flex items-center gap-1.5 bg-white border border-gray-200 text-[#111827] text-xs font-semibold px-3 py-1.5 rounded-full shadow-sm"
                  >
                    <Icon className="w-3 h-3 text-[#4F46E5]" aria-hidden="true" />
                    {c.label}
                  </span>
                )
              })}
            </div>

          </div>
        </div>

      </div>
    </section>
  )
}
