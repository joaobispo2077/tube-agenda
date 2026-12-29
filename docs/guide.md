[← TubeAgenda](../README.md) · [Install or build](../README.md#install-in-chrome-or-vivaldi) · [Privacy policy](../PRIVACY.md)

# Plan a month in TubeAgenda

This guide covers the calendar tab with manual import. The examples use a fictional travel channel. You can try them without a Studio account.

## Open the calendar

Click **TubeAgenda** in the browser toolbar or Extensions menu. Read the disclosure. **Allow and continue** lets you import pages. **Not now** leaves the extension off.

Keep this calendar tab open while you plan. Closing or reloading it clears your imports and images. Clicking the toolbar icon again takes you back to your calendar.

## Combine pages

1. Choose **Videos** or **Shorts** in TubeAgenda. In YouTube Studio, open **Content** and the matching list. Sort by **Date** and find the first page that covers your month.
2. Select the text of the upload rows and copy it. Include the footer with the page range and rows per page if you can. Skip unrelated text.
3. Return to TubeAgenda. Click **Add page** and paste. Check the preview and page number. If TubeAgenda can’t identify the page from the footer, enter its number yourself.
4. Select **Add page** to confirm. Go to the next page in Studio yourself and repeat while the dates still fall in your month. TubeAgenda suggests the next page after the one you pasted, or the first gap between pages. You can start in the middle of the list.

![Combine two pages in February, check three publishing times and expand Drafts.](media/combine-pages.gif)

**Only the pages you add contribute to your counts.** Changing months shows other dates in those same imports. Keep Studio’s channel, sort order, filters and page size consistent across copies. Use **Clear pages** before switching channels.

### Try it with sample data

Copy the next two lines together into **Add page** for Videos. Use page 1 and navigate to February 2027.

```text
2027-02-11 08:30	A night in Tokyo
2027-02-11 12:15	The Alaska trail
```

Add this as page 2. February 11 now has three uploads. The draft appears separately.

```text
2027-02-11 18:00	Camping in the desert
Draft	A weekend in Lisbon
```

You can also use this format if Studio’s layout or language makes a row hard to recognize. Use one line per upload. Separate the fields with tabs or a vertical bar with a space on each side, such as `2027-02-11 08:30 | A night in Tokyo`.

| First field | Second field | Optional third field |
| --- | --- | --- |
| `YYYY-MM-DD HH:mm`, `YYYY-MM-DD` or `Draft` | Title | Studio editor URL or 11-character video ID |

## Check a day

Click a date to see every imported upload for that day. A date alone can’t tell you the publishing time. Check Studio and add the time by hand if needed. The duration printed on a thumbnail is the length of the video.

![Day details show full titles and available publishing times.](chrome-web-store/screenshots/02-publishing-times.png)

**Add thumbnails.** In day details, select **Add image** on an upload and choose a PNG, JPEG or WebP file up to 5 MB. Switch from **Titles** to **Thumbnails** to see previews. TubeAgenda remembers the view you prefer. The images stay in this tab.

![Shorts with locally selected thumbnail previews.](chrome-web-store/screenshots/03-shorts.png)

**Find drafts.** Expand **Drafts** below the grid. Recognized drafts from the selected list stay out of the daily totals.

![Recognized drafts below the month.](chrome-web-store/screenshots/05-drafts.png)

## Update your calendar

- To move a video, use its editor link when available or find the upload in Studio. Save the new schedule in Studio.
- Copy the changed page again, click **Add page**, enter the same number and choose **Replace page**. If the edit shifted rows between pages, replace all affected pages or clear the list and start fresh.
- If a page no longer has scheduled uploads, open **Add page**, enter its number and choose **Remove page**. Confirm to clear only that page.
- **Clear pages** removes the selected list in this tab. **Turn off** clears all imports and withdraws consent across TubeAgenda tabs. Your preview choice stays saved. Review the disclosure and select **Allow and continue** to enable imports again.

## Update the extension

Download the new extension ZIP from [GitHub Releases](https://github.com/joaobispo2077/tube-agenda/releases). Extract it to the folder you originally loaded. In `chrome://extensions` or `vivaldi://extensions`, select **Reload** on the TubeAgenda card. Reload any Studio tabs still showing the old embedded calendar, then open TubeAgenda from the toolbar.
