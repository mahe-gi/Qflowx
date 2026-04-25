const steps = [
  {
    number: '01',
    title: 'Add patient',
    detail: 'Token generated instantly',
    description: 'Type the name. Token assigned in 5 seconds. Patient joins the queue.',
  },
  {
    number: '02',
    title: 'Call next',
    detail: 'Doctor sees who is next',
    description: 'One tap. Queue moves forward. No confusion at the front desk.',
  },
  {
    number: '03',
    title: 'Complete visit',
    detail: 'Prescription + follow-up done',
    description: 'Write prescription. Set follow-up. Done in under 30 seconds.',
  },
]

export default function HowItWorksSection() {
  return (
    <section id="how-it-works" className="bg-white relative overflow-hidden">
      {/* Subtle background texture */}
      <div
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_#EEF2FF_0%,_transparent_60%)] pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative max-w-6xl mx-auto px-4 md:px-8 py-24 md:py-32">

        {/* Header */}
        <div className="text-center mb-20">
          <p className="text-[#4F46E5] text-xs font-semibold uppercase tracking-[0.2em] mb-5">
            Simple by design
          </p>
          <h2 className="text-4xl md:text-5xl font-bold text-[#111827] leading-[1.05] tracking-tight">
            Get started in minutes.
          </h2>
          <p className="text-[#6B7280] text-base mt-4 max-w-xs mx-auto">
            No training needed. Works from day one.
          </p>
        </div>

        {/* Steps — slightly uneven spacing for non-template feel */}
        <div className="relative grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-10">
          {/* Connector line — desktop */}
          <div
            className="hidden md:block absolute top-8 left-[calc(16.67%+40px)] right-[calc(16.67%+40px)] h-px bg-gradient-to-r from-transparent via-indigo-200 to-transparent"
            aria-hidden="true"
          />

          {steps.map((step, i) => (
            <div
              key={step.number}
              className="flex flex-col items-center text-center group cursor-default"
            >
              {/* Number — hover lifts */}
              <div
                className={`relative z-10 w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-extrabold mb-6 transition-all duration-300 ${
                  i === 0
                    ? 'bg-[#4F46E5] text-white shadow-xl shadow-indigo-300/40 group-hover:shadow-2xl group-hover:shadow-indigo-300/50 group-hover:-translate-y-1'
                    : 'bg-white text-[#4F46E5] border-2 border-indigo-100 shadow-md shadow-gray-100 group-hover:border-indigo-300 group-hover:-translate-y-1'
                }`}
              >
                {step.number}
              </div>

              {/* Detail tag */}
              <span className="text-[10px] font-bold text-[#4F46E5] uppercase tracking-[0.15em] mb-2 opacity-70 group-hover:opacity-100 transition-opacity duration-200">
                {step.detail}
              </span>

              <h3 className="text-[#111827] font-bold text-lg mb-2 leading-snug group-hover:text-[#4F46E5] transition-colors duration-200">
                {step.title}
              </h3>
              <p className="text-[#6B7280] text-sm leading-relaxed max-w-[180px]">
                {step.description}
              </p>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="text-center mt-16">
          <a
            href="/signup"
            className="btn-press inline-flex items-center justify-center bg-[#4F46E5] text-white px-8 py-4 rounded-xl font-bold text-sm hover:bg-[#6366F1] transition-all duration-200 shadow-xl shadow-indigo-300/30 hover:shadow-2xl hover:shadow-indigo-300/40 hover:-translate-y-0.5"
          >
            Start free — 14 days
          </a>
          <p className="text-xs text-[#9CA3AF] mt-3">
            No credit card. No setup. Cancel anytime.
          </p>
        </div>

      </div>
    </section>
  )
}
