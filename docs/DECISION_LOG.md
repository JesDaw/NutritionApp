# Decision log

## 2027-01-01 — Keep feasibility data and production data independent

Phase 0 uses a dedicated Dexie database and a synthetic JSON format, so
platform experiments can be replaced without migrating probe data.
The folder probe writes only `nutrition-feasibility.json` in a dedicated
test folder. Phase 1 owns the production snapshot contract.

## 2027-01-01 — Use two real builds for browser update tests

The test server changes the production build served under the same
non-root path. Workbox generates its normal cache list and installs a
waiting service worker. This tests deployment scope, actual cache behavior,
prompted activation and IndexedDB retention in the browser. GitHub Pages
publication is manually dispatched after authorization.

## 2027-01-01 — Separate barcode decoding from provider feasibility

The scanner recognizes UPC/EAN patterns and retains scanned digits as text.
It displays the zero-prefixed EAN-13 representation for the equivalent
UPC-A bar pattern. Manual input preserves the exact entered code. Chrome
strips the custom fetch User-Agent required by Open Food Facts. Keep live
requests disabled pending a provider-approved identification method and
verified CORS behavior. [Open Food Facts API policy](https://openfoodfacts.github.io/openfoodfacts-server/api/)

## 2027-01-01 — Prove the Wasm boundary before selecting a solver

Use a tiny hand-checkable Rust workload to establish wasm-bindgen loading,
offline precache and worker termination. The result is independent of any
solver library. Select a solver in Phase 6 after continuous-reference
accuracy and actual installed iPhone compatibility checks.

## 2027-01-01 — Compare validated snapshot records by content

Phase 1 uses ancestry IDs for traversal and canonical record content for
identical-head checks. Object key order and export metadata are excluded.
The codec will normalize ordering for collections that are logically
unordered. Sequence data such as cycle slots keeps its semantic order.

## 2027-01-01 — Make the first persistence contract compare and commit atomically

The initial port accepts validated snapshots. Its memory and Dexie adapters
share expected-head validation. Dexie holds the head and record set in two
stores accessed in one transaction. This keeps the work coherent when later
increments introduce typed, indexed module records. The Phase 0 probe
continues to use its own storage.
