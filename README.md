# Hamster CRM

A premium, state-of-the-art Customer CRM built for high performance and visual excellence.

## Features
- **Modern Dashboard**: High-level metrics and visual analytics.
- **Customer Directory**: Searchable, filterable list of customers.
- **Glassmorphic UI**: Premium aesthetics with blur effects and smooth gradients.
- **Docker Ready**: Easy deployment to NAS or cloud.

## Local Development
1. Install dependencies: `npm install`
2. Run dev server: `npm run dev`

## Deployment
Build the production bundle:
```bash
npm run build
```
The files in `dist/` are ready to be served by any static host.

### Docker Deployment
```bash
docker build -t hamstercrm .
docker run -d -p 8080:80 hamstercrm
```
Access the CRM at `http://localhost:8080`.
