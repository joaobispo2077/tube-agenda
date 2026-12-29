# TubeAgenda · Chrome Web Store submission kit

Prepared for TubeAgenda 0.4.0 in English. This draft reflects the original release. Review it against the release candidate before use. This is a preparation kit. No Chrome Web Store item has been submitted.

## Before submitting

- **Publisher account.** Use the intended publisher in the [Developer Dashboard](https://chrome.google.com/webstore/devconsole). Check [registration and its one-time fee](https://developer.chrome.com/docs/webstore/register), [verified contact email](https://developer.chrome.com/docs/webstore/set-up-account), [2-Step Verification](https://developer.chrome.com/docs/webstore/program-policies/two-step-verification), and [trader status](https://developer.chrome.com/docs/webstore/program-policies/trader-verification-faq). Only the publisher can decide their status. Check which contact details the store will make public.
- **Review Studio access.** The extension reads the channel’s webpage. Refresh can click through native list pages, and checking times can trigger hover events. [YouTube’s Terms, Permissions and Restrictions, item 3](https://www.youtube.com/static?template=terms) restrict automated access. Confirm the intended use is permitted before submission, including any necessary authorization. If unresolved, review a manual navigation alternative. Signing in to Studio alone does not settle this question.
- **Review consent.** The listing highlights local processing. Version 0.4.0 starts enabled and has no separate consent prompt. Check the disclosure and consent guidance in [privacy review notes](submission/privacy-review.md) before certifying. If product changes are needed, publish a new tested build through the project’s normal release process and refresh this kit.
- **Test in desktop Chrome.** Follow [the reviewer steps](submission/test-instructions.txt) on a test channel before submission. The package passed automated Chromium testing on mock Studio pages. The screenshots use the fictional travel channel from the README. No real channel data or credentials are included.

## Package

For the first upload, use only **[package/tube-agenda-0.4.0.zip](https://github.com/joaobispo2077/tube-agenda/releases/download/v0.4.0/tube-agenda-0.4.0.zip)**. The extension ZIP already contains manifest.json at its root. If a TubeAgenda item already exists, use its package update flow and check the version before uploading.

The inner ZIP matches the [GitHub release](https://github.com/joaobispo2077/tube-agenda/releases/tag/v0.4.0), the publisher’s [SHA256SUMS](https://github.com/joaobispo2077/tube-agenda/releases/download/v0.4.0/SHA256SUMS) and the locally tested package. The release is unchanged. It includes the original icon. The separate store icon below uses the same design with transparent margins.

## Store listing

| Dashboard field | Prepared value |
| --- | --- |
| Name from manifest | TubeAgenda |
| Summary from manifest | View scheduled Videos and Shorts in a calendar inside YouTube Studio and open an upload to reschedule it. |
| Detailed description | [Copy the plain text](submission/description.txt) |
| Category | Productivity → Workflow & Planning |
| Language | English |
| Homepage | https://github.com/joaobispo2077/tube-agenda |
| Support | https://github.com/joaobispo2077/tube-agenda/issues |
| Privacy policy | https://github.com/joaobispo2077/tube-agenda/blob/main/PRIVACY.md |
| Store icon | [128 × 128 PNG](promotional/store-icon-128.png) |
| Small promo tile | [440 × 280 PNG](promotional/small-440x280.png) |
| Marquee | [1400 × 560 PNG](promotional/marquee-1400x560.png) |

Use these five 1280 × 800 PNGs in numerical order. They use the packaged extension and the README’s fictional channel. The promotional illustrations are separate from these screenshots.

1. [Monthly overview](screenshots/01-month.png)
2. [Day details and publishing times](screenshots/02-publishing-times.png)
3. [Shorts thumbnails](screenshots/03-shorts.png)
4. [Refresh across two pages](screenshots/04-refresh.png)
5. [Drafts below the calendar](screenshots/05-drafts.png)

[Google’s listing instructions](https://developer.chrome.com/docs/webstore/cws-dashboard-listing) and [graphic specifications](https://developer.chrome.com/docs/webstore/images) cover these fields. The promotional video and verified publisher site are optional. Leave them blank unless you have a suitable video or verified domain.

## Privacy, distribution and review

1. Use the [privacy review notes](submission/privacy-review.md) and linked plain-text fields. Check the live form before making the declarations.
2. Suggested [distribution](https://developer.chrome.com/docs/webstore/cws-dashboard-distribution) is free and public for discovery. Confirm the intended regions. The interface is in English. Reading Studio rows and dates can depend on Studio’s language and layout.
3. Add [test instructions](submission/test-instructions.txt) in the [reviewer field](https://developer.chrome.com/docs/webstore/cws-dashboard-test-instructions). Do not share personal Google credentials. Save a draft while review items remain open.
4. When authorized to submit, choose [deferred publishing](https://developer.chrome.com/docs/webstore/publish) if you want a final launch decision after review. Under that option the publisher must return to publish the approved item.
