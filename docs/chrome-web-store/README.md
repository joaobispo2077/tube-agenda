# TubeAgenda · Chrome Web Store submission kit

English listing draft for the manual import build. **Submission is on hold.** This kit does not cover the embedded Studio calendar in releases through v0.4.0.

## Before submitting

- **Package** · Use a tested manual import ZIP published through the project’s [release workflow](https://github.com/joaobispo2077/tube-agenda/releases). Verify the ZIP against the release’s `SHA256SUMS`. Check the version, `manifest.json` at the archive root, `storage` as the only permission and the absence of content scripts and host permissions. If no matching release exists yet, wait for semantic-release. Keep earlier ZIPs out of this submission.
- **Publisher** · Check [registration](https://developer.chrome.com/docs/webstore/register), [contact email](https://developer.chrome.com/docs/webstore/set-up-account), [2-Step Verification](https://developer.chrome.com/docs/webstore/program-policies/two-step-verification) and [trader status](https://developer.chrome.com/docs/webstore/program-policies/trader-verification-faq) for the intended [Developer Dashboard](https://chrome.google.com/webstore/devconsole) account. Review the contact details that will become public.
- **Consent and access** · Review the [privacy fields and checks](submission/privacy-review.md). Keep the disclosure at the top of the listing. Verify the policy link is public and covers the submitted build. All Studio navigation and copying should remain in the user’s hands.
- **Desktop Chrome** · Run the [reviewer steps](submission/test-instructions.txt) with the packaged extension. The fictional sample rows require no Studio account. Confirm the screenshots and listing match the release before uploading.

## Store listing

| Dashboard field | Prepared value |
| --- | --- |
| Name from manifest | TubeAgenda |
| Summary from manifest | Build a monthly calendar from YouTube Studio pages you paste. View Videos and Shorts locally, with no extra sign-in. |
| Detailed description | [Copy the plain text](submission/description.txt) |
| Category | Productivity → Workflow & Planning |
| Language | English |
| Homepage | https://github.com/joaobispo2077/tube-agenda |
| Support | https://github.com/joaobispo2077/tube-agenda/issues |
| Privacy policy | https://github.com/joaobispo2077/tube-agenda/blob/main/PRIVACY.md |
| Store icon | [128 × 128 PNG](promotional/store-icon-128.png) |
| Small promo tile | [440 × 280 PNG](promotional/small-440x280.png) |
| Marquee | [1400 × 560 PNG](promotional/marquee-1400x560.png) |

Use the five 1280 × 800 screenshots of the README’s fictional travel channel in this order.

1. [Monthly calendar](screenshots/01-month.png)
2. [Day details and available times](screenshots/02-publishing-times.png)
3. [Shorts with local thumbnails](screenshots/03-shorts.png)
4. [Add a page by pasting rows](screenshots/04-refresh.png)
5. [Drafts below the calendar](screenshots/05-drafts.png)

See Google’s [listing instructions](https://developer.chrome.com/docs/webstore/cws-dashboard-listing) and [graphic specifications](https://developer.chrome.com/docs/webstore/images).

## Privacy, distribution and review

1. Compare the [privacy review notes](submission/privacy-review.md) with the live form and the final package before certifying anything.
2. Confirm regions and [distribution](https://developer.chrome.com/docs/webstore/cws-dashboard-distribution). The interface is in English. Parsing copied rows can depend on Studio’s language and layout.
3. Paste the [test instructions](submission/test-instructions.txt) into the [reviewer field](https://developer.chrome.com/docs/webstore/cws-dashboard-test-instructions). Keep the spaces around the vertical bars in the sample rows. Never share account credentials.
4. Keep the item in draft until submission is authorized. [Deferred publishing](https://developer.chrome.com/docs/webstore/publish) allows the publisher to decide when to launch after approval.
