# Petrol Tracker

A small browser app for logging petrol fill-ups and comparing prices against your own history.

## Files
- `index.html` – fill-up entry and fill-up history
- `graphs.html` – chart views
- `summaries.html` – KPI cards and yearly summary
- `styles.css` – styling (light/dark theme)
- `app.js` – logic, charts, storage
- `data.js` – starting data imported from the original Excel file

## Run locally
Open `index.html` in a browser. No build step is needed (Chart.js loads from a CDN).

## Host on GitHub Pages
Upload the files so that `index.html` sits at the top level of the repo (not inside a subfolder), then, then go to Settings > Pages and choose the main branch, root folder.

## Data
Fill-ups are stored in the browser's localStorage on each device. Use Export CSV for backups.
