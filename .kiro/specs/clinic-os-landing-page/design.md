# Design Document: Qflowx Landing Page

## Overview

The Qflowx landing page is a standalone React + Vite + TypeScript marketing site for a SaaS clinic management product targeting small clinics in India. Its sole purpose is to communicate the product's value proposition and convert visitors into sign-ups or demo bookings.

**Design philosophy**: Clean, minimal, editorial. Dark sections (`#0B0F1A`) alternate with light sections (white, soft indigo tint) to create visual rhythm. No scroll animations, no external animation libraries. Mobile-first is non-negotiable.

**Key constraints**:
- Tailwind CSS only — no external CSS files
- Lucide React only — no other icon libraries
- No external animation libraries — Tailwind utilities only
- No scroll animations (Intersection Observer hook was removed from final implementation)
- React Router DOM for internal navigation (Login link)

---

## Architecture

### Component File Structure

```
src/
├── pages/
│   └── LandingPage.tsx          ← composes all sections in order
├── components/landing/
│   ├── Navbar.tsx
│   ├── HeroSection.tsx
│   ├── ProblemSection.tsx
│   ├── SolutionSection.tsx      ← product showcase (id="product")
│   ├── HowItWorksSection.tsx    ← (id="how-it-works")
│   ├── PricingSection.tsx       ← pricing + contact form (id="pricing", id="contact")
│   └── Footer.tsx
└── components/app/
    └── QflowxLogo.tsx           ← shared logo component used in Navbar and Footer
```

**Removed from original spec** (not built):
- `FeaturesSection.tsx` — removed entirely
- `SocialProofSection.tsx` — removed entirely
- `TestimonialsSection.tsx` — removed entirely
- `CTASection.tsx` — merged into PricingSection
- `ContactSection.tsx` — merged into PricingSection
- `hooks/useScrollAnimation.ts` — removed; no scroll animations in final implementation
- `types/landing.ts` — not created; types are co-located with components

### Component Composition

`LandingPage.tsx` is the single entry point:

```tsx
export default function LandingPage() {
  return (
    <div className="bg-white text-[#111827] overflow-x-hidden antialiased">
      <Navbar />
      <main>
        <HeroSection />
        <ProblemSection />
        <SolutionSection />
        <HowItWorksSection />
        <PricingSection />
      </main>
      <Footer />
    </div>
  )
}
```

---

## Design System

### Color Palette

| Token | Value | Usage |
|---|---|---|
| Primary accent | `#4F46E5` | Primary buttons, highlights, active states |
| Accent hover | `#6366F1` | Primary button hover |
| Background light | `#EEF2FF` | Solution section background tint |
| Dark background | `#0B0F1A` | Problem section, Pricing section, Footer |
| Text primary | `#111827` | Headings, strong text |
| Text secondary | `#6B7280` | Body copy, subtext |
| White | `#FFFFFF` | Light section backgrounds, card backgrounds |

### Typography

| Scale | Tailwind Class | Usage |
|---|---|---|
| H1 | `text-5xl md:text-6xl font-bold leading-[1.05] tracking-tight` | Hero headline |
| H2 | `text-4xl md:text-5xl font-bold leading-[1.05] tracking-tight` | Section headings |
| Body | `text-base text-[#6B7280] leading-relaxed` | Descriptions, body copy |
| Label | `text-xs uppercase tracking-[0.2em] font-semibold` | Section labels above headings |
| Caption | `text-[10px] font-bold uppercase tracking-[0.15em]` | UI mock labels, detail tags |

### Spacing

| Context | Value |
|---|---|
| Section vertical padding | `py-24 md:py-32` |
| Section horizontal padding | `px-4 md:px-8` |
| Max content width | `max-w-6xl mx-auto` |

---

## Components

### Navbar (`src/components/landing/Navbar.tsx`)

**Layout**: `sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-gray-200/50`

**Content**:
- Left: `QflowxLogo` component (light variant) wrapped in `<Link to="/">`
- Center (desktop): three nav links — Product (`#product`), How it works (`#how-it-works`), Pricing (`#pricing`)
- Right (desktop): "Book demo" ghost link (`#contact`) + "Start free" indigo button (`/signup`)
- Mobile: hamburger toggle (`Menu`/`X` Lucide icons) with full-width dropdown

**Mobile dropdown**: `bg-white px-4 py-5` with same nav links + Book demo + Start free buttons. Each link calls `setOpen(false)` on click.

**Hamburger button**: `aria-label={open ? 'Close menu' : 'Open menu'}`

---

### HeroSection (`src/components/landing/HeroSection.tsx`)

**Layout**: Two-column `lg:grid-cols-2` — copy left, product UI right. Single column below `lg:`.

**Background**: `bg-white` with two ambient glow blobs:
- Top-left: `w-[700px] h-[700px] bg-indigo-100/50 blur-[120px]`
- Bottom-right: `w-[500px] h-[500px] bg-indigo-50/60 blur-[100px]`

**Copy (left column)**:
- Badge: `bg-indigo-50 border border-indigo-200/60 text-[#4F46E5]` pill — "Clinic management, simplified" with indigo dot
- H1: "Run your clinic" + `<br/>` + `<span className="text-[#4F46E5]">without chaos.</span>`
- Subheadline: "Manage patients, prescriptions, and follow-ups — all in one simple system. No training. No setup. Works from day one."
- CTAs: "Start free — 14 days" (`/signup`, indigo, `ArrowRight` icon, `shadow-lg shadow-indigo-300/40`) + "Book a demo" (`#contact`, white border)
- Trust line: "No credit card required. Cancel anytime." — `text-xs text-[#6B7280]`

**Product UI (right column)**:
- Card: `rotate-[0.8deg] hover:rotate-0 transition-transform duration-500`
- Window chrome: macOS traffic light dots (red/amber/green) + "Front Desk — Qflowx" label + green "Live" indicator
- Stats row: "Now Serving: 12" (dark) | "Waiting: 4" (indigo)
- Queue rows: 4 rows (tokens 12–15, names: Priya Sharma, Ravi Kumar, Meena Iyer, Arjun Patel). Token 12 = serving (indigo bg), rest = waiting (gray bg)
- Action buttons: "Call Next" (indigo, `Play` icon) + "Add Patient" (border, `Plus` icon) — both `pointer-events-none tabIndex={-1} aria-hidden="true"`

**Floating chips (desktop only, `hidden lg:flex`)**:
- Top-right: green dot + "Queue updates live"
- Bottom-left: indigo dot + "Token in 5 seconds"

---

### ProblemSection (`src/components/landing/ProblemSection.tsx`)

**Layout**: `bg-[#0B0F1A]` with `bg-indigo-900/20 blur-[100px]` ambient glow at top.

**Header**: Left-aligned. Label: `text-indigo-400 text-xs font-semibold uppercase tracking-[0.2em]` — "The reality". H2: `text-4xl md:text-5xl font-bold text-white` — "Every clinic faces this daily."

**Problems**: `divide-y divide-white/[0.06]` container. Each row: `grid-cols-1 md:grid-cols-[72px_1fr_1.2fr] gap-4 md:gap-16 py-10 md:py-12`

| # | Title | Body |
|---|---|---|
| 01 | Patients waiting without order. | Names are called out loud. Nobody knows who is next. Your receptionist is overwhelmed before 10 AM. |
| 02 | Paper records get lost. | Files disappear. No history. No tracking. Every visit starts from zero. |
| 03 | Follow-ups never happen. | Patients forget. Clinics lose repeat visits. No reminder was sent. That patient went elsewhere. |

Row number: `text-xs font-mono text-white/20 group-hover:text-indigo-400 transition-colors duration-300`
Title: `text-xl md:text-2xl font-semibold text-white/90 group-hover:text-white`
Body: `text-[#6B7280] text-sm group-hover:text-gray-400`

**Closing line**: `text-white/20 text-sm mt-16 text-center` — "You did not start a clinic to manage chaos."

---

### SolutionSection (`src/components/landing/SolutionSection.tsx`)

**id**: `product`

**Layout**: `bg-[#EEF2FF]/40` with central `bg-indigo-100/60 blur-[120px]` glow and inner `bg-indigo-200/30 blur-[80px]` glow behind card.

**Header**: Centered. Label: "The product". H2: "One system. Complete control." Subheading: "Everything your clinic needs. Nothing it doesn't."

**Product_Window**: `max-w-3xl`, `bg-white rounded-2xl shadow-2xl shadow-indigo-200/20 border border-gray-200/60`

Window chrome: macOS dots + "Qflowx — Front Desk" + green "Live" indicator

**Left panel (Queue)**:
- Stats: "Serving: 12" (dark) | "Waiting: 4" (indigo)
- 3 rows: token 12 Priya Sharma (serving, indigo bg), token 13 Ravi Kumar (waiting), token 14 Meena Iyer (waiting)
- Buttons: "Call Next" (indigo, `Play`) + "Add" (border, `Plus`) — `pointer-events-none`

**Right panel (Prescription)**:
- Header: "Prescription" label + "Priya Sharma" green badge
- Clinical notes box: "Viral fever, mild cough. No allergies reported."
- 2 medicines: Paracetamol 500mg (1-0-1, 5 days), Cetirizine 10mg (0-0-1, 3 days)
- Follow-up indicator: `bg-indigo-50 border-indigo-100` — "In 7 days — reminder set" with `Bell` icon
- "Save Prescription" button (indigo, `pointer-events-none`)

**Floating Annotation_Chips** (desktop, `hidden md:flex absolute`):

| Label | Style | Position |
|---|---|---|
| Call next instantly | `bg-[#4F46E5] text-white shadow-lg shadow-indigo-300/40` | `top-6 -left-4 lg:-left-14` |
| Prescription in 30 seconds | `bg-white border border-gray-200/80 shadow-lg` | `top-1/4 -right-4 lg:-right-14` |
| Auto WhatsApp reminder | `bg-white border border-gray-200/80 shadow-lg` | `bottom-1/3 -left-4 lg:-left-16` |
| Full patient history | `bg-white border border-gray-200/80 shadow-lg` | `bottom-6 -right-4 lg:-right-12` |

Icons: `Play`, `FileText`, `Bell`, `Clock`

**Mobile chips** (`md:hidden`): pill row below card — all chips rendered as `bg-white border border-gray-200 rounded-full` with indigo icon.

---

### HowItWorksSection (`src/components/landing/HowItWorksSection.tsx`)

**id**: `how-it-works`

**Layout**: `bg-white` with `bg-[radial-gradient(ellipse_at_top,_#EEF2FF_0%,_transparent_60%)]` background texture.

**Header**: Centered. Label: "Simple by design". H2: "Get started in minutes." Subheading: "No training needed. Works from day one."

**Steps**: `grid-cols-1 md:grid-cols-3 gap-8 md:gap-10`, centered items.

| # | Detail tag | Title | Description |
|---|---|---|---|
| 01 | Token generated instantly | Add patient | Type the name. Token assigned in 5 seconds. Patient joins the queue. |
| 02 | Doctor sees who is next | Call next | One tap. Queue moves forward. No confusion at the front desk. |
| 03 | Prescription + follow-up done | Complete visit | Write prescription. Set follow-up. Done in under 30 seconds. |

Step number square: `w-16 h-16 rounded-2xl text-xl font-extrabold`
- Step 01: `bg-[#4F46E5] text-white shadow-xl shadow-indigo-300/40`
- Steps 02–03: `bg-white text-[#4F46E5] border-2 border-indigo-100 shadow-md`

Detail tag: `text-[10px] font-bold text-[#4F46E5] uppercase tracking-[0.15em]`

**Connector line** (desktop): `hidden md:block absolute top-8 left-[calc(16.67%+40px)] right-[calc(16.67%+40px)] h-px bg-gradient-to-r from-transparent via-indigo-200 to-transparent`

**Bottom CTA**: "Start free — 14 days" → `/signup`, `bg-[#4F46E5] rounded-xl shadow-xl shadow-indigo-300/30`

---

### PricingSection (`src/components/landing/PricingSection.tsx`)

**ids**: `pricing` on `<section>`, `contact` on the demo card

**Layout**: `bg-[#0B0F1A]` with `bg-indigo-900/25 blur-[120px]` ambient glow.

**Header**: Centered. Label: "Pricing". H2: "One simple plan. No surprises." Subheading: "Everything included. No hidden fees. No per-patient charges."

**Two-column layout** (`grid-cols-1 md:grid-cols-2 gap-5 max-w-4xl mx-auto`):

**Pricing card** (`bg-white rounded-2xl shadow-2xl shadow-indigo-900/20`):
- Indigo trial banner: "14-day free trial — no credit card"
- Price: ₹499/month (`text-6xl font-extrabold`)
- 7 features with indigo checkmarks (in `bg-indigo-50 rounded-full border border-indigo-100` containers):
  1. Unlimited patients per day
  2. Live token queue system
  3. Digital prescriptions + PDF
  4. Full patient visit history
  5. Follow-up scheduling
  6. Automatic WhatsApp reminders
  7. All future updates included
- CTA: "Start free — 14 days" → `/signup`, `shadow-lg shadow-indigo-300/30`

**Demo/contact card** (`bg-white/[0.03] border border-white/[0.08] rounded-2xl backdrop-blur-sm`):
- Label: "Prefer a walkthrough?" (indigo-400)
- Heading: "Book a free demo."
- `ContactForm` component (internal):
  - Fields: Name (required), Phone (required, `type="tel"`), Clinic Name (optional)
  - Each field has a Lucide icon (`User`, `Phone`, `Building2`) absolutely positioned left
  - Input style: `bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-600`
  - Submit: "Book free demo" — `bg-white text-[#111827]`
  - Loading state: "Sending…" with `disabled:opacity-60`
  - Submitted state: green checkmark circle + "We'll call you soon" + "Our team will reach out within a few hours."

**Reassurance row** (below grid): 4 chips with `Check` icon — "No setup cost", "No credit card for trial", "Cancel anytime", "WhatsApp support"

---

### Footer (`src/components/landing/Footer.tsx`)

**Layout**: `bg-[#0B0F1A] border-t border-white/[0.06]`

**Content** (`flex flex-col md:flex-row items-center justify-between gap-6`):
- Left: `QflowxLogo` (dark variant, `size="sm"`) + tagline "Run your clinic without chaos" (`text-xs text-white/20`)
- Center: nav links — Product, How it works, Pricing, Contact (all `href` anchors) + Login (`<Link to="/login">`)
- Right: "© 2026 Qflowx" (`text-xs text-white/15`)

Nav link style: `text-white/25 hover:text-white/60 transition-colors duration-200`

---

## Correctness Properties

### Property 1: All Sections Render Without Errors

For any valid render of `LandingPage`, all 7 sections (Navbar, HeroSection, ProblemSection, SolutionSection, HowItWorksSection, PricingSection, Footer) SHALL be present in the rendered output without throwing errors.

**Validates: Requirement 1.1**

---

### Property 2: Responsive Viewport Overflow

For any viewport width of 320px or above (tested at 320px, 768px, 1280px), the rendered `LandingPage` SHALL produce no horizontal overflow — `scrollWidth` SHALL equal `clientWidth` for the document body.

**Validates: Requirements 2.1, 2.2**

---

### Property 3: All CTA Buttons Have Valid Destinations

For any CTA_Button rendered on the page (primary or secondary), the element SHALL have either a non-empty `href` attribute or an `onClick` handler — no CTA_Button SHALL be inert.

**Validates: Requirements 5.4, 8.7, 9.5**

---

### Property 4: No External CSS or Animation Library Imports

For any component file in `src/components/landing/` and `src/pages/`, the file SHALL contain no `import` statements that reference external CSS files (`.css`, `.scss`) or external animation libraries (e.g., `framer-motion`, `gsap`, `animate.css`).

**Validates: Requirements 1.3, 1.5**

---

### Property 5: Contact Form Submission State Transition

For any submission of the Contact_Form with a non-empty name and phone, the form SHALL transition to the submitted state (green checkmark + "We'll call you soon") exactly once and SHALL NOT revert to the form state.

**Validates: Requirement 9.8**

---

### Property 6: Product Window Panels Contain Required Elements

For the Product_Window rendered in SolutionSection, the queue panel SHALL contain serving/waiting stats and at least one queue row, and the prescription panel SHALL contain at least one medicine row and a follow-up indicator.

**Validates: Requirements 7.4, 7.5**

---

## Error Handling

Since this is a static marketing page with minimal interactivity:

1. **Font loading failure**: Falls back to `system-ui, sans-serif` via the Tailwind font stack.
2. **Contact form submission**: The form uses a simulated async delay (`setTimeout 800ms`). No real API call is made — the submitted state is always shown after the delay. A real API integration would need error handling added.
3. **Missing icon imports**: TypeScript compilation catches missing Lucide icon imports at build time.
4. **Broken CTA links**: `/signup` is a real route in the app. `#contact`, `#product`, `#how-it-works`, `#pricing` are anchor links to section IDs on the page.

---

## Testing Strategy

This feature is a static React UI. The majority of acceptance criteria are structural (does the DOM contain the right elements?) or visual (does it look right at a given viewport?).

**Framework**: Vitest + React Testing Library

**Test file locations**: `src/components/landing/__tests__/`

### Key Test Cases

```
LandingPage.test.tsx
  ✓ renders all 7 sections (Property 1)
  ✓ no horizontal overflow at 320px (Property 2)
  ✓ no horizontal overflow at 768px (Property 2)
  ✓ no horizontal overflow at 1280px (Property 2)

HeroSection.test.tsx
  ✓ displays headline "Run your clinic without chaos."
  ✓ displays badge "Clinic management, simplified"
  ✓ renders "Start free — 14 days" primary CTA with href="/signup"
  ✓ renders "Book a demo" secondary CTA with href="#contact"
  ✓ UI mock shows "Now Serving" and "Waiting" stats
  ✓ UI mock has "Call Next" and "Add Patient" buttons
  ✓ primary CTA has non-empty href (Property 3)

ProblemSection.test.tsx
  ✓ renders "Patients waiting without order." pain point
  ✓ renders "Paper records get lost." pain point
  ✓ renders "Follow-ups never happen." pain point
  ✓ renders closing line "You did not start a clinic to manage chaos."

SolutionSection.test.tsx
  ✓ renders "One system. Complete control." heading
  ✓ queue panel shows serving/waiting stats (Property 6)
  ✓ prescription panel shows medicine rows (Property 6)
  ✓ all 4 annotation chip labels are present

HowItWorksSection.test.tsx
  ✓ renders exactly 3 steps
  ✓ step titles: "Add patient", "Call next", "Complete visit"
  ✓ CTA "Start free — 14 days" has href="/signup" (Property 3)

PricingSection.test.tsx
  ✓ renders "One simple plan. No surprises." heading
  ✓ renders ₹499 price
  ✓ renders all 7 feature items
  ✓ "Start free — 14 days" CTA has href="/signup" (Property 3)
  ✓ contact form renders Name, Phone, Clinic Name fields
  ✓ submitting form with name + phone shows "We'll call you soon" (Property 5)

Footer.test.tsx
  ✓ renders Qflowx logo
  ✓ renders Product, How it works, Pricing, Contact, Login links
  ✓ renders "© 2026 Qflowx"
```

### Accessibility Checks

- All decorative Lucide icons have `aria-hidden="true"`
- Navbar hamburger button has `aria-label` reflecting open/closed state
- All interactive UI mock buttons have `tabIndex={-1}` and `aria-hidden="true"` (they are decorative)
- Semantic HTML: `<header>`, `<main>`, `<section>`, `<footer>`, `<nav>` used appropriately
- Color contrast: `#4F46E5` on white passes WCAG AA
- Contact form inputs have associated `<label>` elements
