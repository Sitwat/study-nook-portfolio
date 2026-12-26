<p align="center"><img src="docs/assets/banner.svg" alt="Study Nook — a quieter place to prepare" width="100%"></p>

# Study Nook

**A cosy, offline-capable study planner — a sample-content portfolio edition for Pakistan Studies and Islamiyat.**

Papersmashers by **Sitwat Jaffar** · Vanilla JavaScript · Installable web app · Android test wrapper

Students need more than a checkbox that says “done”. Study Nook distinguishes **fully prepared**, **needs review**, and **not prepared**, so unfinished understanding stays visible. Each topic can carry a private note or question, and each subject gets its own coverage report and exam countdown.

[Project story](docs/CASE_STUDY.md) · [Architecture](docs/ARCHITECTURE.md) · [Testing](docs/TESTING.md) · [GitHub guide](docs/GITHUB_GUIDE.md)

## What you can do

- Track preparation at topic and subtopic level.
- Mark an entire topic together; show mixed progress when its children differ.
- Keep notes and questions next to the relevant topic.
- Review coverage separately for each subject.
- Add paper dates and watch a days/hours/minutes/seconds countdown with an urgency bar.
- Plan a weekly timetable and schedule reminders while the app is open.
- Add the web app to a phone’s Home Screen; use cached study tools offline after setup.
- Build a standalone Android test APK with its content and fonts bundled.

**This is the public portfolio edition: 12 sample revision items across two subjects. It is not the complete exam syllabus.** The full academy curriculum is kept separately. Source links appear inside the demo; this is not an official Cambridge publication.

## Try it locally

Requires Python 3.9+. Node.js 20+ is needed for automated checks. There are no npm dependencies to install.

```sh
python3 -m http.server 8768 --bind 127.0.0.1 --directory web
```

Open **http://127.0.0.1:8768/**. Enter a name and explore both subjects. Use localhost or HTTPS to enable the service worker; opening an HTML file directly does not test installation or offline launch.

```sh
npm run check
npm test
npm run package:web
```

The final command creates `dist/study-nook-web.zip`, ready for a static HTTPS host. It contains `index.html` at the archive root. See [deployment and phone testing](docs/DEPLOYMENT.md).

## How it is built

| Part | Implementation |
| --- | --- |
| Interface | Semantic HTML, responsive CSS, rounded typography and inline SVG |
| Application | Browser JavaScript with event delegation |
| Curriculum | Stable topic and item identifiers in a separate data file |
| Saved state | Per-device `localStorage` |
| Offline launch | A scoped service worker and cached app shell, scripts and fonts |
| Android | Java Activity, local WebView assets, SDK command-line build |
| Checks | Node’s built-in test runner and a GitHub Actions workflow |

```text
web/          Web app, curriculum, fonts and offline assets
android/      Android wrapper source and resources
scripts/      Web packaging and Android build helpers
tests/        Application and offline-handler checks
docs/         Case study, architecture, limitations and setup guides
```

## Android test build

Install a JDK and Android SDK build tools with an Android 35+ platform. Set `JAVA_HOME` and `ANDROID_SDK_ROOT` if they are not detected, then run:

```sh
npm run build:android
```

The build generates `dist/Study-Nook-test.apk` and a local test signing key under `.signing/`. Keep that key private and backed up if you need compatible updates. It is intentionally excluded from Git. Minimum Android version: 8.0. This is a test distribution, not a Play Store release.

## Current boundaries

This is a **prototype**. Paid-student authentication, a hosted backend and cloud sync are not integrated into this edition. Notes and progress stay on the current device; clearing site/app data can erase them. Reminders run while the app is open. Physical phone installation and offline behaviour require device testing; automated checks do not replace it.

The browser receives the front-end source. Future paid access must be enforced by a backend; neither a private GitHub repository nor a hidden URL supplies that protection.

## Product and development

Sitwat Jaffar defined the academy use case, branding and iterative product requirements. Implementation and documentation were developed with AI assistance. The case study describes the actual design decisions and remaining work; this project does not claim measured student outcomes or production security.

## Rights and attribution

No open-source licence has been selected for the application. Do not assume it is licensed for unrestricted redistribution. The bundled Google Fonts retain their included SIL Open Font License notices. See [third-party notices](THIRD_PARTY_NOTICES.md).
