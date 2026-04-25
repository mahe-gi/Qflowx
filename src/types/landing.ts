import React from 'react'

export interface FeatureCard {
  icon: React.ComponentType<{ className?: string }>
  title: string
  description: string
  speedHint?: string
}

export interface Step {
  number: number
  title: string
  description: string
}

export interface Testimonial {
  quote: string
  author: string
  location: string
}

export interface NavLink {
  label: string
  href: string
}
