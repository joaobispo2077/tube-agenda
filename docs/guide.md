[← TubeAgenda](../README.md) · [Latest release](https://github.com/joaobispo2077/tube-agenda/releases/latest)

# TubeAgenda creator guide

Start with a week that has three videos on Thursday and none on Friday. Find the gap, check the times, and move one upload without leaving YouTube Studio.

| I want to… | Jump to |
| --- | --- |
| Get started | [Install](#install-from-github-releases) · [Open the calendar](#open-videos-or-shorts) |
| Plan a month | [Change months](#find-a-month) · [Check more pages](#check-a-whole-month) · [See thumbnails and times](#see-thumbnails-and-publishing-times) |
| Manage uploads | [Reschedule](#reschedule-a-video) · [Find drafts](#find-drafts) |
| Manage the extension | [Turn it off or on](#turn-tubeagenda-off-or-on) · [Update](#update-tubeagenda) |

Expand any **Watch** section for a looping GIF. The demos use TubeAgenda with a fictional travel channel, illustrated thumbnails, and simulated Studio, browser, and file manager screens.

## Install from GitHub Releases

1. Open the [latest release](https://github.com/joaobispo2077/tube-agenda/releases/latest) and expand **Assets**. Choose the file named `tube-agenda-<version>.zip`, such as `tube-agenda-0.4.0.zip`. GitHub’s **Source code** archives are for development.
2. Extract the ZIP to a permanent folder. On Windows, right-click the file and choose **Extract All**.
3. Type `chrome://extensions` in Chrome or `vivaldi://extensions` in Vivaldi. Turn on **Developer mode**.
4. Click **Load unpacked**. Select the folder where you can see `manifest.json` alongside `icons` and `calendar.js`. The TubeAgenda card should appear.
5. Keep the folder in place and Developer mode on. Reload any open [Studio](https://studio.youtube.com/) tab.

<details>
<summary>Watch · Install from the release ZIP in Chrome (13 seconds)</summary>

![Download the packaged ZIP under Assets, extract it, enable Developer mode, click Load unpacked, and select the folder containing manifest.json.](media/install.gif)

</details>

**Manifest missing?** Open the extracted folder and check for another folder inside it. Select the one that directly contains `manifest.json`. See the [Chrome instructions](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world#load-unpacked) or [Vivaldi instructions](https://help.vivaldi.com/desktop/appearance-customization/extensions/) for browser-specific help.

## Open Videos or Shorts

1. In [YouTube Studio](https://studio.youtube.com/), choose **Content → Videos → Calendar**.
2. Select **List** to return to Studio’s table.
3. Switch to **Shorts** and select **Calendar**. Each tab has its own schedule, so a free day in Videos may still have Shorts.

<details>
<summary>Watch · Switch from the Videos calendar to Shorts (12 seconds)</summary>

![Open Calendar in Videos, return to List, switch to Shorts, and open the Shorts calendar.](media/open.gif)

</details>

## Find a month

Use the arrows beside the month name to move back or forward. Click **Today** to return to the current month. The highlighted date marks today.

<details>
<summary>Watch · Jump to March, back to February, and then to today (10 seconds)</summary>

![The arrows change months and Today returns to the highlighted date in the current month.](media/month.gif)

</details>

## Check a whole month

**Partial schedule** means an empty date could still have uploads on another page.

1. In **List**, clear any filters you don’t need and sort by **Date**.
2. In **Calendar**, go to the month you want and click **Refresh**.
3. Wait for **Month checked** or **All scheduled uploads**. TubeAgenda returns to your starting page. In the example, February spans two pages, so it skips the third page of older videos.

<details>
<summary>Watch · Fill the missing days from a second page (7 seconds)</summary>

![Refresh changes Partial schedule to Month checked, fills early February, and reports two pages checked.](media/refresh.gif)

</details>

When Studio’s date order is clear, TubeAgenda stops at the month boundaries. Otherwise, it may check up to 40 pages. If a warning remains, treat the counts as incomplete and verify open dates in **List**.

## See thumbnails and publishing times

1. Switch from **Titles** to **Thumbnails**. Each day fits up to three images. A missing image falls back to its title.
2. Click a day with uploads. Its badge counts every confirmed upload, including those behind **+ more**. The day view shows full titles and checks for missing publishing times.
3. Close the day and select **Titles** to switch back. TubeAgenda remembers your last choice across both tabs.

<details>
<summary>Watch · Reveal all three Shorts on a busy day (12 seconds)</summary>

![Switch to thumbnail previews, open February 11 to see Shorts at 08:30, 12:15, and 18:00, then return to titles.](media/previews.gif)

</details>

**Time unavailable?** Open the title to verify its schedule in Studio. The calendar uses Studio’s dates and shows your browser time zone above the grid.

## Reschedule a video

1. Open a busy day and select the title you want to move. TubeAgenda opens Studio’s editor in a new tab.
2. Open **Visibility** and keep the video private until publication. Under **Schedule**, choose the new date and time, check the time zone, and save the change in Studio.
3. Return to the calendar and click **Refresh**. In the example, *The Alaska trail* moves to Friday at 12:15, leaving two videos on Thursday.

<details>
<summary>Watch · Move one Thursday upload to Friday (17 seconds)</summary>

![Open The Alaska trail from February 11, save February 12 in Studio, return to the calendar, and refresh to confirm the new date.](media/reschedule.gif)

</details>

If you see **List unchanged**, reload Studio and open Calendar again. See [YouTube’s scheduling instructions](https://support.google.com/youtube/answer/1270709?hl=en) for more on editing a scheduled upload.

## Find drafts

Scroll below the grid and expand **Drafts**. Click a linked title to open it. For a plain-text title, switch to **List**, go to the indicated page, and choose **Edit draft**.

<details>
<summary>Watch · Find a draft below the calendar (10 seconds)</summary>

![Scroll down, expand Drafts, and compare a linked draft with a draft that must be edited from List.](media/drafts.gif)

</details>

Drafts come from pages already checked. **Refresh** replaces this list without scanning extra pages. Drafts never increase a day’s scheduled count.

## Turn TubeAgenda off or on

Click the TubeAgenda calendar icon in your browser toolbar or Extensions menu. **OFF** hides the calendar controls. Click the icon again, then select **Calendar** to return to your saved preview mode.

<details>
<summary>Watch · Hide and restore the calendar controls (9 seconds)</summary>

![Toggle the toolbar icon off to show Studio’s table, then turn it back on and reopen Calendar with thumbnails.](media/toggle.gif)

</details>

## Update TubeAgenda

1. Download the new `tube-agenda-<version>.zip` from the [latest release](https://github.com/joaobispo2077/tube-agenda/releases/latest).
2. Extract the files into the same folder you originally loaded. Replace the old extension files and keep `manifest.json` at the top level.
3. In `chrome://extensions` or `vivaldi://extensions`, click **Reload** on the TubeAgenda card. Reload your Studio tab.

<details>
<summary>Watch · Refresh an unpacked installation (9 seconds)</summary>

![Download the latest ZIP, extract it into the existing folder, and click the reload arrow on the TubeAgenda card.](media/update.gif)

</details>
