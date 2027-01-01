# Implementation status

Updated January 1, 2027. Product authority is Design v1.3 in the sibling
AINotes source folder. Development authority is Development Plan v1.3.

| Phase | State | Current evidence and outstanding work |
|---|---|---|
| 0 · Feasibility | Incomplete | Production PWA probe and local automated checks pass. Public HTTPS deployment, physical-device tests, ordinary-folder and iCloud permissions/transfer, and compliant live lookup remain open. |
| 1 · Core, shell and persistence | In progress | Test-first revision comparison, serving quantities and atomic memory/Dexie snapshot commits implemented. The portable record schema, folder adapter, production shell, migrations and backup flows are pending. |
| 2–8 | Pending | Follow the development plan and record the gates independently. |

## Next work

1. Continue Phase 1 with the versioned portable snapshot contract. Define the
   named collections and validate complete imports before any writes. Extend the shared persistence suite to the folder adapter and real IndexedDB.
   Add migration, schema compatibility and recovery cases. Use only
   synthetic records.
2. When an authorized Pages repository is available, publish two labelled
   builds at the same HTTPS origin and run the
   [device checklist](DEVICE_CHECKLIST.md). Record the actual iPhone
   browser/OS versions and Mac/iPhone observations in [verification](VERIFICATION.md).
3. Confirm a provider-approved browser identification method and CORS support
   before enabling Open Food Facts requests. Manual barcode input works in
   the probe. The production catalog and its cache belong to Phase 2.

## Phase 1 requirement-to-test map

| Requirement | Tests or next gate |
|---|---|
| Valid quantities and serving conversions | `tests/core/serving.test.ts`. Normal, zero, unknown and invalid cases. |
| Head identity, bounded ancestry and conflict relationships | `tests/persistence/workspace-revisions.test.ts`. Validate complete snapshots and normalize collection order in the codec before comparing. |
| Transactional adapters and recovery | Memory and Dexie pass initial shared tests for concurrent commits, rollback and stale content. Extend to real browser IndexedDB, external folder, quota, migration and reconnect. |
| Portable backup and restore | Round-trip all collections and IDs, reject invalid payloads, preserve current data on failed replacement, require a verified backup before explicit replacement. |
| Production shell and safe update | First-run Create New / Restore Backup, storage mode and errors, safe schema/update coordination across tabs, and verified build contents. |
