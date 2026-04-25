// Smoke test to verify the test environment is configured correctly
import { describe, it, expect } from 'vitest'

describe('test environment', () => {
  it('vitest and jsdom are configured', () => {
    expect(typeof window).toBe('object')
    expect(typeof document).toBe('object')
  })

  it('@testing-library/jest-dom matchers are available', () => {
    const el = document.createElement('div')
    el.textContent = 'hello'
    document.body.appendChild(el)
    expect(el).toBeInTheDocument()
    document.body.removeChild(el)
  })
})
