# Testing

Run `npm run check` and `npm test` with Node.js 20+.

The tests execute the actual application handlers inside a small DOM adapter. They cover syllabus IDs/counts, parent-to-child status changes, subject isolation, mixed progress, persistence across fresh sessions, escaping note text, countdown expiry/date handling, invalid timetable times, the offline asset inventory and offline navigation fallback.

These are application/handler checks. They do not render CSS, run a real service worker in Safari, install an APK or emulate a phone. GitHub Actions runs the same checks on pushes and pull requests; a new repository has no CI results until the first workflow actually runs.

## Device checklist

- [ ] Open both subjects and expand/collapse a topic.
- [ ] Change a child status and confirm the group becomes mixed.
- [ ] Set a whole group’s status and inspect its children and coverage.
- [ ] Save a note, close the app, reopen and verify it persists.
- [ ] Add/edit/remove an exam and confirm subject-specific countdowns.
- [ ] Use date and time controls with the keyboard open.
- [ ] Add a reminder and observe it while the app is open.
- [ ] Reject a timetable entry whose end precedes its start.
- [ ] Test portrait, landscape, screen cutouts and bottom navigation.
- [ ] For the web app, launch once online, wait for offline readiness, close and relaunch in airplane mode.
- [ ] For Android, install the built APK, then repeat the same flow offline.

Record the device model, OS/WebView/browser version, date, result and failures in an issue. Keep real student names and study notes out of public screenshots.
