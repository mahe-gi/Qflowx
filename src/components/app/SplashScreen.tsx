import { useEffect, useState } from 'react'
import logo from '../../assets/logo.png'

interface Props {
  /** Duration in ms before the splash fades out. Default 900ms. */
  duration?: number
  onDone: () => void
}

export default function SplashScreen({ duration = 900, onDone }: Props) {
  const [fading, setFading] = useState(false)

  useEffect(() => {
    // Start fade-out slightly before calling onDone so the transition is smooth
    const fadeTimer = setTimeout(() => setFading(true), duration - 250)
    const doneTimer = setTimeout(onDone, duration)
    return () => {
      clearTimeout(fadeTimer)
      clearTimeout(doneTimer)
    }
  }, [duration, onDone])

  return (
    <div
      className={`fixed inset-0 z-[200] flex flex-col items-center justify-center bg-white transition-opacity duration-300 ${
        fading ? 'opacity-0' : 'opacity-100'
      }`}
      aria-hidden="true"
    >
      {/* Logo mark */}
      <div className="animate-splash-pop">
        <img
          src={logo}
          alt="Qflowx"
          className="h-16 w-16 object-contain rounded-2xl shadow-lg"
          draggable={false}
        />
      </div>

      {/* Wordmark */}
      <p className="mt-4 text-xl font-bold text-gray-900 tracking-tight animate-splash-fade">
        Qflowx
      </p>

      {/* Subtle tagline */}
      <p className="mt-1 text-xs text-gray-400 animate-splash-fade">
        Run your clinic without chaos
      </p>
    </div>
  )
}
