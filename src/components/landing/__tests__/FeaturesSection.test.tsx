import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import FeaturesSection from '../FeaturesSection'

describe('FeaturesSection', () => {
  it('renders exactly 4 feature cards', () => {
    render(<FeaturesSection />)
    const cards = screen.getAllByTestId('feature-card')
    expect(cards).toHaveLength(4)
  })

  it('speed hint "Call next in one tap" is present', () => {
    render(<FeaturesSection />)
    expect(screen.getByText('Call next in one tap')).toBeInTheDocument()
  })

  it('speed hint "Add patient in seconds" is present', () => {
    render(<FeaturesSection />)
    expect(screen.getByText('Add patient in seconds')).toBeInTheDocument()
  })
})
