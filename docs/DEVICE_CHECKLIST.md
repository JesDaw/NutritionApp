# Phase 0 physical-device checklist

Use only a synthetic sample. Record the HTTPS URL and build label, macOS and
iOS versions, Chrome versions, and Safari version if used. Record the actual
outcome and errors for each step.

1. On Mac Chrome install the first build. On iPhone 16 open it in Chrome
   and use Add to Home Screen, or install via Safari if necessary.
2. In each installed app save a recognizable count and wait for “Ready for
   offline use”. Quit the app, disconnect the device from the network and
   reopen the installed app. Verify the count, save another increment, and
   run the Wasm check. Expect 55. Run the long check and cancel it.
3. Reconnect and publish build 2 to the same URL. Foreground the installed
   app and verify the prompt appears while build 1 remains active. Apply it
   and verify build 2 with the retained count. Repeat offline relaunch.
4. On Mac Chrome use a new empty iCloud Drive test folder. Choose it, write
   and read the sample, quit the installed app and reopen. Read the same
   count and verify handle persistence. If prompted, reconnect on a user
   gesture. Revoke permission and verify the app reports the error. The
   filename is `nutrition-feasibility.json`.
5. On iPhone, use **Share sample JSON** and Save to Files in a separate
   iCloud test folder. Use download followed by Files if sharing is
   unavailable. When the file appears on Mac, import it and verify the
   count. Export a different count on Mac, move the download into the test
   folder under a different filename, then import on iPhone and verify
   the count. Repeat one export/import while offline using a local file.
6. On iPhone in the installed app, choose **Start camera**, grant access,
   scan a physical UPC or EAN and compare the displayed code with the
   package. Repeat with access denied and verify manual entry.
7. Record any storage persistence result from **Request persistent storage**.
   Record elapsed folder-write time only for this synthetic probe. A product
   benchmark with representative history belongs to later phases.

The provider test stays blocked until an approved browser identification
method is confirmed. Then record one opt-in, rate-limited staging lookup per
target browser and the observed CORS, identification and attribution behavior.
