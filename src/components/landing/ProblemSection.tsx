const problems = [
  {
    number: '01',
    title: 'Patients waiting without order.',
    body: 'Names called out loud. Nobody knows who\'s next. Overwhelmed before 10 AM.',
  },
  {
    number: '02',
    title: 'Paper records get lost.',
    body: 'Files disappear. No history. Every visit starts from zero.',
  },
  {
    number: '03',
    title: 'Follow-ups never happen.',
    body: 'Patients forget. No reminder sent. That patient went elsewhere.',
  },
]

export default function ProblemSection() {
  return (
    <section className="bg-[#0B0F1A] relative overflow-hidden">
      {/* Ambient glow — top, breathing */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[350px] bg-indigo-900/25 rounded-full blur-[120px] pointer-events-none animate-glow-breathe"
        aria-hidden="true"
      />
      {/* Secondary glow — bottom right for depth */}
      <div
        className="absolute bottom-0 right-0 w-[400px] h-[300px] bg-violet-900/10 rounded-full blur-[100px] pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative max-w-6xl mx-auto px-4 md:px-8 py-24 md:py-32">

        {/* Header — left-aligned, editorial */}
        <div className="mb-20">
          <p className="text-indigo-400 text-xs font-semibold uppercase tracking-[0.2em] mb-5">
            The reality
          </p>
          <h2 className="text-4xl md:text-5xl font-bold text-white leading-[1.05] tracking-tight max-w-lg">
            Every clinic faces this daily.
          </h2>
        </div>

        {/* Problems — editorial rows with hover depth */}
        <div className="divide-y divide-white/[0.06]">
          {problems.map((p) => (
            <div
              key={p.number}
              className="group grid grid-cols-1 md:grid-cols-[72px_1fr_1.2fr] gap-4 md:gap-16 py-10 md:py-12 cursor-default transition-all duration-300 hover:bg-white/[0.02] rounded-xl px-2 -mx-2"
            >
              {/* Index */}
              <span className="text-xs font-mono text-white/20 tracking-[0.2em] pt-1 group-hover:text-indigo-400 transition-colors duration-300">
                {p.number}
              </span>

              {/* Title */}
              <h3 className="text-xl md:text-2xl font-semibold text-white/80 leading-snug group-hover:text-white transition-colors duration-300">
                {p.title}
              </h3>

              {/* Body — tighter copy */}
              <p className="text-[#4B5563] text-sm leading-relaxed group-hover:text-gray-400 transition-colors duration-300 max-w-sm">
                {p.body}
              </p>
            </div>
          ))}
        </div>

        {/* Closing line — more contrast */}
        <p className="text-white/15 text-sm mt-16 text-center tracking-widest uppercase">
          You did not start a clinic to manage chaos.
        </p>

      </div>
    </section>
  )
}
