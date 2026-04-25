import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import CTASection from '../CTASection'

describe('CTASection', () => {
  it('renders "Start Today — It\'s Free" button', () => {
    render(<CTASection />)
    expect(screen.getByText("Start Today — It's Free")).toBeInTheDocument()
  })

  it('renders pricing hint "Starting at ₹499/month"', () => {
    render(<CTASection />)
    expect(screen.getByText(/Starting at ₹499\/month/)).toBeInTheDocument()
  })

  it('CTA button has a non-empty href attribute', () => {
    render(<CTASection />)
    const ctaButton = screen.getByText("Start Today — It's Free")
    expect(ctaButton).toHaveAttribute('href')
    expect(ctaButton.getAttribute('href')).not.toBe('')
  })
})
