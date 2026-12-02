# Portfolio polish

## UI review

The original visual design is restored. The cream dashboard redesign was rejected and is no longer used.

| Before | After | Why |
| --- | --- | --- |
| Original grass, farm banner, wood panels, blue buttons, seed icons, dirt tiles, and pixel font | Same original assets and theme retained | Preserve the project's identity |
| Card content and header exceeded narrow viewports | Cards, header, controls, and garden adapt to screen width | Fix clipping and horizontal overflow |
| Fixed grass image left the document background inconsistent in full-page views | Original grass texture repeats down the page | Keep the original background throughout |
| Low-contrast text on wooden panels | Cream text and distinct gain/loss colors | Improve legibility without changing the palette |
| Modals could exceed small screens | Bounded, scrollable dialogs and charts | Keep every control reachable |

## Functional corrections

- One local origin serves both UI and API; corrected startup entrypoint and removed runtime CDN dependencies.
- Trade dialogs refresh available cash, long/short quantities, and entry prices after each order.
- Reject fractional, negative, zero, oversized, and unaffordable orders. Bound aggregate short exposure to current portfolio equity when opening a short.
- Unique season IDs keep browser sessions from resetting each other's seasons.
- Educational Mode now applies concentration effects when enabled. Removed repeated per-step price multiplication that could collapse prices.
- Risk simulation retains cash and signed short weights, including market-neutral portfolios.
- Forecast and report inputs support a visible-history cutoff. Reports avoid invalid JSON when downside volatility is undefined.
- Escape, focus return, focus containment, live notifications, reduced motion, and descriptive image/button labels.
- New-season confirmation and recoverable startup errors.
- Removed accidentally tracked virtual environments, Python caches, and operating-system metadata from version control; local copies are retained and ignored.

## Verification

Verified on December 2, 2026: **9 API tests passed**, the full Playwright browser suite passed at **320, 390, 768, 1024, and 1440px**, and **four axe WCAG A/AA scans returned zero violations**. No uncaught browser errors or broken images were observed. Python emitted one upstream Starlette/httpx deprecation warning.

See the test suites in `tests/`. The screenshots in this directory show a populated example session; test actions and balances are simulated.

The default local runtime uses NumPy/FastAPI without the optional ML and FRED dependencies. Optional model training, live external data integrations, production deployment, and real-device Safari testing are outside this verification.
