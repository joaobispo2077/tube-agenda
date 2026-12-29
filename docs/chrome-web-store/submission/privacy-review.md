# Privacy practices · TubeAgenda 0.4.0

These notes describe the tested package. They are suggestions for the publisher to review against the live form. No certifications have been made.

## Dashboard text

| Field | Copy or choose |
| --- | --- |
| Single purpose | [Copy the purpose statement](single-purpose.txt) |
| storage | [Copy the local storage justification](storage.txt) |
| Site access | [Copy the Studio justification](studio-access.txt) if the form asks for host access. The content script matches only https://studio.youtube.com/* in the top frame. |
| Remote code | No. [Explanation](remote-code.txt) |
| Privacy policy link | https://github.com/joaobispo2077/tube-agenda/blob/main/PRIVACY.md |

## Data use

Read the [Chrome Web Store privacy fields](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy) and [User Data FAQ](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq). Local processing still needs disclosure. Keep the public listing, privacy policy and form consistent.

- **Website content** applies to the Studio list, including private or unpublished titles, video IDs, visibility, dates, times, thumbnail addresses, drafts and editor links.
- **Web history** is a conservative selection for use of the active Studio URL, filter and sort context. The extension does not read the browser history database or build a log of visited websites.
- **Personally identifiable information** is a conservative selection for the current channel ID, which can identify a creator. It separates calendars in memory. The extension does not request names, email addresses or an account profile.
- **User activity** needs a check against the form’s wording. TubeAgenda responds to hover and focus on scheduling controls and can trigger tooltip events to find times. It does not log a clickstream, record keystrokes or track users across sites. Disclose this category if the form includes transient interaction handling.
- The code does not request passwords, cookies, payment information, health information, location or personal communications. The extension does not use the history, cookies, identity or tabs permissions.

The browser keeps two local preferences. Upload data stays in the Studio tab’s memory. When pages, thumbnails or editor links load, the browser can send ordinary HTTPS requests to YouTube or Google, including IP address and requested resource identifiers. No developer server receives the schedule. There are no analytics or ad services.

## Publisher checks

Confirm the final implementation and any related services before accepting the data use statements, including no sale of data, no unrelated use and no use for credit decisions. See [Limited Use](https://developer.chrome.com/docs/webstore/program-policies/limited-use).

The first two paragraphs of [the listing](description.txt) explain the core feature and its use of Studio data. Preserve this disclosure. Chrome’s [troubleshooting guidance](https://developer.chrome.com/docs/webstore/troubleshooting#user-data-policy---prominent-disclosure) discusses prominent disclosure on the listing. Its [User Data FAQ, question 10](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq) also describes a separate in-product consent step for prominent disclosure. Version 0.4.0 has a toolbar toggle and starts enabled. It has no first-use consent screen. Confirm the applicable consent flow before submission. The conservative option is to require an explicit first-use opt-in before reading channel information.

Also review the [automated access provision in YouTube’s Terms](https://www.youtube.com/static?template=terms) for Studio list pagination and tooltip checks. The extension does not use the YouTube Data API. A Chrome Web Store review does not grant permission from YouTube.
