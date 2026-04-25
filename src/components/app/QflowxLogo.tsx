import logo from '../../assets/logo.png'

type Size = 'sm' | 'md' | 'lg'

const sizeMap: Record<Size, { img: string; text: string }> = {
  sm:  { img: 'h-12 w-12', text: 'text-base font-bold' },
  md:  { img: 'h-16 w-16', text: 'text-xl font-bold' },
  lg:  { img: 'h-24 w-24', text: 'text-2xl font-bold' },
}

interface Props {
  size?: Size
  /** Hide the text wordmark — logo icon only */
  iconOnly?: boolean
  /** Use white wordmark text — for dark backgrounds */
  dark?: boolean
  className?: string
}

export default function QflowxLogo({
  size = 'sm',
  iconOnly = false,
  dark = false,
  className = '',
}: Props) {
  const { img, text } = sizeMap[size]
  return (
    <span className={`inline-flex items-center gap-2 select-none ${className}`}>
      {/* Padding wrapper keeps logo from touching edges in any context */}
      <span className="shrink-0 p-0.5 rounded-lg">
        <img
          src={logo}
          alt="Qflowx"
          className={`${img} object-contain rounded-md`}
          draggable={false}
        />
      </span>
      {!iconOnly && (
        <span
          className={`${text} tracking-tight leading-none ${
            dark ? 'text-white' : 'text-gray-900'
          }`}
        >
          Qflowx
        </span>
      )}
    </span>
  )
}
