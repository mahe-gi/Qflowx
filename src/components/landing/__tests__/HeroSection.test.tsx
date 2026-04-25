import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import HeroSection from '../HeroSection'

describe('HeroSection', () => {
  it('displays the headline "Run Your Clinic Without Chaos"', () => {
    render(<HeroSection />)
    expect(screen.getByText('Run Your Clinic Without Chaos')).toBeInTheDocument()
  })

  it('displays the micro-line containing "No training. No complex software."', () => {
    render(<HeroSection />)
    expect(
      screen.getByText(/No training\. No complex software\./i)
    ).toBeInTheDocument()
  })

  it('renders the "Start Free in 10 Minutes" primary CTA', () => {
    render(<HeroSection />)
    expect(screen.getByText('Start Free in 10 Minutes')).toBeInTheDocument()
  })

  it('renders the "Book Demo" secondary CTA', () => {
    render(<HeroSection />)
    expect(screen.getByText('Book Demo')).toBeInTheDocument()
  })

  it('UI mock shows "Now Serving" label', () => {
    render(<HeroSection />)
    expect(screen.getByText('Now Serving')).toBeInTheDocument()
  })

  it('UI mock shows value 12 for Now Serving', () => {
    render(<HeroSection />)
    expect(screen.getByText('12')).toBeInTheDocument()
  })

  it('UI mock shows "Waiting" label', () => {
    render(<HeroSection />)
    expect(screen.getByText('Waiting')).toBeInTheDocument()
  })

  it('UI mock shows value 8 for Waiting', () => {
    render(<HeroSection />)
    expect(screen.getByText('8')).toBeInTheDocument()
  })

  it('UI mock has "Call Next" button', () => {
    render(<HeroSection />)
    expect(screen.getByRole('button', { name: /call next/i })).toBeInTheDocument()
  })

  it('UI mock has "Add Patient" button', () => {
    render(<HeroSection />)
    expect(screen.getByRole('button', { name: /add patient/i })).toBeInTheDocument()
  })

  it('primary CTA has a non-empty href attribute', () => {
    render(<HeroSection />)
    const primaryCta = screen.getByText('Start Free in 10 Minutes')
    expect(primaryCta).toHaveAttribute('href')
    expect(primaryCta.getAttribute('href')).not.toBe('')
  })
})
