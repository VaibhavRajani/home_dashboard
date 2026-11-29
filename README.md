# Brookline Home Dashboard

A Next.js dashboard built for a wall-mounted or tablet display, focused on Brookline, MA transit and local info. Optimized for a 7-inch tablet layout with auto-refreshing data.

## Routes

| Route | Description |
| --- | --- |
| `/` | **Home dashboard** — weather, MBTA transit, and Bluebikes |
| `/crypto` | **Crypto kiosk** — live BTC, ETH, HBAR, and LINK prices (dark full-screen UI) |
| `/stocks` | **Stocks kiosk** — live HUBS, NVDA, GOOGL, and SPCX prices (same dark UI) |

## Features

### Home dashboard (`/`)

- **MBTA Transit** — Real-time Green Line C & D predictions for Washington Square and Beaconsfield stops, with service alerts and scheduled fallback when live data is unavailable
- **Bluebikes** — Bike and dock availability at nearby stations (Washington Sq, Washington St at Egremont Rd, Beacon St at Tappan St, Coolidge Corner)
- **Weather** — Current conditions for Brookline (optional, disabled by default)
- **Pay Rent** — Quick link to the rent payment page in the footer

### Crypto dashboard (`/crypto`)

- Live market data for **Bitcoin**, **Ethereum**, **Hedera**, and **Chainlink**
- Dark kiosk-style layout with price, 24h change, and high/low
- Auto-refreshes every 60 seconds via the [CoinGecko](https://www.coingecko.com/) public API — no API key required

### Stocks dashboard (`/stocks`)

- Live market data for **HubSpot (HUBS)**, **NVIDIA (NVDA)**, **Google (GOOGL)**, and **SpaceX (SPCX)**
- Same dark kiosk layout as crypto (2×2 cards, clock, refresh)
- Auto-refreshes every 60 seconds via Yahoo Finance through a local `/api/stocks` proxy — no API key required

## Environment Variables

Create a `.env.local` file in the project root:

```env
# Required for MBTA transit (enabled by default)
MBTA_API_KEY=your_mbta_api_key

# Required only if weather is enabled
NEXT_PUBLIC_ENABLE_WEATHER=true
OPENWEATHER_API_KEY=your_openweather_api_key
```

| Variable | Required? | Notes |
| --- | --- | --- |
| `MBTA_API_KEY` | Yes (if MBTA enabled) | Free key from the [MBTA Developer Portal](https://api-v3.mbta.com/) |
| `OPENWEATHER_API_KEY` | Only if weather enabled | Free key from [OpenWeatherMap](https://openweathermap.org/api). Also set `NEXT_PUBLIC_ENABLE_WEATHER=true` |
| Bluebikes | No key needed | Public GBFS feed |
| Crypto (`/crypto`) | No key needed | CoinGecko public API |
| Stocks (`/stocks`) | No key needed | Yahoo Finance via `/api/stocks` |

### Feature flags

All features are on by default except weather:

```env
NEXT_PUBLIC_ENABLE_MBTA=true
NEXT_PUBLIC_ENABLE_BLUEBIKES=true
NEXT_PUBLIC_ENABLE_WEATHER=false
```

### Refresh intervals (optional)

Override polling intervals in milliseconds:

```env
NEXT_PUBLIC_MBTA_REFRESH_INTERVAL=15000
NEXT_PUBLIC_BIKES_REFRESH_INTERVAL=30000
NEXT_PUBLIC_WEATHER_REFRESH_INTERVAL=300000
```

## Getting Started

Install dependencies:

```bash
npm install
```

On Windows PowerShell, if you see a script execution policy error, use:

```bash
npm.cmd install
```

Run the development server:

```bash
npm run dev
```

Open:

- [http://localhost:3000](http://localhost:3000) — home dashboard
- [http://localhost:3000/crypto](http://localhost:3000/crypto) — crypto kiosk
- [http://localhost:3000/stocks](http://localhost:3000/stocks) — stocks kiosk

## Project Structure

```
src/
├── app/
│   ├── page.tsx              # Home dashboard
│   ├── crypto/page.tsx       # Crypto kiosk
│   ├── stocks/page.tsx       # Stocks kiosk
│   └── api/
│       ├── dashboard-data/   # Aggregated MBTA, bikes, weather
│       ├── stocks/           # HubSpot, NVIDIA, Google, SpaceX quotes
│       └── status/           # Service health check
├── components/               # WeatherCard, TransitCard, BikesCard, CryptoCard, StockCard
├── hooks/                    # useDashboardData, useCryptoMarkets, useStockMarkets
├── lib/services/             # MBTA, Bluebikes, Weather API clients
└── config/env.ts             # Environment and feature flags
```

## Deploy on Vercel

The project is configured for Vercel deployment. Set `MBTA_API_KEY` (and optionally `OPENWEATHER_API_KEY` + `NEXT_PUBLIC_ENABLE_WEATHER=true`) in your Vercel project environment variables.

```bash
npm run build
npm run start
```

Or connect the repo to [Vercel](https://vercel.com) for automatic deploys.

## Smart home kiosk (/smart-home)

Run Home Assistant on an always-on computer on your home network. Add the Alexa Devices integration for Echo speakers and the native integrations for your light and plug brands. Optionally use Alexa Media Player extended discovery (unofficial, may break). See https://www.home-assistant.io/integrations/alexa_devices/ and https://github.com/alandtse/alexa_media_player.

Set server-only variables in .env.local:

```env
HOME_ASSISTANT_URL=http://homeassistant.local:8123
HOME_ASSISTANT_TOKEN=your_long_lived_access_token
SMART_HOME_ACCESS_KEY=replace_with_random_secret_at_least_24_characters
SMART_HOME_ENTITIES=light.bedroom,switch.bedroom_plug,media_player.echo_dot
```

Replace entity IDs with your actual IDs from Home Assistant. Do not commit credentials. Use a random key (for example openssl rand -hex 32), HTTPS and a private network or authenticated VPN; do not publicly expose Home Assistant or run controls over untrusted HTTP. A Vercel deployment cannot ordinarily reach your private LAN; run this Next.js app locally for this feature. Restart the app after configuration, visit /smart-home, and enter the dashboard key. The key stays in page memory only. Lights and switches support on/off; speakers are status-only. The list refreshes every 15 seconds. No subscription is required. The ES5 script and server-rendered shell avoid React hydration for old Safari. Physical iPad and live device testing are still required.
