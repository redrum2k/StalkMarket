# Portfolio polish

## UI review

| Before | After | Why |
| --- | --- | --- |
| Pixel font and outlined text on every label | Pixel headings with readable body text and tabular numbers | Preserve the game character while making prices and controls legible |
| Busy grass and striped wood behind every panel | Cream cards, forest-green accents, a contained farm illustration | Give content a clear hierarchy |
| 632px page on a 390px viewport | Responsive market, stats, garden, and dialogs | Remove horizontal overflow instead of hiding content |
| Tiny seed icons and stretched dirt textures | Larger mature crop sprites and consistent soil plots | Make the crop identities and holdings easier to see |
| Risk and report numbers in short-lived toasts | Persistent, keyboard-accessible dialogs with explanations | Give users time to read results |
| Autoplay music and a moving market during trades | Sound toggle and paused clock inside dialogs | Keep the demo under the user's control |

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
