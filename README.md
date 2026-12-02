# Stalk Market

**Grow a garden. Learn the market.**

A pixel-art investing sandbox where crops stand in for different asset types. Start with $10,000 in virtual cash, buy plants, explore short positions, and watch changing market conditions affect your garden.

![Stalk Market desktop](docs/desktop.png)

## Run locally

Requires Python 3.10+ and an internet connection for the first dependency installation.

```bash
./start_dev.sh
```

Open **http://localhost:8000**. The script creates a fresh `.venv-local` and serves the frontend and FastAPI API together. After setup, the default demo works without external services: the font, Chart.js, sprites, and audio are served locally. Use `PORT=8001 ./start_dev.sh` if you want a different port.

To manage the environment yourself:

```bash
python3 -m venv .venv-local
source .venv-local/bin/activate
pip install -r requirements.txt
python -m uvicorn main.Code.server:api --host 127.0.0.1 --port 8000
```

## Try it

1. Enter the garden and trade a crop. Wheat is relatively steady; tomatoes and turnips have more volatile profiles.
2. Advance one market day, or resume the clock for an automatic step every ten seconds.
3. Diversify across crops and compare your positions with the portfolio risk simulation.
4. Open the season report to compare your current balance with an equal-weight crop benchmark.

The clock pauses while trading or reading reports. Music is opt-in. Trades update cash, holdings, average entry price, garden plots, and activity immediately. New seasons ask before resetting your portfolio.

## What is simulated?

- **Prices:** stochastic price paths with seasonal effects, random events, and crop-specific volatility. The UI calls each step a market day; the original model uses a `1/52` model-year time step. This is a teaching abstraction, not a calibrated daily-price model.
- **Educational Mode:** adds a drift penalty and extra volatility to concentrated portfolios on subsequent steps. It is an illustrative game mechanic, not a claim about how diversification changes real asset prices.
- **Risk preview:** 1,000 Monte Carlo paths that include current cash, long holdings, and short liabilities. Percentiles describe the model's outcomes, not promised returns.
- **Season report:** shows your actual current simulated equity and a separately labeled equal-weight market benchmark. Benchmark statistics are not presented as your trading performance.
- **Macro weather:** uses documented demo assumptions by default. Optional FRED integration reads a historical 2024 snapshot, not current data.

Prices and events are fictional. No real money or brokerage connection is involved.

## Architecture

- `main/Code/index.html`, `styles.css`, `app.js`: responsive vanilla JavaScript UI with local pixel art and Chart.js.
- `main/Code/server.py`: FastAPI routes for seasons, forecasts, risk simulation, and benchmark reports; in-memory season storage.
- `main/Code/stock_llm.py`, `model.pt`, `model_training.ipynb`: original experimental model assets. PyTorch, scikit-learn, pandas, statsmodels, and fredapi are optional; the default demo does not install or claim to run these integrations. `/health` reports which capabilities are available.
- `main/Code/public`: existing artwork/audio plus locally bundled font and chart library. Font and Chart.js license notices are included beside those files. Original artwork/audio provenance should be confirmed before redistributing the asset pack independently.

Each launched browser session gets a separate season ID. Portfolio state lives in the current page; refreshing resets it. Backend seasons live in memory and reset on server restart. This is a local portfolio demo, not a persistent multi-user service.

## Development and verification

Node.js is only needed to rebuild utility CSS or run browser tests; it is not required to serve the app.

```bash
pip install -r requirements-dev.txt
python -m pytest tests/test_api.py -q
npm ci
npx playwright install chromium
npm run test:browser  # start the app in another terminal first
npm run build:css    # after adding/removing utility classes
```

The browser suite checks buy/sell/short/cover flows, invalid and unaffordable orders, balances, risk/report dialogs, clock behavior, reset confirmation, launch-error recovery, keyboard focus, images, and five viewport widths (320–1440px). It also runs axe accessibility checks on onboarding, market, trading, and risk views. Screenshots and audit results go to ignored `test-results/`.

See [the polish and verification notes](docs/POLISH.md) for the changes and test evidence.
