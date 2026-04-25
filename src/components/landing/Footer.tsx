import { Link } from 'react-router-dom'
import QflowxLogo from '../app/QflowxLogo'

export default function Footer() {
  return (
    <footer className="bg-[#0B0F1A] border-t border-white/[0.06]">
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-10 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex flex-col items-center md:items-start gap-1.5">
          <Link to="/" aria-label="Qflowx home">
            <QflowxLogo size="sm" dark />
          </Link>
          <span className="text-xs text-white/20">Run your clinic without chaos</span>
        </div>

        <nav className="flex flex-wrap justify-center gap-6 text-sm" aria-label="Footer navigation">
          {[
            { href: '#product',      label: 'Product' },
            { href: '#how-it-works', label: 'How it works' },
            { href: '#pricing',      label: 'Pricing' },
            { href: '#contact',      label: 'Contact' },
          ].map(l => (
            <a key={l.href} href={l.href} className="text-white/25 hover:text-white/60 transition-colors duration-200">
              {l.label}
            </a>
          ))}
          <Link to="/login" className="text-white/25 hover:text-white/60 transition-colors duration-200">
            Login
          </Link>
        </nav>

        <p className="text-xs text-white/15">© 2026 Qflowx</p>
      </div>
    </footer>
  )
}
