# yappwithme — Design Reference

## Register
Product (design serves the experience)

## Typography
- **Serif (hero):** `'Playfair Display', Georgia, serif` — weights 400, 600, italic 400
- **Sans (UI):** `'Inter', sans-serif` — weights 300, 400, 500
- **Base size:** `clamp(14px, 1.5vw, 18px)`
- **Monospace (room codes):** `'SF Mono', 'Courier New', monospace`

## Color Strategy: Stone & Fire
Three distinct worlds that feel like a day turning into night — but earthy, grounded, and warm rather than digital-neon.

| Tier | Name | World | Primary → Secondary | Accent |
|------|------|-------|---------------------|--------|
| 1 | Dawn | Warm stone, open earth | `#d8cfc4` → `#c4907a` | `#a65d48` |
| 2 | Twilight | Fire fading into shadow | `#c4907a` → `#a65d48` → `#3d3a5c` | `#7a6e68` |
| 3 | Night | Deep, intimate, ink-dark | `#2a1e1a` → `#3d2e28` → `#0f0c0a` | `#c4907a` |

### Neutral Palette
| Token | Hex | Usage |
|-------|-----|-------|
| `--stone` | `#d8cfc4` | Tier 1 base, light backgrounds |
| `--terracotta` | `#c4907a` | Tier 1 accent, Tier 2 primary |
| `--sienna` | `#a65d48` | Tier 1 deep accent, Tier 2 accent |
| `--indigo` | `#3d3a5c` | Tier 2 deep, twilight shadow |
| `--espresso` | `#2a1e1a` | Tier 3 base |
| `--ink` | `#0f0c0a` | Tier 3 deep, text on light |
| `--charcoal` | `#3a3228` | Primary text on light backgrounds |
| `--warm-gray` | `#7a7068` | Secondary text, metadata |
| `--cream` | `#ede6dc` | Text on dark backgrounds |

### Gradient Maps
- **Tier 1 (Dawn):** `linear-gradient(160deg, #ede6dc 0%, #d8cfc4 40%, #c4a898 100%)`
- **Tier 2 (Twilight):** `linear-gradient(160deg, #c4907a 0%, #a65d48 40%, #3d3a5c 100%)`
- **Tier 3 (Night):** `linear-gradient(160deg, #2a1e1a 0%, #3d2e28 50%, #0f0c0a 100%)`

## Visual Style
- **No glassmorphism.** No frosted glass, no blur cards, no floating orbs.
- **Grain everywhere:** CSS `feTurbulence` noise overlay at `opacity: 0.035` on every screen.
- **No cards.** Content sits directly on the gradient background. The question text IS the interface.
- **Organic edges:** Border-radius `999px` for buttons only. Everything else is either sharp or softly rounded (`2–4px`).
- **Text as texture:** Large serif questions centered, UI text small and uppercase with wide tracking.

## Theme: Warm Intimacy
"Two people sitting on warm stone steps as the sun goes down, passing a notebook back and forth."
- Not dark because "apps look cool dark."
- Dark in Tier 3 because night *is* dark, and the conversation has gone somewhere private.

## Component Flow (Redesigned)
1. **LandingScreen** — minimal, poetic, single "Begin" button
2. **NameEntry** — add players, warm inputs on stone background
3. **Lobby** — room code + player list (remote only)
4. **PlayerStrip** — top bar, minimal, shows current player + tier
5. **QuestionCard** — full-screen question, no card chrome, serif text centered
6. **HandoffScreen** — breathing animation: "Pass the phone to [Name]"
7. **TierProgression** — quiet pause, not a modal. Full-screen transition.
8. **SessionSummary** — simple stats, like closing a journal
9. **ConfirmModal** — when needed, minimal overlay

## Game Flow (New)
Landing → Names → (Lobby for remote) → **Question** → **Handoff** → **Question** → ... → Tier Prompt → ... → Summary

No number scroller. No bottle spin. Questions are selected randomly from the current tier. The next player cycles through all players in order.

## Interaction Patterns
- **Hover:** `opacity` shift or subtle `translateY(-1px)`, never `scale()` on text
- **Press:** `scale(0.98)` on buttons only
- **Disabled:** `opacity: 0.35`, `cursor: default`
- **Transitions:** `0.6s ease` for screen changes, `0.4s ease` for fades
- **Animations:** `fadeIn` (0.5s), `breathe` (4s ease-in-out infinite) for handoff
- **Motion:** No layout property animation. Use `opacity` and `transform` only.
- `user-select: none`, no tap highlight

## Layout Rules
- Every screen: `position: fixed; inset: 0; z-index: 1`
- Z-layers: 0 = bg gradient, 1 = content, 20 = PlayerStrip, 30 = tier transition, 9999 = confirm/error
- `overflow: hidden` on body; per-container scroll only when needed
- Safe areas via `env(safe-area-inset-*)`
- Content max-width: 70ch for questions, 360px for forms

## Copy Tone
- Poetic, unhurried, never instructional
- "Pass the phone to" not "Next player's turn"
- "Read this aloud" not "Your question"
- No exclamation marks unless truly celebratory
- No em dashes. Use commas, colons, or periods.

## Absolute Bans
- Glassmorphism / frosted glass
- Gradient text (`background-clip: text`)
- Card grids with icon + heading + text
- Big metric heroes
- Side-stripe borders
- Modals as first thought (use full-screen transitions instead)
- Glass cards, floating orbs, neon accents

## Constraints
- CSS Modules only
- No routing — game phases are a state machine
- Two font families: Playfair Display (questions, titles) + Inter (UI, metadata)
- Grain overlay as a reusable component
