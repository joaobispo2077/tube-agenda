# TubeAgenda privacy policy

Effective December 29, 2026

TubeAgenda adds a calendar to the Videos and Shorts tabs in YouTube Studio. It uses your existing Studio session. The extension runs in your browser and has no developer-operated server, analytics, or advertising.

## What the extension reads

While enabled on `studio.youtube.com`, TubeAgenda checks the page address and watches for page changes so it can show the calendar controls in the right place.

- On the Videos and Shorts tabs, it uses the channel identifier, selected tab, filters, and sort order to keep schedules separate.
- It reads the upload list to identify scheduled videos and drafts. This includes titles, video IDs, editor links, visibility, dates, publishing times, thumbnail addresses, and page ranges. Some entries may be private or unpublished.
- It uses Studio’s scheduling tooltips to find missing times, including when you hover over or focus a scheduled row. It reads your browser’s time zone to label the calendar.

TubeAgenda does not read your passwords or sign-in cookies, request a separate Google login, or access your browser’s history database.

## How the data is used

TubeAgenda uses this information to display daily counts, previews, publishing times, drafts, and links to Studio’s editor. When you refresh a month or open a day, it may navigate between Studio list pages and request scheduling tooltips. You decide whether to save any changes in Studio.

Studio loads pages and editor links from YouTube. Thumbnail view may request images from YouTube’s image servers (`ytimg.com`) using the HTTPS addresses Studio supplies. These requests go to Google or YouTube and may include video identifiers and network information such as your IP address. Their handling is covered by [Google’s privacy policy](https://policies.google.com/privacy).

TubeAgenda does not send your schedule to its developer, sell your information, or share it with advertisers or data brokers. TubeAgenda’s use and transfer of user data complies with the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/policies#protecting-user-privacy), including the [Limited Use requirements](https://developer.chrome.com/docs/webstore/program-policies/limited-use).

## Storage and controls

- The extension keeps schedule and draft details in the Studio tab’s memory. Turning TubeAgenda off, closing the tab, or reloading it clears those details. An enabled extension can read the list again after a reload.
- Only the on/off setting and the choice of titles or thumbnails are saved in the extension’s local browser storage. You can change them with the toolbar icon and calendar controls. Removing TubeAgenda clears these preferences.
- Your videos and publishing settings stay in YouTube Studio. Removing TubeAgenda does not change them. Your browser and YouTube manage their own caches and history separately.

## Questions

Open a [GitHub issue](https://github.com/joaobispo2077/tube-agenda/issues) for general questions. Issues are public. Omit private titles, channel details, signed image links, and account information.
