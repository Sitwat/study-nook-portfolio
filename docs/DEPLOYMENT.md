# Deploy and install

Run `npm run package:web`. Upload `dist/study-nook-web.zip` to a static HTTPS host such as Cloudflare Pages. The web directory works at either the domain root or a subdirectory because assets and the manifest use relative paths.

This edition has no enrollment gate. Publish a sample-content portfolio edition for public review; integrate authenticated access before an academy rollout.

On iPhone, open the hosted link in Safari, use Share → Add to Home Screen, keep Open as Web App enabled if offered, and add it. Launch the installed icon while online and wait for offline readiness before testing airplane mode.

On Android, open the web app in Chrome and choose Install app or Add to Home screen from the menu, or use an APK built from this source. These are separate installations and have separate storage.

Keep the deployment origin stable once students use it: browser storage belongs to its origin. A change of host does not automatically move local notes to the new address. Browser-managed cache/storage is not a permanent backup.

The Android build creates a fresh local test key if needed. Preserve it for compatible updates to your own test APKs. Never publish the `.signing` folder, its password or keystore. Production release signing and paid-student access are separate work.
