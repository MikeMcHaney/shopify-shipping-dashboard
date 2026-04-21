# Shopify Shipping Snapshot

Simple static dashboard for skimming recent Shopify orders, fulfillment status, and shipping info. Built as a single-page HTML app so it can be hosted anywhere (GitHub Pages, Netlify, VPS subdomain, etc.).

## Features

- **Rolling date filter** – quick presets for last 3/7/14/30 days or "all" orders
- **Pagination** – configurable page size (10/20/50) to keep the view snappy as volume grows
- **At-a-glance metrics** – counts for total, fulfilled, partial, and unfulfilled orders in the selected window
- **Lightweight stack** – vanilla HTML/CSS/JS; no build chain required
- **Data fallback** – ships with `data/orders.sample.json` for local testing. Drop your own `orders.json` alongside `index.html` for live data.

## Getting Started

```bash
# optional: use a lightweight static server for local dev
npm install --global serve
serve .
```

Or just open `index.html` directly in a browser – everything is client-side.

### Supplying Real Orders

1. Export or pipe your Shopify orders into `orders.json` (array or `{ "orders": [...] }`).
2. Place `orders.json` in the project root (next to `index.html`).
3. Reload. The app auto-detects `orders.json` and falls back to the sample file only when it’s missing.

Minimum fields used per order:

```json
{
  "id": 123456,
  "name": "#1234",
  "order_number": 1234,
  "created_at": "2026-04-20T18:32:00-07:00",
  "fulfillment_status": "fulfilled | partial | unfulfilled",
  "customer": {
    "first_name": "Jane",
    "last_name": "Doe",
    "email": "jane@example.com"
  },
  "shipping_address": {
    "name": "Jane Doe",
    "address1": "123 Main St",
    "city": "Seattle",
    "province_code": "WA",
    "country_code": "US"
  },
  "line_items": [
    { "name": "Widget", "quantity": 1, "variant_title": "Large" }
  ]
}
```

Anything extra (financial status, tags, tracking numbers, etc.) can be surfaced later in the UI.

## Deploying to a VPS Subdomain

1. Build / sync the static files into your web root (e.g., `/srv/shopify-shipping`).
2. Point your subdomain (ex: `ship.yourdomain.com`) to the VPS.
3. Serve with nginx/Caddy or even `caddy file-server --root /srv/shopify-shipping`.

For GitHub Pages:

```bash
gh repo create shopify-shipping-dashboard --public --source=. --push
```

Then enable Pages → `main` branch → `/ (root)`.

## Next Steps / Ideas

- Hook to a lightweight Firebase/Supabase function that hits Shopify Admin API hourly and rewrites `orders.json`.
- Add quick filters for `financial_status`, tags, destination country, etc.
- Surface tracking links and label purchase info when available.
- Export to CSV for the selected window.
