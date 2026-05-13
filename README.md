# arch-flow

Generate interactive architecture flow diagrams from a JSON spec.

arch-flow takes a structured JSON description of your system — groups, nodes, edges, and flows — and renders it into a standalone HTML file with interactive controls for stepping through each flow path. Useful for documentation, onboarding, and architecture reviews.

## Quick Start

```bash
# Create a starter architecture.json
npx arch-flow --init

# Generate the diagram
npx arch-flow --input architecture.json --output docs/architecture.html
```

Open `docs/architecture.html` in a browser.

## JSON Format

Create a JSON file with your architecture definition:

```json
{
  "title": "Payment System",
  "subtitle": "High-level architecture",
  "groups": {
    "web":  { "color": "#3b82f6", "label": "Web Layer" },
    "api":  { "color": "#10b981", "label": "API Layer" },
    "data": { "color": "#f59e0b", "label": "Data Layer" }
  },
  "nodes": [
    { "id": "spa",  "title": "SPA",     "sub": "React",     "g": "web",  "x": 100, "y": 200 },
    { "id": "svc",  "title": "Service",  "sub": "Node.js",   "g": "api",  "x": 400, "y": 200 },
    { "id": "db",   "title": "Database", "sub": "Postgres",  "g": "data", "x": 700, "y": 200 }
  ],
  "edges": [["spa", "svc"], ["svc", "db"]],
  "flows": [
    {
      "id": "checkout",
      "name": "Checkout Flow",
      "desc": "User completes a purchase",
      "nodes": ["spa", "svc", "db"],
      "edges": [["spa", "svc"], ["svc", "db"]],
      "steps": [
        { "from": "spa", "to": "svc", "desc": "POST /checkout" },
        { "from": "svc", "to": "db",  "desc": "INSERT order" },
        { "from": "db",  "to": "svc", "desc": "order_id" },
        { "from": "svc", "to": "spa", "desc": "201 Created" }
      ]
    }
  ]
}
```

## CLI Options

| Option          | Default                 | Description                            |
|-----------------|-------------------------|----------------------------------------|
| `--input`       | `./architecture.json`   | Input JSON spec file                   |
| `--output`      | `./architecture.html`   | Output HTML file                       |
| `--template`    | _bundled template.html_ | Custom HTML template with placeholders |
| `--init`        | —                       | Write a starter `architecture.json`    |
| `--help`        | —                       | Show usage information                 |

## Develop

```bash
git clone <repo>
cd arch-flow
npm link
arch-flow --init
arch-flow --input architecture.json --output test.html
```

## How to Contribute

Issues and pull requests welcome. Keep the CLI focused — one input, one output, zero magic. Format code with Prettier before submitting.

## License

MIT
