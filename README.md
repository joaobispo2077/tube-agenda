# TubeAgenda

See scheduled Videos and Shorts on a monthly calendar in YouTube Studio. Select a day to see titles and publishing times, then open a title to reschedule it in Studio.

## Install in Vivaldi or Chrome

1. Open the [latest release](https://github.com/joaobispo2077/tube-agenda/releases/latest) and download **tube-agenda-VERSION.zip** under **Assets**. Extract it to a folder you’ll keep.
2. Open `vivaldi://extensions` or `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the extracted folder containing `manifest.json`. Keep Developer mode on.
4. Reload [YouTube Studio](https://studio.youtube.com/). Open **Content → Videos** or **Shorts**, then select **Calendar**.

Switch between **Titles** (default) and **Thumbnails**. Each day shows up to three thumbnails. Select the day to see all uploads. If an image is unavailable, its title appears instead.

Click **Refresh** to check the displayed month. Sort by **Date** for the fastest scan. TubeAgenda stops at the month boundaries and returns to your starting page. Other sort orders can require scanning up to 40 pages. **Partial schedule** means some uploads may be missing.

Expand **Drafts** below the calendar to see drafts on the pages checked. Refresh replaces this list without scanning extra pages. Drafts never count toward a day's scheduled uploads.

Use the toolbar icon to turn TubeAgenda on or off. It uses your existing Studio session, keeps uploads in memory, and saves only the on/off setting and your last preview choice across Videos and Shorts.

## Development

With Node.js 24.10 or newer, run `npm ci --ignore-scripts`, `npx playwright install --no-shell chromium`, then `npm run check`. The browser test loads the packaged extension against sample Studio pages without signing in.

Pull requests to `main` must pass **Quality gate**. Promote a passing commit from `main` to `release` to publish automatically. Conventional Commits determine the version (`fix:` for a patch, `feat:` for a minor release). The release ZIP includes the calculated version and ships with `SHA256SUMS`.
