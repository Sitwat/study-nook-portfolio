# Architecture

Study Nook currently has two delivery formats sharing the same front-end behaviour: an installable static web app and an Android wrapper that bundles the app’s assets.

```mermaid
flowchart LR
    Student[Student] --> UI[HTML and responsive CSS]
    Curriculum[Syllabus data with stable IDs] --> App[Application JavaScript]
    UI <--> App
    App <--> Local[Device localStorage]
    Worker[Service worker] --> Cache[Cached shell, scripts and fonts]
    Cache --> UI
    Android[Java WebView wrapper] --> Bundled[Bundled copy of the web assets]
    Bundled --> UI
```

## Data and updates

The curriculum defines subjects, topic groups and revision items. Preparation states are stored by stable item ID, separately from labels. State includes the student’s name, progress, notes, reminders, timetable blocks, exam dates and sound preference.

A parent status change updates all of its children. If child statuses differ, the parent displays mixed progress. Coverage uses leaf items only, preventing a parent and its children from being counted twice. Each subject filters its own items and exams.

## Offline tradeoff

The web app installs a cache after an initial online visit. Navigations try the network and fall back to the cached shell; local scripts, styles and fonts are available from the installation cache. This supports a quiet classroom/offline workflow without a server dependency. It does not provide cloud backup or synchronisation. Bump the cache name when publishing changed assets and test updates with an existing installation.

The Android build embeds the HTML, scripts, styles and fonts. Its Java wrapper serves assets through a fixed HTTPS-style origin. File/content access is disabled, remote navigation opens an external browser, and no JavaScript bridge is exposed. The wrapper requests no network permission. This is a small local application, not a hosted-authentication client.

## Future server work

A hosted version needs durable enrollment records, server-enforced subject entitlements and session handling. Offline access needs an explicit expiry/revalidation policy. Sync needs stable record identifiers, timestamps/versioning and defined conflict behaviour. These are planned requirements, not current features.
