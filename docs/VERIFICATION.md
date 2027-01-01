# Verification record

## January 1, 2027 · Phase 0 probe and initial Phase 1

Host macOS 26.6.2 (25G83), arm64. Node 24.14.1, npm 11.11.0, Rust/Cargo
1.101.0, wasm-pack 0.15.2, wasm-bindgen 0.2.121, Playwright 1.66.1.
Installed Mac Chrome 159.0.8154.113 and Safari 26.6.2. Automated browsers
were Chromium 161.0.8219.4 and WebKit 27.2 with an iPhone 16 viewport.
WebKit automation ran on the Mac. Physical iPhone version remains unknown.

| Check | Observed result |
|---|---|
| `npm run verify` | Strict TypeScript, ESLint, 34 Vitest cases, one native Rust reference test, Wasm package and production Vite/Workbox build passed. |
| `npm run test:e2e` | 12 passed, 2 skipped. Synthetic video decode and desktop directory emulation were scoped to Chromium. |
| `NUTRITION_MAC_CHROME=1 npm run test:e2e -- --project=chromium` | 7 passed in installed Mac Chrome using an isolated Playwright browser context. |
| Deployment | Local production builds ran at a non-root loopback path. GitHub Actions workflow is prepared and has no executed remote runs. Public HTTPS release is blocked pending authorization and a Pages repository. |
| Mac PWA install | Chrome showed the native install control for the loopback build. Its Chrome DevTools installation command was unavailable in the tested environment, and the automated native UI did not confirm installation. Installed-app launch remains unverified. |
| Offline, updates and storage | Chromium and WebKit kept the saved count across offline reload, prompted two-build activation and reload after JSON import. Cached Wasm ran offline in both engines. Installed iPhone durability over actual launches remains unverified. |
| Wasm and cancellation | `1² + 2² + 3² + 4² + 5² = 55` checked natively and in browsers. Cancelled long work and ran a fresh check successfully. Production optimizer, budget tuning and actual iPhone worker are pending. |
| Direct folder access | Chromium used a browser-private directory handle injected at the picker boundary. Genuine IndexedDB handle persistence, native writable streams, reload/readback and refusal to overwrite an invalid sample passed. The ordinary-folder picker returned an aborted request during Chrome UI automation. Real external directory write, permission revocation/reconnect and iCloud Drive remain unverified. |
| Transfer | Synthetic browser download/upload round-tripped on each engine. Invalid files left the previous count intact. Files picker, share sheet and iCloud transfer on physical devices are pending. |
| Camera | ZXing read `0012345678905` from a synthetic canvas MediaStream in Chromium and installed Mac Chrome. Denied access fallback and manual leading zeros passed with injected denial in both engines. Native virtual camera capture returned `NotSupportedError` on this environment. Physical UPC/EAN scan on iPhone is pending. |
| Food provider | Local fetch observation confirmed custom User-Agent was dropped by both Chromium builds and arrived from Playwright WebKit. The provider asks for an app-identifying User-Agent. CORS, actual iPhone browser behavior, and a provider-approved identification route remain unverified. No live lookup was sent. [Open Food Facts API policy](https://openfoodfacts.github.io/openfoodfacts-server/api/) |
| Dependency audit | npm audit reported four moderate findings in the Workbox build dependency chain (`glob` and `minimatch`). These affect the development/build tree. The release workflow has not run remotely. |

The production build bundles static assets only. Probe JSON is generated
on demand or stored on the device. Toolchain registry access, Git writes,
browser launches and loopback listeners required escalated local commands
in this workspace. The configured versions are in `.nvmrc`,
`rust-toolchain.toml` and the lockfiles.

### Phase 1 red and green

- Workspace revisions, Design §2.12. The executable baseline failed five
  assertions covering identity, content conflict, ancestry direction,
  workspace separation and history truncation. The sixth assertion,
  unknown ancestry, passed on that baseline. All six passed after
  implementing and checking the revision policy.
- Serving quantities, Design §2.2 and plan §4. The executable baseline failed
  nine assertions for conversions, zero handling, invalid quantities and
  overflow. All nine passed after implementation. Independent check
  `1.5 × 28 g = 42 g` and `1.5 × 150 kcal = 225 kcal`.

- Workspace store, Design §3.4. Twelve shared cases failed against baseline
  stubs. All twelve passed against memory and Dexie using fake IndexedDB.
  Evidence covers concurrent writes from separate Dexie connections,
  persisted reads after reopening, stale head/schema, equal-head content
  mismatch and rollback when the second store cannot serialize its records.
  A complete portable schema is still required before importing real data.

Track physical-device verification in the [device checklist](DEVICE_CHECKLIST.md).
