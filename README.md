# Personal Nutrition Manager

Local-first Mac and iPhone PWA. The current build is a Phase 0 platform
probe using synthetic data. The authoritative design and development plan
are in the sibling AINotes source folder. See the [implementation status](docs/IMPLEMENTATION_STATUS.md)
for the current scope and the [verification record](docs/VERIFICATION.md)
for observed results.

## Local development

Use Node 24.14.1, npm 11.11.0 and Rust via rustup. The Rust toolchain file
pins Rust 1.101.0 and the wasm32 target. Install wasm-pack 0.15.2 on the
development machine. End-user devices only need a browser.

```sh
cargo install wasm-pack --version 0.15.2 --locked
npm ci
npx playwright install chromium webkit
npm run verify
npm run test:e2e
```

Use `npm run dev` for Vite HMR. Use `npm run build && npm run preview` for
a production preview with a service worker. The build runs `npm run build:wasm`
before bundling. If using the development server, build Wasm before testing the
worker. The browser suite serves two production builds under `/nutrition-app/`
on loopback and switches versions on the same origin. Linux CI installs browser
system dependencies with `playwright install --with-deps`. To run the Chromium
checks in the locally installed Mac Chrome, use
`NUTRITION_MAC_CHROME=1 npm run test:e2e -- --project=chromium`.

## Deployment and device checks

After publication is authorized, push the synthetic-only source to the chosen
GitHub repository, configure Pages to use GitHub Actions, then run **Verify
and deploy** with deployment enabled. Builds publish only `dist/`. Preserve the
same HTTPS origin and path for the two device-test releases. During the
feasibility milestone, increment the build label between deployments.

Follow the [physical-device checklist](docs/DEVICE_CHECKLIST.md) after the first
build is published. JSON export/import in this build is a synthetic round-trip
probe, with no personal nutrition records or production backup format. Desktop
folder checks use a dedicated test folder. iPhone transfer uses the system share
sheet or download, followed by explicit file selection to import.
