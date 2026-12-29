<div align="center">
  <img src="extension/icons/128.png" width="64" height="64" alt="">
  <h1>TubeAgenda</h1>
  <p><strong>A monthly calendar for your scheduled Videos and Shorts, right inside YouTube Studio.</strong></p>
  <p>
    <a href="https://github.com/joaobispo2077/tube-agenda/releases/latest"><strong>Download from GitHub Releases</strong></a>
    &nbsp; · &nbsp; <a href="#install-in-chrome-or-vivaldi">Install</a>
    &nbsp; · &nbsp; <a href="docs/guide.md">GIF walkthroughs</a>
  </p>
</div>

Three uploads on Thursday and nothing on Friday? Select a day to check titles and publishing times. Open a title to move it in Studio, then **Refresh** to confirm the new date.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/calendar.png">
  <img src="docs/media/demo.gif" alt="TubeAgenda shows a month of video thumbnails, opens Thursday’s three publishing times, then switches between titles and thumbnails.">
</picture>

## Install in Chrome or Vivaldi

1. Open the [latest GitHub Release](https://github.com/joaobispo2077/tube-agenda/releases/latest). Under **Assets**, download `tube-agenda-<version>.zip`. Skip the **Source code** archives.
2. Extract the ZIP to a folder you’ll keep. Check that it contains `manifest.json`.
3. Open `chrome://extensions` or `vivaldi://extensions` in the address bar. Turn on **Developer mode**, click **Load unpacked**, and select that folder.
4. Reload [YouTube Studio](https://studio.youtube.com/). Go to **Content**, choose **Videos** or **Shorts**, then click **Calendar**.

[Watch the installation](docs/guide.md#install-from-github-releases) · [Update TubeAgenda](docs/guide.md#update-tubeagenda)

## Plan your month

- **[Check a whole month](docs/guide.md#check-a-whole-month)** · Sort by **Date** in Studio and click **Refresh** in Calendar. A **Partial schedule** warning means some uploads may be missing.
- **[Preview your lineup](docs/guide.md#see-thumbnails-and-publishing-times)** · Switch between titles and thumbnails. Click a busy day to see all its uploads.
- **[Find drafts](docs/guide.md#find-drafts)** · Expand **Drafts** below the calendar to see unfinished uploads from the pages checked.

**[Privacy policy](PRIVACY.md)** · TubeAgenda reads your Studio upload list locally and saves only your on/off setting and preview choice. Thumbnail images come from YouTube. Click the toolbar icon to turn TubeAgenda off or back on.

<details>
<summary>Development and releases</summary>

Use Node.js 24.10 or newer.

```sh
npm ci --ignore-scripts
npx playwright install --no-shell chromium
npm run check
```

The browser test loads the packaged extension against mock Studio pages. Pull requests to `main` must pass the [quality gate](https://github.com/joaobispo2077/tube-agenda/actions/workflows/ci.yml).

Promote a passing commit from `main` to `release` to publish. [Conventional Commits](AGENTS.md) determine the version. Semantic-release publishes the versioned extension ZIP and `SHA256SUMS`.

</details>
