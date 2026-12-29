# TubeAgenda privacy policy

TubeAgenda builds a monthly calendar for Videos and Shorts. It has no developer-operated server, advertising or analytics. The way it reads your schedule depends on the build you use.

## Calendar tab with manual import

**You choose what to share with the extension.** The toolbar button opens or returns to a TubeAgenda tab. Before your first import, the extension explains its data use and asks you to select **Allow and continue**. Choose **Not now** to leave it off. An older version’s on/off setting does not count as consent.

### What the calendar uses

- TubeAgenda processes the text you paste or type, which may include private or unpublished information. It looks for titles, visibility, dates, publishing times, draft status, optional video IDs or Studio editor links, and page ranges. It uses these to organize pages, count scheduled uploads by day and show details and editor links. Copy only the rows you need.
- If you select local image files, the calendar uses them as thumbnail previews. It does not fetch thumbnails from YouTube.
- The extension has no site access. It cannot read Studio pages, operate pagination controls or monitor your clipboard. The toolbar looks for TubeAgenda’s own calendar tab so you can return to your imports.

### Where your data goes

TubeAgenda processes imports and images in the calendar tab on this device. It does not transmit them to the developer or any outside service. Only the version of the disclosure you accepted and your preview preference are saved in local extension storage.

If you choose to open a link, your browser contacts that site. An editor link includes the video ID. YouTube and GitHub handle these visits under [Google’s privacy policy](https://policies.google.com/privacy) and [GitHub’s privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement), respectively.

### Your controls

- **Clear pages** clears the selected Videos or Shorts list in the current calendar tab. Closing or reloading the tab clears both lists and their local images.
- **Turn off** withdraws consent and clears imports across open TubeAgenda tabs. Your preview choice stays saved. To opt back in, review the disclosure and select **Allow and continue**.
- Removing the extension clears its local settings. These controls leave your original files, clipboard, browser history and uploads in Studio unchanged. Your browser and operating system manage their own history and clipboard separately.

## Earlier releases through v0.4.0

The older embedded calendar starts enabled. On `studio.youtube.com` it reads the page address and observes page changes. It uses the channel ID, selected tab, filters and sort order to keep schedules separate. It reads upload titles, video IDs, editor links, visibility, dates, publishing times, thumbnail addresses, page ranges and drafts, including private or unpublished information. It uses the browser’s time zone to label the calendar.

These releases can navigate Studio list pages and trigger or read scheduling tooltips to show counts, times and previews. They can also read tooltips when you hover over or focus a scheduled row. Studio pages and editor links load from YouTube. Thumbnail previews may load from `ytimg.com`. Requests can include video identifiers and your IP address and are covered by [Google’s privacy policy](https://policies.google.com/privacy).

The embedded calendar keeps uploads in the Studio tab’s memory. Switching it off via the toolbar, reloading or closing that tab clears the data. An enabled extension can read the list again after reload. Only the on/off and preview settings are saved locally until you remove the extension.

## All versions

TubeAgenda does not read passwords or sign-in cookies, request a separate Google login, sell data or share it with advertisers or data brokers. TubeAgenda’s use and transfer of user data complies with the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/policies#protecting-user-privacy), including the [Limited Use requirements](https://developer.chrome.com/docs/webstore/program-policies/limited-use).

For general questions, open a [GitHub issue](https://github.com/joaobispo2077/tube-agenda/issues). Issues are public. Omit private titles, channel details, signed image links and account information.
