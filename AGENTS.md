# Repository Guidelines

## Stack and module map

ShopLedger is a Node.js and Express point-of-sale app for inventory, Khata credit, and GST invoicing. It uses CommonJS, body-parser for JSON requests, plain HTML, CSS, and JavaScript in the browser, and a JSON file for storage.

- `server.js` serves the browser UI, mounts the API, and exposes the printable invoice route.
- `config.js` holds shop settings, tax rates, and coupons.
- `routes/` handles product, order, customer, and report requests.
- `lib/` contains business logic and JSON persistence.
- `public/` contains the browser UI and its assets.
- `data/db.json` stores products, orders, customer accounts, settlements, and audit entries.
- `docs/` contains the architecture diagram.

## Commands

- `npm ci` installs dependencies from `package-lock.json`.
- `npm start` runs `node server.js` on port 3000 by default. Use `PORT=3001 npm start` to override it.
- `npm test` runs a placeholder script that exits with an error. The project currently has no automated test suite or build step.

## Rules

- Write **characterization tests** that capture current behaviour before changing it.
- Change only the module the ticket is about.
- Tests must never read from or write to `data/db.json`. Use isolated test data.
- Add no dependencies.
