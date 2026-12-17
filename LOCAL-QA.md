# JobRadar local development

This branch contains the local Windows preview. Sign-in is simulated, not multi-account isolation. Do not deploy it as a shared service.

1. Keep this checkout and the backend branch checkout as siblings, with the latter named `JobRadarBackend`.
2. Install frontend dependencies with `npm ci`. The PowerShell launcher expects Node `v22.22.0` through NVM for Windows and a sibling Python virtual environment named `.jobradar-local-venv` with the backend's development requirements installed.
3. Run `./Start-JobRadarLocal.ps1` and open `http://127.0.0.1:5173`. Install Tesseract with English data for screenshots and scanned PDFs. Text PDFs work without Tesseract.

The launcher uses loopback only. It does not collect jobs, start email polling, or send applications. It uses prior local job snapshots where available; a missing snapshot is not zero matches. Application records, résumé versions, and draft kits remain in the current browser.

Run `npm test`. Test questionnaire paths, editable work experience, résumé versions, document and spreadsheet imports, pasted ad review, duplicate-safe tracking and the Dashboard using synthetic data. Verify the before-save preview, mobile layout, and lack of outbound document traffic.
