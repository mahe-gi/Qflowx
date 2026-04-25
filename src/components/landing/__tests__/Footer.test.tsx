import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import Footer from '../Footer'

describe('Footer', () => {
  it('renders Qflowx logo image', () => {
    render(<MemoryRouter><Footer /></MemoryRouter>)
    expect(screen.getByAltText('Qflowx')).toBeInTheDocument()
  })

  it('renders tagline', () => {
    render(<MemoryRouter><Footer /></MemoryRouter>)
    expect(screen.getByText('Run your clinic without chaos')).toBeInTheDocument()
  })

  it('renders copyright notice', () => {
    render(<MemoryRouter><Footer /></MemoryRouter>)
    expect(screen.getByText(/2026 Qflowx\. All rights reserved\./)).toBeInTheDocument()
  })

  it('renders navigation links', () => {
    render(<MemoryRouter><Footer /></MemoryRouter>)
    expect(screen.getByText('Features')).toBeInTheDocument()
    expect(screen.getByText('Pricing')).toBeInTheDocument()
    expect(screen.getByText('Contact')).toBeInTheDocument()
  })
})
