# Privacy practices · Manual import build

Draft answers for the publisher to verify against the final ZIP and the live [Chrome Web Store privacy fields](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy). No certifications have been made.

## Dashboard text

| Field | Copy or choose |
| --- | --- |
| Single purpose | [Purpose statement](single-purpose.txt) |
| `storage` | [Local storage justification](storage.txt) |
| Site access | None requested. [Explanation if asked](studio-access.txt) |
| Remote code | No. [Explanation](remote-code.txt) |
| Privacy policy | https://github.com/joaobispo2077/tube-agenda/blob/main/PRIVACY.md |

## What to disclose

- **Website content** covers the pasted Studio text. It may contain private or unpublished titles, dates, publishing times, visibility, drafts, video IDs, editor links, page ranges and other copied text. Include manually entered rows and optional local image files in the description of data handling. The calendar processes them in tab memory.
- **Other categories** depend on the current form. The extension does not ask for channel IDs, names, sign-in details or account profiles. A title or chosen image may still identify someone. Check the live definition of personal information before certifying. There is no browsing history collection, interaction tracking, clipboard monitoring or automatic reading of site content.
- Only the accepted disclosure version and preview choice are stored locally. Closing or reloading a tab clears its imported pages and images. **Clear pages** clears the selected list. **Turn off** revokes consent and clears imports across open calendars.
- No developer server, analytics or ad service receives imports. The extension does not fetch thumbnails. Opening an external link is a user action. The browser then contacts the chosen destination, and a Studio editor URL includes the video ID.

## Verify before submission

1. Preserve the opening disclosure in the [listing](description.txt). Check the public privacy link and review the [User Data FAQ](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq) and [prominent disclosure guidance](https://developer.chrome.com/docs/webstore/troubleshooting#user-data-policy---prominent-disclosure). Local handling still matters.
2. Test a clean install and an upgrade from the old enabled build. Before **Allow and continue**, the user must see the data types, purpose, retention, sharing and controls. **Not now** must leave imports unavailable. Check revocation in two open calendars and verify that reopening the extension requires consent again.
3. Inspect the packaged manifest and network activity. No host permission, content script, automated pagination, tooltip events, remote images or Studio API requests should be present. Users navigate and copy pages themselves. Review [YouTube’s Terms, Permissions and Restrictions](https://www.youtube.com/static?template=terms) before changing that boundary.
4. Confirm the final product and any related services meet the [Limited Use requirements](https://developer.chrome.com/docs/webstore/program-policies/limited-use), including no sale of data, unrelated uses or credit decisions, before accepting the declarations. Chrome review and YouTube authorization are separate matters.
