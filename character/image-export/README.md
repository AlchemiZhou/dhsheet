# Character images

`generate.ts` renders the same A4 pages as PDF export, sequentially to bound canvas memory. Each JPEG has a visible recovery QR and a complete portable character save (including portraits) in APP15 metadata. No upload or file hosting is involved.

The QR is an entry URL, not the save itself. `#restore-image` opens a file picker and preview. Recovery reads the original JPEG, validates/migrates it through the existing JSON import boundary, and creates a new save only after confirmation. Existing saves are preserved.

The metadata format is `DHSHEET_SAVE_V1\0`, followed by big-endian segment index/count (uint16), total byte length/checksum (uint32), and UTF-8 JSON chunks. FNV-1a detects corruption; it is not authentication. Limit portable JSON to 16 MiB and imported JPEGs to 40 MiB. Missing, duplicate, inconsistent or corrupt segments are rejected.

Album conversion, screenshots and messaging image compression may remove metadata. Show a clear diagnostic when recovery is impossible. Original-file download and file sharing preserve it. Native sharing is feature-detected and happens on a fresh user click; browsers without it retain the image preview, original-file download and full-size image link.
