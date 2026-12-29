<div align="center">
  <img src="extension/icons/128.png" width="64" height="64" alt="">
  <h1>TubeAgenda</h1>
  <p><strong>Turn the YouTube Studio rows you paste into a monthly calendar for Videos and Shorts.</strong></p>
  <p>
    <a href="#install-in-chrome-or-vivaldi"><strong>Install</strong></a>
    &nbsp; · &nbsp; <a href="docs/guide.md">Creator guide</a>
    &nbsp; · &nbsp; <a href="PRIVACY.md">Privacy policy</a>
  </p>
</div>

Three videos on Thursday and nothing on Friday? Open TubeAgenda from your browser toolbar, paste one or more pages of uploads, and see which days have room. Click a date to check titles and available publishing times.

![TubeAgenda’s monthly calendar with local travel thumbnails and daily upload counts.](docs/chrome-web-store/screenshots/01-month.png)

## Install in Chrome or Vivaldi

**Check the version first.** This guide covers the manual import build on `main`. Releases through v0.4.0 used an embedded calendar with automatic Studio access. If the latest release still uses that design, [build from source](#build-from-source) to try the new calendar.

1. Open [GitHub Releases](https://github.com/joaobispo2077/tube-agenda/releases). Under **Assets** for a release with manual import, download `tube-agenda-<version>.zip`. Skip the **Source code** archives.
2. Extract the ZIP to a folder you’ll keep. Open `chrome://extensions` or `vivaldi://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and choose the folder containing `manifest.json`. Open TubeAgenda from the Extensions menu or toolbar.

**Before you import** · TubeAgenda asks for consent to process pasted titles, dates, times, drafts, video IDs or links and optional local images in the calendar tab. It saves only your consent version and preview choice. Closing or reloading the tab clears your imports. No site access or extra sign-in is required.

## Plan your month

- **[Combine pages](docs/guide.md#combine-pages)** · Choose Videos or Shorts. Copy rows yourself, select **Add page**, and paste. Only pages you add count toward the totals.
- **[Check a day](docs/guide.md#check-a-day)** · Review titles and times, add local thumbnails, and open an editor link if supplied. Save any changes in Studio.
- **[Update your calendar](docs/guide.md#update-your-calendar)** · Copy changed rows again and replace the corresponding page. **Turn off** clears imports across all calendar tabs and revokes consent.

## Build from source

With Node.js 24.10 or newer, run these commands from the repository root.

```sh
npm ci --ignore-scripts
npx playwright install --no-shell chromium
npm run check
```

Load `dist/unpacked` using step 3 above. Pull requests to `main` must pass the [quality gate](https://github.com/joaobispo2077/tube-agenda/actions/workflows/ci.yml). Promoting a passing commit to `release` lets semantic-release calculate the version from [Conventional Commits](AGENTS.md) and publish the ZIP and `SHA256SUMS`.
