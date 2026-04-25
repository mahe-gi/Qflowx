# Implementation Plan: Qflowx Landing Page

## Overview

Build a standalone React + Vite + TypeScript marketing landing page for Qflowx. The page is composed of 7 components assembled in `LandingPage.tsx`. No external CSS files, no animation libraries, no scroll animations — Tailwind utilities only.

**Sections built**: Navbar, HeroSection, ProblemSection, SolutionSection, HowItWorksSection, PricingSection, Footer

**Deliberately not built**: FeaturesSection, SocialProofSection, TestimonialsSection, CTASection (standalone), ContactSection (standalone), useScrollAnimation hook

## Tasks

- [x] 1. Project setup
  - Scaffold Vite + React + TypeScript project
  - Install and configure Tailwind CSS v3
  - Install `lucide-react` as a dependency
  - Install `react-router-dom` as a dependency
  - Verify `npm run build` exits cleanly
  - _Requirements: 1.3, 1.4, 1.5_

- [x] 2. Navbar component
  - Create `src/components/landing/Navbar.tsx`
  - Apply `sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-gray-200/50`
  - Render `QflowxLogo` (light variant) on the left wrapped in `<Link to="/">`
  - Render desktop nav links: Product (`#product`), How it works (`#how-it-works`), Pricing (`#pricing`)
  - Render desktop CTAs: "Book demo" ghost link (`#contact`) + "Start free" indigo button (`/signup`)
  - Render mobile hamburger toggle using Lucide `Menu`/`X` icons with `aria-label` reflecting open/closed state
  - Implement mobile dropdown with same links + CTAs; each link calls `setOpen(false)` on click
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

- [x] 3. HeroSection component
  - Create `src/components/landing/HeroSection.tsx`
  - Render two ambient glow blobs (indigo-100/50 top-left, indigo-50/60 bottom-right) with `blur-[120px]`/`blur-[100px]`
  - Render badge: "Clinic management, simplified" with indigo dot
  - Render H1: "Run your clinic without chaos." with "without chaos." in `text-[#4F46E5]`
  - Render subheadline and trust line "No credit card required. Cancel anytime."
  - Render CTAs: "Start free — 14 days" (`/signup`, `ArrowRight` icon) + "Book a demo" (`#contact`)
  - Render product UI mock: window chrome, stats row (Now Serving: 12, Waiting: 4), 4 queue rows (tokens 12–15), Call Next + Add Patient buttons (all `pointer-events-none aria-hidden`)
  - Apply `rotate-[0.8deg] hover:rotate-0 transition-transform duration-500` to UI mock card
  - Render two floating chips on desktop (`hidden lg:flex`): "Queue updates live" (green dot) + "Token in 5 seconds" (indigo dot)
  - Use `lg:grid-cols-2` for desktop two-column layout
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9, 5.10_

- [x] 4. ProblemSection component
  - Create `src/components/landing/ProblemSection.tsx`
  - Apply `bg-[#0B0F1A]` with `bg-indigo-900/20 blur-[100px]` ambient glow at top
  - Render left-aligned label "The reality" (`text-indigo-400 uppercase tracking-[0.2em]`) and H2 "Every clinic faces this daily." in white
  - Render 3 problems in `divide-y divide-white/[0.06]` container with `grid-cols-[72px_1fr_1.2fr]` on desktop
  - Each row: monospace number (white/20 → indigo-400 on group-hover), title (white/90 → white on hover), body (gray-500 → gray-400 on hover)
  - Render closing line "You did not start a clinic to manage chaos." centered in `text-white/20`
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_

- [x] 5. SolutionSection component
  - Create `src/components/landing/SolutionSection.tsx` with `id="product"`
  - Apply `bg-[#EEF2FF]/40` with central `bg-indigo-100/60 blur-[120px]` glow and inner `bg-indigo-200/30 blur-[80px]` glow behind card
  - Render centered header: label "The product", H2 "One system. Complete control.", subheading "Everything your clinic needs. Nothing it doesn't."
  - Render Product_Window (`max-w-3xl bg-white rounded-2xl shadow-2xl border border-gray-200/60`) with macOS chrome + "Qflowx — Front Desk" + "Live" indicator
  - Render left queue panel: serving/waiting stats, 3 queue rows (token 12 serving, 13–14 waiting), Call Next + Add buttons (`pointer-events-none`)
  - Render right prescription panel: clinical notes, 2 medicine rows (Paracetamol 500mg, Cetirizine 10mg), follow-up indicator, Save Prescription button (`pointer-events-none`)
  - Render 4 floating Annotation_Chips on desktop (`hidden md:flex absolute`): "Call next instantly" (filled indigo), "Prescription in 30 seconds", "Auto WhatsApp reminder", "Full patient history"
  - Render mobile chip pill row (`md:hidden`) below card
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7_

- [x] 6. HowItWorksSection component
  - Create `src/components/landing/HowItWorksSection.tsx` with `id="how-it-works"`
  - Apply `bg-white` with `bg-[radial-gradient(ellipse_at_top,_#EEF2FF_0%,_transparent_60%)]` background texture
  - Render centered header: label "Simple by design", H2 "Get started in minutes.", subheading "No training needed. Works from day one."
  - Render exactly 3 steps in `grid-cols-1 md:grid-cols-3`: Add patient (01), Call next (02), Complete visit (03)
  - Each step: detail tag above title, number square (01 = filled indigo with shadow, 02–03 = outlined), title, description
  - Render desktop gradient connector line between steps
  - Render "Start free — 14 days" CTA → `/signup` with `shadow-xl shadow-indigo-300/30`
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7_

- [x] 7. PricingSection component
  - Create `src/components/landing/PricingSection.tsx` with `id="pricing"`
  - Apply `bg-[#0B0F1A]` with `bg-indigo-900/25 blur-[120px]` ambient glow
  - Render centered header: label "Pricing", H2 "One simple plan. No surprises."
  - Render two-column layout (`grid-cols-1 md:grid-cols-2 max-w-4xl`):
    - Pricing card: indigo trial banner, ₹499/month price, 7 feature checkmarks, "Start free — 14 days" CTA → `/signup`
    - Demo card (`id="contact"`, glassmorphism): heading "Book a free demo." + `ContactForm`
  - Implement `ContactForm` with Name, Phone, Clinic Name fields; dark input styles; "Book free demo" white submit button
  - Implement loading state ("Sending…") and submitted state (green checkmark + "We'll call you soon")
  - Render 4 reassurance chips below grid: "No setup cost", "No credit card for trial", "Cancel anytime", "WhatsApp support"
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8, 9.9_

- [x] 8. Footer component
  - Create `src/components/landing/Footer.tsx`
  - Apply `bg-[#0B0F1A] border-t border-white/[0.06]`
  - Render `QflowxLogo` (dark variant, `size="sm"`) + tagline "Run your clinic without chaos" (`text-xs text-white/20`)
  - Render nav links: Product, How it works, Pricing, Contact (anchor links) + Login (`<Link to="/login">`)
  - Render copyright "© 2026 Qflowx" (`text-xs text-white/15`)
  - Use `flex flex-col md:flex-row items-center justify-between gap-6` layout
  - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_

- [x] 9. LandingPage.tsx composition
  - Create `src/pages/LandingPage.tsx`
  - Import and render: Navbar, HeroSection, ProblemSection, SolutionSection, HowItWorksSection, PricingSection, Footer
  - Wrap sections in `<main>`, root container: `<div className="bg-white text-[#111827] overflow-x-hidden antialiased">`
  - Wire `LandingPage` as the landing route in the app router
  - _Requirements: 1.1, 1.2, 1.6_

- [x] 10. Accessibility pass
  - Add `aria-hidden="true"` to all decorative Lucide icons across all components
  - Add `tabIndex={-1}` and `aria-hidden="true"` to all interactive-looking but decorative UI mock buttons
  - Verify Navbar hamburger button has `aria-label` reflecting open/closed state
  - Verify all `<a>` elements have visible text content
  - Verify semantic HTML: `<header>`, `<main>`, `<section>`, `<footer>`, `<nav>` used appropriately
  - Verify contact form inputs have associated `<label>` elements
  - _Requirements: 4.5, 5.6_

- [x] 11. Responsive layout verification
  - Verify single-column layout at 320px for all sections
  - Verify two-column / multi-column layouts at 768px and 1280px
  - Verify Navbar hamburger menu opens and closes correctly on mobile
  - Verify SolutionSection chips collapse to pill row on mobile
  - Verify no text overflow or broken grid layouts
  - _Requirements: 2.1, 2.2, 2.3, 2.4_

- [x] 12. Final build verification
  - Verify `npm run build` exits cleanly with no TypeScript or Tailwind errors
  - Verify all section anchor IDs are present: `#product`, `#how-it-works`, `#pricing`, `#contact`
  - Verify `/signup` and `/login` routes are wired in the app router

## Notes

- No scroll animations — `useScrollAnimation` hook was not implemented
- No FeaturesSection, SocialProofSection, TestimonialsSection, or standalone CTASection
- ContactSection is embedded inside PricingSection (id="contact" on the demo card)
- All section content is static; no API calls are made from the landing page
- The contact form uses a simulated async delay; real API integration is a future task
- Footer copyright is hardcoded to "© 2026 Qflowx"
- Primary accent `#4F46E5`, hover `#6366F1` — used consistently throughout
