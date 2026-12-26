# Krishi Saathi | कृषीसाथी

**Android app · मराठी / English**  
A farmer can record fields, plan tasks around shared equipment, compare market returns and ask Mitra questions about saved records. On first use, enter a farmer name, village and total acreage, then add a plot. The farm starts empty.

- [Android source and setup](android/README.md) · [Dashboard](android/app/src/main/assets/app.js) · [Kotlin host](android/app/src/main/java/com/krishisaathi/app/FarmHome.kt)
- [Optional Python assistant](backend/README.md) · [Algorithm examples](backend/intents.json)
- [Build 18 and reports](https://github.com/yuvrajdhokane/krishi-saathi/actions/runs/51949138952) · [Android CI](.github/workflows/android.yml)

The Android project lives under `android/`. Its bundled dashboard lives in `android/app/src/main/assets/`. The APK can answer supported questions locally. The optional server classifies question text. Online services have their own requirements, explained in the Android guide.

## Earlier browser prototype

The remaining sections describe the separate `dist/` preview. Its practice records, sample values and browser features are specific to that preview. Changes under `dist/` do not update the Android dashboard.

## Run locally

Open the repository folder in VS Code. Start a local server from the terminal with Python 3.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

On Windows you can use `py` in place of `python`. On macOS or Linux use `python3` if needed.

- [Open the farm dashboard](http://127.0.0.1:8000/)
- [Try the Farm PA in practice mode](http://127.0.0.1:8000/?practice=1#assistant)
- [Open the phone preview](http://127.0.0.1:8000/mobile.html)

Alternatively, open `dist/index.html` with the Live Server extension in VS Code. No build step or API key is required.

## Working flows

- Add and edit plots, crop types, areas, sowing dates and manually selected stages.
- Complete and reopen activities; retain records in localStorage.
- Propose conflict-free shared-resource schedules, test power/rain/labour scenarios, explain changes, and accept feasible updates.
- Record expenses, review a prepared sample bill before confirmation, associate expenses with a crop plot, filter and export CSV.
- Add photos, crop observations and self-reported follow-ups. Photos are resized in the browser and stored locally with the records.
- Compare illustrative tomato market returns after transport and commission; record sales and associated costs in the ledger.
- Open My farm PA to see the day brief, identify overlapping jobs, combine power outages, rain and labour shortages, and review the new times before approval.
- Record a worker on a scheduled task. The PA checks for clashing assignments and prepares a copyable work note for that person. It sends nothing.
- Review outstanding crop observations, record follow-ups, and copy the day report with completed, pending and held tasks, expenses and sales.
- Supported Marathi / English requests use rule matching. Try “सकाळी वीज नाही”, “कांद्यासाठी ₹५०० मजुरी नोंदव”, “काम सोपवायचं आहे” or “दिवसाचा अहवाल”. The expense form is prefilled when possible and needs confirmation. Speech input requires a compatible browser and microphone permission. Reading the brief aloud requires a matching device voice.

## Presenting the project

Open `/?practice=1#assistant` to use a fresh in-memory demo farm. Reloading this URL restarts practice. The matching phone view at `/mobile.html` also uses practice mode. Open `/#assistant` for the normal browser-local farm. The two modes never share records.

For a review, begin with the single shared pump at 08:30. Select the morning power cut. Check that no jobs have changed in the saved list. Approve the 14:00 and 15:00 pump times, assign the tomato activity and inspect its note. Confirm a sample expense and check the day report.

The PA policy is implemented in `dist/pa.js`. The shared scheduling engine in `dist/core.js` uses greedy priority ordering and reserves intervals for both equipment and the assigned person. It does not guarantee a globally optimal schedule. The demo assumes an 08:00 to 18:00 workday and power restoration at 14:00 in the outage scenario. Rain pauses irrigation for farmer review. Completed jobs are excluded from replanning.

## Explicit demo limits

The sample date is 21 December 2026. Seed farm records, forecast values, market prices and distances are illustrative, not live data. Crop progress is a calendar illustration, not measured biological growth. The map is a schematic, not a GIS survey. This preview does not run a disease model or perform real receipt OCR; a real bill photo requires manual details. It does not execute trades, send remote reminders, authenticate users, or synchronize devices. Follow-up observations do not establish treatment efficacy. Regular demo data uses localStorage. Practice data lasts until reload.

The prototype uses static HTML, CSS, JavaScript and original SVG illustrations. No external dependencies are needed.

## Validation

`node --check dist/app.js`

`node --test tests/*.cjs`

Browser QA covers desktop/mobile layout, plot creation, bill confirmation, persistence, planning scenarios, follow-up records, market calculations and the companion.
