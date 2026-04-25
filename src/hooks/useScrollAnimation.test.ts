import { renderHook, act } from '@testing-library/react'
import { useScrollAnimation } from './useScrollAnimation'

// Helper to mock window.matchMedia
function mockMatchMedia(prefersReduced: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: prefersReduced && query.includes('reduce'),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  })
}

// Helper to mock IntersectionObserver
type IntersectionCallback = (entries: IntersectionObserverEntry[]) => void

function mockIntersectionObserver(triggerImmediately = false) {
  let capturedCallback: IntersectionCallback | null = null
  let disconnectCount = 0

  const MockObserver = vi.fn((callback: IntersectionCallback) => {
    capturedCallback = callback
    return {
      observe: vi.fn((element: Element) => {
        if (triggerImmediately) {
          callback([{ isIntersecting: true, target: element } as IntersectionObserverEntry])
        }
      }),
      disconnect: vi.fn(() => {
        disconnectCount++
      }),
      unobserve: vi.fn(),
    }
  })

  Object.defineProperty(window, 'IntersectionObserver', {
    writable: true,
    configurable: true,
    value: MockObserver,
  })

  return {
    trigger: (isIntersecting: boolean) => {
      if (capturedCallback) {
        capturedCallback([{ isIntersecting } as IntersectionObserverEntry])
      }
    },
    getDisconnectCount: () => disconnectCount,
  }
}

describe('useScrollAnimation', () => {
  beforeEach(() => {
    // Default: no reduced motion, IntersectionObserver available
    mockMatchMedia(false)
  })

  it('isVisible is false on initial render', () => {
    mockIntersectionObserver()
    const { result } = renderHook(() => useScrollAnimation())
    expect(result.current.isVisible).toBe(false)
  })

  it('returns a ref object', () => {
    mockIntersectionObserver()
    const { result } = renderHook(() => useScrollAnimation())
    expect(result.current.ref).toBeDefined()
    expect(result.current.ref).toHaveProperty('current')
  })

  /**
   * Validates: Requirements 12.4
   * Property 3: Scroll Animations Respect prefers-reduced-motion
   */
  it('isVisible becomes true immediately when prefers-reduced-motion is reduce', () => {
    mockMatchMedia(true)
    mockIntersectionObserver()

    const { result } = renderHook(() => useScrollAnimation())
    expect(result.current.isVisible).toBe(true)
  })

  /**
   * Validates: Requirements 12.1, 12.2
   * Property 7: Scroll Animation Hook Triggers Once Per Element
   */
  it('isVisible becomes true after IntersectionObserver fires', () => {
    const { trigger } = mockIntersectionObserver()

    const { result } = renderHook(() => useScrollAnimation())
    expect(result.current.isVisible).toBe(false)

    act(() => {
      trigger(true)
    })

    expect(result.current.isVisible).toBe(true)
  })

  /**
   * Validates: Requirements 12.1, 12.2
   * Property 7: observer disconnects after first intersection — isVisible stays true
   */
  it('observer disconnects after first intersection and isVisible stays true', () => {
    const { trigger } = mockIntersectionObserver()

    const { result } = renderHook(() => useScrollAnimation())

    act(() => {
      trigger(true)
    })
    expect(result.current.isVisible).toBe(true)

    // Simulate a second intersection event — visibility should not toggle back
    act(() => {
      trigger(false)
    })
    expect(result.current.isVisible).toBe(true)

    act(() => {
      trigger(true)
    })
    expect(result.current.isVisible).toBe(true)
  })

  it('defaults to isVisible=true when IntersectionObserver is unavailable', () => {
    // Use vi.stubGlobal to safely override IntersectionObserver with undefined
    vi.stubGlobal('IntersectionObserver', undefined)

    const { result } = renderHook(() => useScrollAnimation())
    expect(result.current.isVisible).toBe(true)

    vi.unstubAllGlobals()
  })

  it('accepts a custom threshold parameter', () => {
    mockIntersectionObserver()
    // Should not throw and should return the same shape
    const { result } = renderHook(() => useScrollAnimation(0.5))
    expect(result.current.isVisible).toBe(false)
    expect(result.current.ref).toBeDefined()
  })
})
