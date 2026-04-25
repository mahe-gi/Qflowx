import { useState } from 'react'
import { Menu, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import QflowxLogo from '../app/QflowxLogo'

export default function Navbar() {
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-50 bg-white/85 backdrop-blur-xl border-b border-gray-200/40 shadow-sm shadow-gray-100/50">
      <div className="max-w-6xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between">
        <Link to="/" aria-label="Qflowx home">
          <QflowxLogo size="sm" />
        </Link>

        <nav className="hidden md:flex items-center gap-8">
          {[
            { href: '#product', label: 'Product' },
            { href: '#how-it-works', label: 'How it works' },
            { href: '#pricing', label: 'Pricing' },
          ].map(l => (
            <a
              key={l.href}
              href={l.href}
              className="text-sm text-gray-500 hover:text-gray-900 transition-colors duration-200"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2">
          <a
            href="#contact"
            className="text-sm text-gray-600 font-medium px-4 py-2 rounded-lg hover:bg-gray-100/80 transition-colors duration-200"
          >
            Book demo
          </a>
          <a
            href="/signup"
            className="btn-press bg-[#4F46E5] text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-[#6366F1] transition-all duration-200 shadow-sm shadow-indigo-200 hover:shadow-md hover:shadow-indigo-300/40 hover:-translate-y-px"
          >
            Start free
          </a>
        </div>

        <button
          className="md:hidden p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen(v => !v)}
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-gray-100 bg-white px-4 py-5 flex flex-col gap-1">
          {[
            { href: '#product', label: 'Product' },
            { href: '#how-it-works', label: 'How it works' },
            { href: '#pricing', label: 'Pricing' },
          ].map(l => (
            <a
              key={l.href}
              href={l.href}
              className="text-sm text-gray-700 px-3 py-2.5 rounded-lg hover:bg-gray-50 transition-colors"
              onClick={() => setOpen(false)}
            >
              {l.label}
            </a>
          ))}
          <div className="pt-3 mt-1 border-t border-gray-100 flex flex-col gap-2">
            <a
              href="#contact"
              className="text-sm text-center text-gray-700 font-medium px-3 py-2.5 rounded-lg hover:bg-gray-50"
              onClick={() => setOpen(false)}
            >
              Book demo
            </a>
            <a
              href="/signup"
              className="bg-[#4F46E5] text-white px-4 py-3 rounded-lg text-sm font-semibold text-center hover:bg-[#6366F1] transition-colors"
              onClick={() => setOpen(false)}
            >
              Start free
            </a>
          </div>
        </div>
      )}
    </header>
  )
}
