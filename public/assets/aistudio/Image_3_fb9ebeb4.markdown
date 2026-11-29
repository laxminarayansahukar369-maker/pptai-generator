---
name: PPTAI Narrative Engine
colors:
  surface: '#faf9fd'
  surface-dim: '#dbd9dd'
  surface-bright: '#faf9fd'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f4f3f7'
  surface-container: '#efedf1'
  surface-container-high: '#e9e7eb'
  surface-container-highest: '#e3e2e6'
  on-surface: '#1a1b1e'
  on-surface-variant: '#494552'
  inverse-surface: '#2f3033'
  inverse-on-surface: '#f1f0f4'
  outline: '#7a7583'
  outline-variant: '#cac4d4'
  surface-tint: '#674bb5'
  primary: '#674bb5'
  on-primary: '#ffffff'
  primary-container: '#a78bfa'
  on-primary-container: '#3c1989'
  inverse-primary: '#cebdff'
  secondary: '#4a3ee6'
  on-secondary: '#ffffff'
  secondary-container: '#645cff'
  on-secondary-container: '#fffbff'
  tertiary: '#5f5e5e'
  on-tertiary: '#ffffff'
  tertiary-container: '#9e9c9c'
  on-tertiary-container: '#343434'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#e8ddff'
  primary-fixed-dim: '#cebdff'
  on-primary-fixed: '#21005e'
  on-primary-fixed-variant: '#4f319c'
  secondary-fixed: '#e2dfff'
  secondary-fixed-dim: '#c3c0ff'
  on-secondary-fixed: '#0f0069'
  on-secondary-fixed-variant: '#321ed2'
  tertiary-fixed: '#e5e2e1'
  tertiary-fixed-dim: '#c8c6c5'
  on-tertiary-fixed: '#1c1b1b'
  on-tertiary-fixed-variant: '#474746'
  background: '#faf9fd'
  on-background: '#1a1b1e'
  surface-variant: '#e3e2e6'
typography:
  display-xl:
    fontFamily: Syne
    fontSize: 56px
    fontWeight: '800'
    lineHeight: 64px
    letterSpacing: -0.03em
  display-xl-mobile:
    fontFamily: Syne
    fontSize: 36px
    fontWeight: '800'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Syne
    fontSize: 40px
    fontWeight: '700'
    lineHeight: 48px
    letterSpacing: -0.025em
  headline-lg-mobile:
    fontFamily: Syne
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 36px
    letterSpacing: -0.015em
  headline-md:
    fontFamily: Syne
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 36px
    letterSpacing: -0.015em
  headline-sm:
    fontFamily: Syne
    fontSize: 22px
    fontWeight: '600'
    lineHeight: 30px
    letterSpacing: -0.01em
  title-md:
    fontFamily: Hanken Grotesk
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 26px
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Hanken Grotesk
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 26px
    letterSpacing: 0em
  body-md:
    fontFamily: Hanken Grotesk
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 22px
    letterSpacing: 0em
  label-md:
    fontFamily: Hanken Grotesk
    fontSize: 13px
    fontWeight: '600'
    lineHeight: 18px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Hanken Grotesk
    fontSize: 11px
    fontWeight: '700'
    lineHeight: 16px
    letterSpacing: 0.06em
rounded:
  sm: 0.5rem
  DEFAULT: 1rem
  md: 1.5rem
  lg: 2rem
  xl: 3rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-mobile: 1rem
  margin: 2.5rem
  margin-mobile: 1.25rem
  space-xs: 0.375rem
  space-sm: 0.75rem
  space-md: 1.25rem
  space-lg: 2rem
  space-xl: 3.5rem
---

## Brand & Style
The design system manifests an avant-garde editorial presence tailored for next-generation slide deck composition and presentation engineering. Bridging high-fashion editorial clarity with generative computational intelligence, the visual philosophy rejects clinical SaaS utilitarianism in favor of sculpted, fluid modernism.

The audience consists of visionary founders, creative directors, strategists, and enterprise storytellers who expect tools to mirror the refinement of physical print monographs while delivering generative velocity. The emotional response is one of effortless authorship, spatial elegance, and curated intelligence.

The style marries experimental typography with hyper-tactile, pill-shaped bento architectures. It employs subtle ethereal luminescence, crystalline translucent surfaces, and organic geometries that frame generative presentation artifacts as curated gallery works rather than static spreadsheets.

## Colors
The palette balances an expressive lavender core (`#A78BFA`) with deep electric indigo accents (`#635BFF`) and an architectural dark foundation (`#171717`). It operates natively in light mode against a base canvas of porcelain soft white (`#F8F9FC`), punctuated by dark text ink (`#202124`).

### Role-Based Color Guidance
- **Canvas Base:** Soft White (`#F8F9FC`) acts as the boundless layout field.
- **Surface Elevation:** Translucent white layers (`rgba(255, 255, 255, 0.72)`) sitting on top of low-saturation tinted backings.
- **Primary Accent (`#A78BFA`):** Used for focal selection indicators, generative glow trails, and editorial highlight pill caps.
- **Secondary Energy (`#635BFF`):** Reserved for high-priority interactive states, generative generation badges, and active execution pathways.
- **Structural Neutral (`#171717`):** Powers high-contrast primary CTA buttons, dominant display borders, and sharp navigational frames.
- **Text Hierarchy:** Display headlines utilize `#171717`; primary body copy utilizes `#202124`; secondary metadata uses an attenuated slate (`#64748B`).
- **Semantic Feedback:** System success leverages Emerald Green (`#22C55E`) muted with a soft pastel halo.

## Typography
Typographic rhythm sets the tension between artistic display and functional clarity:
- **Display & Headlines (`Syne`):** Bold, unconventional, expressive, sculptured glyphs with wide-open proportions lend an unmistakable editorial quality to slide themes, deck titles, and major generative milestones.
- **Body & Labels (`Hanken Grotesk`):** Highly legible, contemporary European neo-grotesque structure built for precision reading, parameter adjustment, micro-copy, and presentation slide body decks.
- **Scale Strategy:** Dynamic reduction curves throttle `display-xl` down to 36px on small screens to preserve rhythm without awkward line wrapping. All uppercase tags use `label-sm` with explicit tracked-out spacing (`letterSpacing: 0.06em`) for categorical clarity.

## Layout & Spacing
The layout model employs an editorial bento grid foundation:
- **Grid Architecture:** 12-column dynamic fluid grid on desktop (`margin: 2.5rem`, `gutter: 1.5rem`), transitioning to an 8-column canvas on tablet, and a single or dual-column modular stack on mobile (`margin-mobile: 1.25rem`, `gutter-mobile: 1rem`).
- **Bento Logic:** Presentation elements snap into asymmetrical cells spanning 3, 4, 6, 8, or 12 column modules with equal row-height baselines. Each module behaves as an autonomous showcase card.
- **Vertical Flow:** Strict incremental cadence governed by the `space-*` scale. Component interiors enforce generous internal cushions (`space-lg` for bento panels, `space-md` for interactive controls) to ensure breathing room around dense generative outlines.

## Elevation & Depth
Depth eschews heavy skeuomorphism in favor of ethereal luminescence, crystalline glass, and soft ambient light:
- **Surface Foundations:** Elevated modules use high-translucency panels (`background: rgba(255, 255, 255, 0.75)`) infused with a 16px to 24px backdrop blur (`backdrop-filter: blur(20px)`).
- **Crisp Structural Outlines:** Every card and pill container is bounded by an ultra-fine, translucent hairline stroke (`1px solid rgba(23, 23, 23, 0.08)` or `rgba(167, 139, 250, 0.3)` on active states).
- **Ambient Lighting:** Shadows are soft, diffused, and tinted. Standard resting elevation features `0 8px 32px -4px rgba(99, 91, 255, 0.06), 0 2px 8px -2px rgba(23, 23, 23, 0.04)`.
- **Generative Ethereal Halos:** Active AI operations and slide generation triggers emanate an energetic aura: a soft, radial blooming background gradient transitioning from `#A78BFA` to `#635BFF` with 15% opacity and a 40px blur radius.

## Shapes
The shape language is committed to roundedness tier 3 (Pill-shaped):
- **Buttons, Badges, and Chips:** Full continuous curvature pills (`border-radius: 9999px`) provide tactile, pebble-like surfaces that invite direct manipulation.
- **Bento Modules & Containers:** Structural perimeter panels utilize hyper-rounded envelopes (`border-radius: 2rem` / `rounded-lg` up to `3rem` / `rounded-xl` for expansive hero stages).
- **Inner Canvas Frames:** Nested slide preview viewports maintain a balanced nested radius offset (`border-radius: 1.25rem`), preserving visual harmony with the external chassis.

## Components

### Buttons
- **Primary Generation Button:** Full pill contour, filled in deep charcoal (`#171717`) with white text (`#F8F9FC`), wrapped in an ambient lavender hover glow. Includes a leading AI sparkle icon in `#A78BFA`.
- **Secondary Ghost Action:** Pill shape with a 1px border (`rgba(23, 23, 23, 0.12)`), soft-white translucent fill, and `#171717` typography that deepens to `#635BFF` on interaction.
- **Accent AI Button:** Lavender background (`#A78BFA`) with deep charcoal text (`#171717`), transitioning to `#635BFF` with white text on press.

### Chips & Filter Pills
- Pill-shaped (`border-radius: 9999px`) interactive selectors.
- Inactive: Frosted white (`rgba(255, 255, 255, 0.6)`), 1px subtle stroke, `label-md` in `#64748B`.
- Active: Filled with pale lavender tone (`rgba(167, 139, 250, 0.18)`), bordered by `#A78BFA`, text highlighted in `#635BFF`.

### Input Fields & Prompt Engine
- Expansive conversational prompt input styled as a prominent pill or mega-rounded capsule (`border-radius: 2rem`).
- Glassmorphic interior (`rgba(255, 255, 255, 0.85)`), hairline border (`rgba(23, 23, 23, 0.1)`), deep placeholder text in `#64748B`.
- Focus state activates an electric purple outline (`#635BFF`) accompanied by a diffused lavender halo (`rgba(167, 139, 250, 0.25)`).

### Bento Cards & Slide Panels
- Modules utilize `rounded-lg` (2rem) or `rounded-xl` (3rem) corner geometries.
- Frosted translucent body layered over soft micro-gradients.
- Clean 1px structural border to maintain architectural legibility against the light canvas.
- Internal layout separates expressive `headline-sm` headers from dense generative control rails.

### Checkboxes & Switches
- **Switches:** Pill tracks with a seamless floating white toggle dot; active state illuminates track in `#635BFF`.
- **Checkboxes:** Hyper-rounded squares (`border-radius: 0.5rem`) featuring high-contrast check marks on lavender fills upon selection.

### Presentation Deck Viewport & Filmstrip
- Dedicated workflow components for slide sequencing. Mini-slide thumbnails feature nested curved corners (`0.875rem`), framed in subtle borders that turn into a 2px `#635BFF` halo when active.