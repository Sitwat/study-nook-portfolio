# Case study: making uncertainty visible

## The problem

Students can tick a syllabus item as finished while still having questions about it. A binary checklist hides that uncertainty. The academy also teaches several subjects, making a single aggregate completion percentage difficult to act on.

## The product response

Study Nook introduces three preparation states and a short note beside each topic. Coverage stays separate for each subject. Exam countdowns connect that view to the student’s available time, while a timetable and reminders help turn it into a plan.

The visual brief was deliberately specific: matte matcha green, warm cream and brown, rounded typography, quiet click sounds, and an opening scene with stationery and small study doodles. The interface was iterated from the academy owner’s feedback. Mobile work added larger touch targets, safe-area spacing, bottom navigation and 16px form text.

## Decisions worth discussing in an interview

1. **Three states instead of one:** the model distinguishes confidence from completion; coverage reports reflect that distinction.
2. **Leaf-based totals:** parent controls are shortcuts, so parent groups do not inflate the coverage denominator.
3. **Local-first prototype:** `localStorage` and a service worker make the main study flow work without a backend. The cost is device-bound data and no recovery account.
4. **Separate delivery formats:** a Home Screen web app avoids app-store distribution, while a local Android wrapper gives an APK option. Both have explicit installation/testing limits.
5. **Source visibility versus access control:** a browser app delivers its front-end code to the device. Payment enforcement belongs on a server, not in obfuscated JavaScript.

## Evidence available

The repository contains application tests, a static-host package command, an Android build helper and a manual device-test checklist. The original web prototype was published for owner testing. No learner study, retention metric or physical-device test result is claimed here.

## Ownership and AI assistance

Sitwat Jaffar supplied the teaching context, feature requirements, visual direction and iterative review. AI assistance was used in implementation, syllabus-checklist preparation, tests and documentation. Before presenting the project in an interview, practise explaining the state model, coverage denominator, offline cache and the limitations above in your own words.

## Next work

- Complete and record physical iPhone and Android test sessions.
- Add portable backups before relying on the app for important study notes.
- Integrate a durable backend and authenticated student access.
- Define and implement reconnect sync and its conflict rules.
- Review the syllabus checklist with a subject teacher before student release.
