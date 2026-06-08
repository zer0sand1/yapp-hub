# Pass & Play Hosting With Online Grace Mode

## Summary
Host the app publicly for free while keeping the online mode in-progress. In production builds, the Mode Selector shows Pass & Play as enabled and Play Online as disabled, with a full-screen grace message and a Back action. In dev/preview builds, Play Online remains enabled for continued work.

## Goals
- Allow a public, free-hosted build that supports Pass & Play.
- Prevent access to Play Online in production without deleting or degrading the online work-in-progress code.
- Show a consistent, graceful message when Play Online is selected or deep-linked in production.

## Non-Goals
- No email capture, status pages, or roadmap links.
- No changes to data models or storage.
- No analytics, tracking, or logging additions.

## UX and Behavior
- Mode Selector presents two options:
  - Pass & Play: enabled in all environments.
  - Play Online: disabled in production only.
- In production, tapping Play Online shows a full-screen Grace screen with:
  - Short, calm copy.
  - A single Back button that returns to the Mode Selector.
- Any direct navigation to online routes in production shows the same Grace screen.
- In dev/preview, Play Online routes and flows behave normally.

## Architecture
- Introduce a small environment-derived flag, computed at app boot:
  - `onlineDisabledInProd = import.meta.env.PROD` (or equivalent).
- Mode Selector reads this flag to:
  - Render the disabled state.
  - Route to Grace instead of Online when disabled.
- Online routes are wrapped by a guard that renders Grace when the flag is active.
- Grace is a reusable component/screen used by both the Mode Selector and route guard.

## Data Flow
- App initializes and computes `onlineDisabledInProd` once.
- Mode Selector uses it for UI state and navigation choice.
- Route guard reads it when accessing online routes.
- Grace screen handles a single action: Back to Mode Selector.

## Error Handling and Edge Cases
- Production deep links to online routes render Grace instead of partial online flows.
- If Back navigation fails, fall back to pushing the Mode Selector route.
- No additional errors are surfaced to the user; the experience stays quiet and focused.

## Testing and Verification
- In production build, verify Play Online is disabled and shows Grace on tap.
- In production build, verify online routes show Grace via direct navigation.
- In dev/preview build, verify Play Online remains fully accessible.

## Open Questions
- None.
