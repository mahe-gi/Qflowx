# Requirements Document

## Introduction

This feature is a standalone marketing landing page for **Qflowx**, a SaaS clinic management product targeting small clinics in India. The landing page is a separate application from the main Qflowx product. It is built with React, Vite, and Tailwind CSS, following a modern, minimal, mobile-first aesthetic. Its purpose is to communicate the product's value proposition, demonstrate key features, and convert visitors into sign-ups or demo bookings.

## Glossary

- **Landing_Page**: The standalone React application that serves as the marketing website for Qflowx.
- **Navbar**: The sticky top navigation bar containing the Qflowx logo, nav links, and CTA buttons.
- **Hero_Section**: The topmost section of the Landing_Page containing the primary headline, subtext, CTA buttons, and a product UI mock.
- **Problem_Section**: The section that communicates real-world pain points experienced by small clinic staff, rendered on a dark background in an editorial row layout.
- **Solution_Section**: The product showcase section displaying a two-panel product window (queue + prescription) with floating annotation chips.
- **How_It_Works_Section**: The section that explains the three-step patient flow process in numbered sequence.
- **Pricing_Section**: The section containing the pricing card, contact/demo form, and reassurance chips. Also serves as the contact section.
- **Footer**: The bottom section of the Landing_Page containing navigation links and copyright.
- **UI_Mock**: A simplified, static visual representation of the Qflowx front desk screen shown in the Hero_Section.
- **Product_Window**: The large two-panel product window shown in the Solution_Section, displaying the queue panel and prescription panel side by side.
- **CTA_Button**: A clickable button or anchor element that directs the user to a sign-up or demo booking flow.
- **Annotation_Chip**: A small floating label element orbiting the Product_Window or UI_Mock that highlights a key product capability.
- **Contact_Form**: The embedded demo booking form inside the Pricing_Section with Name, Phone, and Clinic Name fields.
- **Lucide_React**: The icon library used for all iconographic elements in the Landing_Page.

---

## Requirements

### Requirement 1: Landing Page Composition

**User Story:** As a developer, I want a single top-level component that composes all sections, so that the Landing_Page is easy to maintain and extend.

#### Acceptance Criteria

1. THE Landing_Page SHALL render the following sections in order: Navbar, Hero_Section, Problem_Section, Solution_Section, How_It_Works_Section, Pricing_Section, and Footer.
2. THE Landing_Page SHALL implement each section as a separate, reusable React component in its own file under `src/components/landing/`.
3. THE Landing_Page SHALL use Tailwind CSS exclusively for all styling, with no external CSS files.
4. THE Landing_Page SHALL use Lucide_React exclusively for all iconographic elements.
5. THE Landing_Page SHALL use no external animation libraries; all transitions SHALL be implemented using Tailwind CSS utility classes.
6. THE Landing_Page SHALL apply `bg-white antialiased` to the root container and wrap all sections in a `<main>` element.

---

### Requirement 2: Responsive Layout

**User Story:** As a clinic staff member browsing on a mobile phone, I want the Landing_Page to be fully usable on my device, so that I can learn about the product without needing a desktop.

#### Acceptance Criteria

1. THE Landing_Page SHALL apply a mobile-first responsive layout, with breakpoints for tablet (`md:`) and desktop (`lg:`) viewports.
2. THE Landing_Page SHALL render all sections without horizontal overflow on viewport widths of 320px and above.
3. WHEN the viewport width is below 768px, THE Landing_Page SHALL display single-column layouts for all multi-column sections.
4. WHEN the viewport width is 768px or above, THE Landing_Page SHALL display multi-column layouts where specified in the section requirements.

---

### Requirement 3: Design System

**User Story:** As a designer, I want the Landing_Page to follow a consistent visual language, so that the product feels professional and trustworthy.

#### Acceptance Criteria

1. THE Landing_Page SHALL use `#4F46E5` as the primary accent color and `#6366F1` as the hover accent color for all primary interactive elements.
2. THE Landing_Page SHALL use `#0B0F1A` as the background color for dark sections (Problem_Section, Pricing_Section, Footer).
3. THE Landing_Page SHALL use `#EEF2FF` (soft indigo tint) as the background for light accent sections (Solution_Section).
4. THE Landing_Page SHALL use `#111827` for primary text and `#6B7280` for secondary/body text.
5. THE Landing_Page SHALL apply section padding of `py-24 md:py-32` and a max content width of `max-w-6xl` with `px-4 md:px-8` horizontal padding.
6. WHEN a user hovers over an interactive element, THE Landing_Page SHALL apply a visible hover state transition using Tailwind CSS transition utilities.

---

### Requirement 4: Navbar

**User Story:** As a visitor, I want a clear navigation bar at the top of the page, so that I can quickly jump to any section or start a free trial.

#### Acceptance Criteria

1. THE Navbar SHALL be sticky at the top of the viewport with `bg-white/80 backdrop-blur-xl border-b border-gray-200/50`.
2. THE Navbar SHALL display the Qflowx logo on the left, three centered nav links (Product, How it works, Pricing), and two CTAs on the right (Book demo ghost link + Start free indigo button).
3. WHEN the viewport width is below 768px, THE Navbar SHALL hide the desktop nav and CTAs and display a hamburger icon button instead.
4. WHEN a user clicks the hamburger button on mobile, THE Navbar SHALL toggle a full-width dropdown containing all nav links and CTAs.
5. THE Navbar hamburger button SHALL have an `aria-label` that reflects the current open/closed state.

---

### Requirement 5: Hero Section

**User Story:** As a clinic owner visiting the site for the first time, I want to immediately understand what Qflowx does and feel compelled to try it, so that I sign up or book a demo.

#### Acceptance Criteria

1. THE Hero_Section SHALL display the headline "Run your clinic without chaos." as the primary `<h1>`, with "without chaos." rendered in the primary accent color `#4F46E5`.
2. THE Hero_Section SHALL display a badge reading "Clinic management, simplified" with an indigo dot above the headline.
3. THE Hero_Section SHALL display the subheadline "Manage patients, prescriptions, and follow-ups — all in one simple system." below the headline.
4. THE Hero_Section SHALL render a primary CTA_Button labelled "Start free — 14 days" (linking to `/signup`) with an `ArrowRight` icon, and a secondary CTA_Button labelled "Book a demo" (linking to `#contact`).
5. THE Hero_Section SHALL display a trust line "No credit card required. Cancel anytime." below the CTAs.
6. THE Hero_Section SHALL render the UI_Mock as a static product card showing: macOS-style window chrome, "Now Serving: 12" and "Waiting: 4" stats, four queue rows (token 12–15 with patient names), and "Call Next" and "Add Patient" action buttons.
7. THE Hero_Section SHALL apply a `rotate-[0.8deg] hover:rotate-0 transition-transform duration-500` tilt effect to the UI_Mock card.
8. THE Hero_Section SHALL display two floating Annotation_Chips on desktop: "Queue updates live" (green dot) and "Token in 5 seconds" (indigo dot).
9. WHEN the viewport width is below 1024px, THE Hero_Section SHALL stack the text content above the UI_Mock in a single column.
10. WHEN the viewport width is 1024px or above, THE Hero_Section SHALL display the text content and the UI_Mock side by side in a two-column grid.

---

### Requirement 6: Problem Section

**User Story:** As a clinic receptionist, I want to see my daily frustrations reflected on the page in plain emotional language, so that I immediately feel the product was built for someone like me.

#### Acceptance Criteria

1. THE Problem_Section SHALL use `#0B0F1A` as its background color with a subtle `bg-indigo-900/20 blur-[100px]` ambient glow at the top.
2. THE Problem_Section SHALL display a left-aligned label "The reality" in `text-indigo-400 uppercase tracking-[0.2em]` and the heading "Every clinic faces this daily." in white.
3. THE Problem_Section SHALL display exactly three pain points in an editorial row layout using `grid-cols-[72px_1fr_1.2fr]` on desktop: "Patients waiting without order.", "Paper records get lost.", and "Follow-ups never happen."
4. THE Problem_Section SHALL separate each row with `divide-y divide-white/[0.06]` and display a monospace row number (01, 02, 03) that transitions from `text-white/20` to `text-indigo-400` on hover.
5. THE Problem_Section SHALL display the closing line "You did not start a clinic to manage chaos." centered in `text-white/20` below the rows.
6. WHEN the viewport width is below 768px, THE Problem_Section SHALL display each row in a single column stacked layout.

---

### Requirement 7: Solution Section (Product Showcase)

**User Story:** As a clinic owner, I want to see the actual product interface and understand its capabilities at a glance, so that I can evaluate whether it fits my workflow.

#### Acceptance Criteria

1. THE Solution_Section SHALL use `id="product"` and a `bg-[#EEF2FF]/40` background with a central `bg-indigo-200/30 blur-[80px]` glow.
2. THE Solution_Section SHALL display the centered heading "One system. Complete control." and subheading "Everything your clinic needs. Nothing it doesn't."
3. THE Solution_Section SHALL render the Product_Window as a two-panel card (max-w-3xl) with macOS-style window chrome and a "Qflowx — Front Desk" label and "Live" indicator.
4. THE Product_Window left panel SHALL display a queue with serving/waiting stats, three patient rows (tokens 12–14), and "Call Next" and "Add" action buttons.
5. THE Product_Window right panel SHALL display a prescription panel with clinical notes, two medicine rows (Paracetamol 500mg and Cetirizine 10mg), a follow-up indicator ("In 7 days — reminder set"), and a "Save Prescription" button.
6. THE Solution_Section SHALL display four floating Annotation_Chips on desktop orbiting the Product_Window: "Call next instantly" (filled indigo), "Prescription in 30 seconds" (white border), "Auto WhatsApp reminder" (white border), and "Full patient history" (white border).
7. WHEN the viewport width is below 768px, THE Solution_Section SHALL collapse the Annotation_Chips into a pill row displayed below the Product_Window.

---

### Requirement 8: How It Works Section

**User Story:** As a first-time visitor, I want to understand the patient flow process in simple steps, so that I can visualize how the product fits into my clinic's daily routine.

#### Acceptance Criteria

1. THE How_It_Works_Section SHALL use `id="how-it-works"` and a white background with `bg-[radial-gradient(ellipse_at_top,_#EEF2FF_0%,_transparent_60%)]` texture.
2. THE How_It_Works_Section SHALL display the centered heading "Get started in minutes." and subheading "No training needed. Works from day one."
3. THE How_It_Works_Section SHALL display exactly three steps: (01) "Add patient", (02) "Call next", (03) "Complete visit".
4. THE How_It_Works_Section SHALL display each step with a detail tag above the title (e.g., "Token generated instantly"), a step number square, a title, and a description.
5. THE How_It_Works_Section SHALL render step 01 as a filled indigo square (`bg-[#4F46E5] shadow-xl shadow-indigo-300/40`) and steps 02–03 as outlined squares (`border-2 border-indigo-100`).
6. WHEN the viewport width is 768px or above, THE How_It_Works_Section SHALL display a gradient connector line between steps.
7. THE How_It_Works_Section SHALL display a "Start free — 14 days" CTA button linking to `/signup` with `shadow-xl shadow-indigo-300/30`.

---

### Requirement 9: Pricing Section

**User Story:** As a clinic owner ready to try the product, I want to see a clear price and an easy way to book a demo, so that I can take action without friction.

#### Acceptance Criteria

1. THE Pricing_Section SHALL use `id="pricing"` and `bg-[#0B0F1A]` with an ambient `bg-indigo-900/25 blur-[120px]` glow.
2. THE Pricing_Section SHALL display the centered heading "One simple plan. No surprises." in white.
3. THE Pricing_Section SHALL render a two-column layout (max-w-4xl) with a pricing card on the left and a demo/contact card on the right.
4. THE Pricing_Section pricing card SHALL display: a "14-day free trial — no credit card" indigo banner, a price of ₹499/month, and the following seven features: Unlimited patients per day, Live token queue system, Digital prescriptions + PDF, Full patient visit history, Follow-up scheduling, Automatic WhatsApp reminders, All future updates included.
5. THE Pricing_Section pricing card SHALL include a "Start free — 14 days" CTA_Button linking to `/signup`.
6. THE Pricing_Section demo card SHALL use `id="contact"` and glassmorphism styling (`bg-white/[0.03] border border-white/[0.08] backdrop-blur-sm`).
7. THE Pricing_Section demo card SHALL contain the Contact_Form with fields for Name (required), Phone (required), and Clinic Name (optional), and a "Book free demo" submit button.
8. WHEN the Contact_Form is successfully submitted, THE Pricing_Section SHALL replace the form with a green checkmark and the message "We'll call you soon".
9. THE Pricing_Section SHALL display four reassurance chips below the two-column layout: "No setup cost", "No credit card for trial", "Cancel anytime", "WhatsApp support".

---

### Requirement 10: Footer

**User Story:** As a visitor, I want to find basic navigation links at the bottom of the page, so that I can access other parts of the site or product.

#### Acceptance Criteria

1. THE Footer SHALL use `bg-[#0B0F1A] border-t border-white/[0.06]` and display the Qflowx logo (dark variant) with the tagline "Run your clinic without chaos".
2. THE Footer SHALL display the following navigation links: Product, How it works, Pricing, Contact, and Login.
3. THE Footer SHALL display the copyright notice "© 2026 Qflowx".
4. THE Footer SHALL use opacity-based text colors (`text-white/25`, `text-white/15`) for all text elements.
5. WHEN the viewport width is below 768px, THE Footer SHALL stack the logo, nav links, and copyright in a single column.
