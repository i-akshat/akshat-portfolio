# Portfolio design system

This guide records the system already present in the portfolio. `src/styles.css` and `src/Scene.jsx` remain the implementation source of truth.

## Visual direction

Dark editorial design with warm display type, precise mono labels, coral/violet/mint accents, and a shared animated scene behind transparent chapter surfaces. Chapters flow continuously; avoid opaque section panels, dividers, and decorative seams.

## Core tokens

| Token | Value | Role |
| --- | --- | --- |
| `--bg` | `#070914` | Page foundation |
| `--surface` | `#111626` | Base raised surface |
| `--paper` | `#faf9f6` | Primary text |
| `--cream` | `#f0eeeb` | Warm emphasis |
| `--muted` | `#b8c0d0` | Secondary text |
| `--line` | `rgba(205, 218, 255, 0.2)` | Quiet boundaries |
| `--orange` | `#ff8066` | Primary signal and focus |
| `--violet` | `#a99bff` | Secondary light |
| `--lime` | `#9fe6d4` | Progress and completion |

Use the existing project-specific accent variables for project art rather than introducing one-off global colors.

## Typography

- Bodoni Moda: editorial accents.
- Space Grotesk: display headings and project titles.
- Manrope: body copy.
- DM Mono: metadata, labels, and utility text.

Keep headings fluid with `clamp()`. Use mono labels sparingly so they read as interface metadata, not body copy.

## Layout and surfaces

- Preserve the existing chapter order: Hero, About, Work, Path, Contact.
- Keep the fixed R3F scene visible behind the chapters; surfaces and cards may be translucent but must preserve readable contrast.
- Use the existing bento, featured-project, archive-card, and timeline patterns before introducing a new component family.
- Keep focus outlines visible and consistent with the coral accent.

## Motion and interaction

- Lenis is the single smooth-scroll layer and is synchronized with GSAP's ticker and ScrollTrigger.
- GSAP/ScrollTrigger owns page reveals, pinned work, and scroll progress; R3F owns the continuous 3D scene.
- Keep the current custom CursorRing. Fine-pointer hover effects must not become required for navigation or content.
- Respect `prefers-reduced-motion`; avoid adding continuous motion to reduced-motion states.
- Keep the shared Three.js scene and single ShaderGradient canvas architecture; do not add another canvas or competing renderer.

## Responsive and accessible behavior

- Existing layout thresholds: 860px for desktop interactions, 859px for compact layouts, and 560px for small phones.
- Touch and coarse-pointer layouts must not depend on hover or cursor effects.
- Preserve semantic links and buttons, keyboard focus visibility, readable contrast, and the reduced-motion fallback.
