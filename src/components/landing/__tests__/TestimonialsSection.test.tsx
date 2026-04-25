import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import TestimonialsSection from '../TestimonialsSection'

describe('TestimonialsSection', () => {
  it('renders exactly 2 testimonials', () => {
    render(<TestimonialsSection />)
    // Each testimonial has an author line starting with "—"
    const authorLines = screen.getAllByText(/^—/)
    expect(authorLines).toHaveLength(2)
  })

  it('Dr. Sharma / Delhi testimonial is present', () => {
    render(<TestimonialsSection />)
    expect(screen.getByText(/Dr\. Sharma/)).toBeInTheDocument()
    expect(screen.getByText(/Delhi/)).toBeInTheDocument()
  })

  it('Mumbai Clinic receptionist testimonial is present', () => {
    render(<TestimonialsSection />)
    expect(screen.getByText(/Receptionist/)).toBeInTheDocument()
    expect(screen.getByText(/Mumbai Clinic/)).toBeInTheDocument()
  })
})
