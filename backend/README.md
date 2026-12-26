# Krishi AI • Android + Python

## Windows demo

1. Install Python 3.10+ and Android SDK Platform Tools on your own computer. No pip packages or cloud key are needed.
2. On your own Android phone enable Developer options and USB debugging. Connect a data cable and approve only your trusted computer. Keep one device connected.
3. Open the backend folder and double-click START_WINDOWS.bat. Keep the terminal open. A new session code appears each time. Do not share this code.
4. Open the APK → Mitra AI → Connect server / सर्व्हर जोडा. Enter the session code. Look for “Server connected” / “सर्व्हर जोडला आहे”.
5. Try “माझा नफा किती”, “aajchi kaam sang”, “schedule” and “हवामान”. Source labels distinguish server inference from offline fallback. First create your farm and plot. The app starts with empty records. For live weather choose your town first.
6. Disconnect in the app and press Ctrl+C in the terminal. Run `adb reverse --remove tcp:8765`, unplug the phone and disable USB debugging after the demo.

Manual startup from this folder on macOS/Linux or Windows with adb on PATH:

```
adb reverse tcp:8765 tcp:8765
python server.py
```

Use python3 if needed. If the port is busy, stop your previous instance. The session code is temporary. A restart requires pairing again.

## Architecture and boundaries

Android Kotlin hosts a packaged HTML/CSS/JS dashboard and manages reminders, voice input and API transport. The Python service listens only on the computer's loopback interface. ADB forwards the phone's loopback port over USB. This is a local demonstration backend. No remote deployment, public HTTP, database sync or hosted language model is required. Do not expose the local server to the internet.

GET /health reports service readiness. POST /v1/ask takes a bearer session code and JSON with the question field. The only response fields are intent and model. No photos, financial ledger or task list are sent to this API. A spoken question may be processed by the phone's recognition service. While paired, typed or transcribed question text goes to the computer. Avoid sensitive information. Saved farm records remain on the device.

The eight supported intents are task lookup, planning, expenses, balance, weather, crops, market comparison and task creation. Classification uses binary word and character trigram TF-IDF features, cosine similarity and nearest-neighbour matching. Weak or ambiguous matches abstain. This is a narrow classifier with hand-written examples. There is no measured field accuracy or free-form LLM reasoning. The phone runs a similar local classifier when disconnected. Build 18 contains 142 examples on the phone and 133 in intents.json. Task and new-task phrases differ between these lists. The client also applies routing rules.

The client calls local tools. Balance is recorded sales minus recorded expenses, not audited profit. Market comparisons use quotes you enter. The separate published-price tool requires a data.gov.in key. Weather is fetched separately from Open-Meteo. The scheduler uses the selected scenario and a greedy resource allocation between 08:00 and 18:00. A 60% daily rain probability triggers review for irrigation, a demo rule, not agricultural advice. It does not infer soil moisture. No task changes occur without approval. A plan expires after five minutes or earlier if inputs change. Changing a daily task affects future days. No disease diagnosis is provided.

## Verification

Run `python -m unittest -v` from this folder for the HTTP tests. In the repository run `node backend/agent.test.cjs` for the simulated dashboard. The fixtures are regression tests. They are not an accuracy benchmark.
