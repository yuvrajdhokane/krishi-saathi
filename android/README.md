# Krishi Saathi for Android

मराठी आणि English मध्ये शेताची माहिती भरा. कामं, खर्च आणि विक्री नोंदवा. मित्रा AI ला “आजची कामं कोणती?” असा प्रश्न विचारा.

## Build and run

1. Check out the `android-native` branch. Open the `android` folder in Android Studio.
2. Use JDK 17, Gradle 8.9, Android SDK 35 and Build Tools 35.0.0. The repository has no Gradle wrapper. Select a local Gradle 8.9 installation or run the command below with Gradle on PATH.
3. Set the Android SDK location in Android Studio or your shell, then run the following from this directory.

```sh
gradle --no-daemon testDebugUnitTest lintDebug assembleDebug
```

The debug output is `app/build/outputs/apk/debug/app-debug.apk`. Run the app on Android API 24 or newer. Run [the CI checks](../.github/workflows/android.yml) for the optional server and dashboard from the repository root.

```sh
python3 -m unittest discover -s backend -v
node backend/agent.test.cjs
```

[Build 18](https://github.com/yuvrajdhokane/krishi-saathi/actions/runs/51949138952) packaged version 1.0.0. Its Android report contains 11 passing tests and lint reported 0 errors and 5 warnings. Microphone performance and notification delivery still need device testing.

## Where the code runs

| Component | Responsibility |
| --- | --- |
| [FarmHome.kt](app/src/main/java/com/krishisaathi/app/FarmHome.kt) | Launcher, local WebView assets, bridge, permissions, daily alarms, CSV output and optional server connection |
| [app.js](app/src/main/assets/app.js) | Bilingual dashboard, WebView localStorage records, assistant routing and approval checks |
| [core.js](app/src/main/assets/core.js) | Interval conflicts, greedy scheduling, ledger totals and market returns |
| [MainActivity.kt](app/src/main/java/com/krishisaathi/app/MainActivity.kt) | Compose tools including receipt scanning, market lookup and older records. Older records use separate SharedPreferences storage. |
| [Mitra.kt](app/src/main/java/com/krishisaathi/app/Mitra.kt) | Foreground wake detection, Android speech recognition and spoken replies |
| [LocalWake.kt](app/src/main/java/com/krishisaathi/app/LocalWake.kt) and [WakePattern.kt](app/src/main/java/com/krishisaathi/app/WakePattern.kt) | Personal phrase enrollment, sound features and time-aligned template comparison |
| [SchemeAlerts.kt](app/src/main/java/com/krishisaathi/app/SchemeAlerts.kt) | Scheduled polling, HTML parsing, comparison with seen notices and notifications |

## Try a repeatable example

1. Add a plot. Enter two one-hour tasks for the same pump at 08:30 and 09:00.
2. Open the planner. With normal availability, expect 08:30 and 09:30. Under a morning power cut, expect 14:00 and 15:00. Inspect changes before applying them. The assistant also considers the current time and fresh weather, so its results can differ.
3. Ask “आजची कामं कोणती?” or “How much have I spent?” by typing. The optional [Python service](../backend/README.md) adds another classification route. Farm calculations run on the phone.
4. For hands-free use, open the AI button and enable supported on-device speech or teach the phrase three times. Keep the dashboard in the foreground. The subsequent question and spoken reply require compatible phone speech services. Voice input may use the internet.

## Service boundaries

- Select a town for Open-Meteo. Daily rain probability is an input to an irrigation review rule.
- Enter quotes, quantity, freight per km and commission to compare returns. The separate [published-price screen](app/src/main/java/com/krishisaathi/app/LiveMarketPanel.kt) requires a data.gov.in API key. Verify arrival dates.
- [Receipt OCR](app/src/main/java/com/krishisaathi/app/ScanPanel.kt) uses ML Kit. Review the recognized text and enter verified amounts in the ledger.
- Task reminders and government updates need separate opt-in. Scheme polling uses a six-hour interval with network constraints. Delivery time varies. The land-record buttons open government portals in a browser.
- Farm records live on the device. Export expenses before a reset. A CSV is a partial export. There is no cloud farm sync, crop disease classifier or automatic trade execution.
