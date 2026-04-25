import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import ProblemSection from '../ProblemSection'

describe('ProblemSection', () => {
  it('renders "No More Shouting Patient Names"', () => {
    render(<ProblemSection />)
    expect(screen.getByText('No More Shouting Patient Names')).toBeInTheDocument()
  })

  it('renders "No More Missed Follow-ups"', () => {
    render(<ProblemSection />)
    expect(screen.getByText('No More Missed Follow-ups')).toBeInTheDocument()
  })

  it('renders "No More Paper Registers"', () => {
    render(<ProblemSection />)
    expect(screen.getByText('No More Paper Registers')).toBeInTheDocument()
  })
})
