// Offline harness. No Studio session or extension installation is used.
(() => {
  const test = new URLSearchParams(location.search).has("test");
  const now = new Date();
  const month = now.getMonth();
  const year = now.getFullYear();
  const dayKey = year + "-" + String(month + 1).padStart(2, "0") + "-04";
  const format = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });
  const $ = selector => document.querySelector(selector);
  const list = $("ytcp-video-list");
  const listeners = new Set();
  const prefs = { enabled: true, thumbnails: false };
  globalThis.TubeFixtureURL = "https://studio.youtube.com/channel/UCexample/videos/short?filter=%5B%5D";
  globalThis.chrome ??= {};
  chrome.storage = {
    local: {
      get(defaults, callback) {
        const value = { ...defaults, ...prefs };
        if (callback) callback(value);
        else return Promise.resolve(value);
      },
      async set(values) {
        const changes = {};
        for (const [key, newValue] of Object.entries(values)) {
          if (prefs[key] === newValue) continue;
          changes[key] = { oldValue: prefs[key], newValue };
          prefs[key] = newValue;
        }
        if (Object.keys(changes).length) for (const fn of listeners) fn(changes, "local");
      },
    },
    onChanged: {
      addListener: fn => listeners.add(fn),
      removeListener: fn => listeners.delete(fn),
    },
  };

  function setEnabled(next) {
    chrome.storage.local.set({ enabled: next });
  }

  // Keep the fixture offline even if the renderer changes how it sets image URLs.
  const policy = document.createElement("meta");
  policy.httpEquiv = "Content-Security-Policy";
  policy.content = "img-src 'self' data:";
  document.head.append(policy);
  const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src");
  Object.defineProperty(HTMLImageElement.prototype, "src", {
    ...src,
    set(url) {
      const match = String(url).match(/^https:\/\/i\.ytimg\.com\/vi(?:_webp)?\/Fixture(\d{4})\//);
      if (!match) {
        src.set.call(this, url);
        return;
      }
      const id = Number(match[1]);
      this.dataset.fixture = String(id);
      if (test && id === 9) {
        src.set.call(this, "data:image/png;base64,AA==");
        return;
      }
      const hue = id * 67 % 360;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100">
        <rect width="160" height="100" fill="hsl(${hue},70%,65%)"/>
        <circle cx="${66 + id % 3 * 14}" cy="35" r="19" fill="#fff1ab"/>
        <path d="M0 90 60 35 107 85 150 45 160 58V100H0Z" fill="hsl(${hue},58%,32%)"/>
        <path d="M0 88Q90 105 160 61V100H0Z" fill="#182438"/></svg>`;
      src.set.call(this, "data:image/svg+xml," + encodeURIComponent(svg));
    },
  });

  // The fourth day has two known times, one missing time and a published item.
  const first = [
    [4, "2:00 PM", "Hidden paths in the forest"],
    [4, "9:00 AM", "A new island adventure"],
    [4, null, "The secret final level"],
    [4, null, "Published trailer", "Published"],
  ];
  const second = [
    [4, "6:45 PM", "Night market highlights"],
    [7, "1:00 PM", "Three quick tips"],
    [10, "3:30 PM", "A closer look"],
    [10, "8:00 PM", "The new expansion"],
  ];
  const demo = [
    ...first, ...second.slice(1),
    [1, "8:30 AM", "New releases this month"],
    [6, "10:15 AM", "How to unlock the glider"],
    [13, "7:00 PM", "Every costume ranked"],
    [15, "11:30 AM", "Hidden shortcuts"],
    [15, "5:45 PM", "A perfect speedrun"],
    [17, "8:15 AM", "Top five indie games"],
    [21, "3:00 PM", "Collecting every star"],
    [23, "10:00 AM", "The secret boss"],
    [25, "9:00 AM", "A first look at co-op"],
    [25, "2:30 PM", "Two players, one mission"],
    [28, "4:00 PM", "Best moments this month"],
  ];

  function showPage(start, rows) {
    const nodes = rows.map(([day, time, title, state = "Scheduled"], i) => {
      const row = document.createElement("ytcp-video-row");
      row.setAttribute("role", "row");
      const date = format.format(new Date(year, month, day));
      const id = "Fixture" + String(i + start).padStart(4, "0");
      row.innerHTML = '<div role="cell"><a id="video-title"></a></div>' +
        '<div class="tablecell-visibility" role="cell"></div>' +
        '<div class="tablecell-date" role="cell"><div></div><div></div></div>';
      const link = row.querySelector("a");
      link.textContent = title;
      link.href = "https://studio.youtube.com/video/" + id + "/edit";
      if (!test || start + i !== 2) {
        const image = new Image();
        const key = test && start + i === 3 ? "Fixture9999" : id;
        const path = (start + i) % 2 ? "vi/" + key + "/hqdefault.jpg" : "vi_webp/" + key + "/mqdefault.webp";
        image.dataset.src = "https://i.ytimg.com/" + path + "?fixture=1";
        image.hidden = true;
        link.before(image);
      }
      const visibility = row.querySelector(".tablecell-visibility");
      visibility.textContent = state === "Published" ? "Public" : state;
      if (time) visibility.title = "Scheduled for " + date + ", " + time;
      const cell = row.querySelector(".tablecell-date");
      cell.firstChild.textContent = date;
      cell.lastChild.textContent = state;
      return row;
    });
    const footer = document.createElement("ytcp-table-footer");
    footer.textContent = start + "–" + (start + rows.length - 1) + " of " + (test ? 10 : 36);
    list.replaceChildren(...nodes, footer);
  }

  // Never navigate to a video from synthetic data, even if a link is clicked.
  document.addEventListener("click", event => {
    if (event.target.closest("a")) event.preventDefault();
  }, true);
  showPage(1, test ? first : demo);

  const pause = () => new Promise(resolve => setTimeout(resolve, 450));
  const day = () => $('.ta-day[data-date="' + dayKey + '"]');
  function check(condition, message) {
    if (!condition) throw new Error(message);
  }
  async function click(selector) {
    const target = $(selector);
    check(target, "Missing " + selector);
    target.click();
    await pause();
  }
  function expectCount(expected) {
    const count = day()?.querySelector(".ta-count")?.textContent;
    check(Number.parseInt(count, 10) === expected, "Expected " + expected + " uploads, got " + count);
  }

  async function until(condition, message, limit = 8000) {
    const start = performance.now();
    while (!condition()) {
      if (performance.now() - start > limit) {
        throw new Error(message + " · " + ($(".ta-status")?.textContent || "no status"));
      }
      await new Promise(resolve => setTimeout(resolve, 40));
    }
  }

  // Only this scenario exposes navigation and synthetic hover controls.
  async function testPagination() {
    const pages = [
      [[1, "8:00 AM", "Intro"], [2, "9:00 AM", "Trailer"], [3, "3:15 PM", "Bonus"], [4, null, "Dusk"]],
      // Studio can omit a row but still advance by the full page size (5–7 → 9–10).
      [[4, null, "Lunch"], [4, null, "Dawn"], [4, "4:30 PM", "Afternoon"]],
      [[6, "1:00 PM", "Review"], [7, "3:00 PM", "Recap"]],
    ];
    const times = {4: "8:15 PM", 5: "12:45 PM", 6: "6:30 AM"};
    const visited = new Set();
    const hovered = new Set();
    let page, busy = false;
    function renderPage(index) {
      page = index;
      visited.add(index);
      const start = 1 + 4 * index;
      showPage(start, pages[index]);
      const footer = list.querySelector("ytcp-table-footer");
      footer.textContent = footer.textContent.replace("of 10", "of about 10");
      const pageSize = document.createElement("span");
      pageSize.id = "page-size";
      pageSize.textContent = "4";
      footer.prepend(pageSize);
      for (const step of [-1, 1]) {
        const button = document.createElement("button");
        button.id = step < 0 ? "navigate-before" : "navigate-after";
        button.textContent = step < 0 ? "Previous" : "Next";
        button.disabled = !pages[index + step];
        button.onclick = () => {
          if (busy || page !== index) return;
          busy = true;
          setTimeout(() => {
            renderPage(index + step);
            busy = false;
          }, 90);
        };
        footer.append(button);
      }
      list.querySelectorAll(".tablecell-visibility").forEach((cell, i) => {
        const id = start + i;
        if (!times[id]) return;
        const text = document.createElement("span");
        text.className = "visibility-text";
        text.textContent = cell.textContent;
        cell.replaceChildren(text);
        let pending, tip;
        function show() {
          if (pending || tip) return;
          hovered.add(id);
          pending = setTimeout(() => {
            if (!cell.isConnected) return;
            tip = document.createElement("div");
            tip.setAttribute("role", "tooltip");
            tip.textContent = "You scheduled this video. This video is currently private and is scheduled to become public on "
              + format.format(new Date(year, month, 4)) + " at " + times[id];
            document.body.append(tip);
          }, 70);
        }
        function hide() {
          clearTimeout(pending);
          tip?.remove();
          pending = tip = null;
        }
        for (const event of ["mouseenter", "mouseover"]) cell.addEventListener(event, show, true);
        for (const event of ["mouseleave", "mouseout"]) cell.addEventListener(event, hide, true);
      });
    }

    setEnabled(false);
    await until(() => !$("#tube-agenda"), "Reset before pagination");
    renderPage(1);
    setEnabled(true);
    await until(() => $(".ta-open"), "Calendar switch on middle page");
    $(".ta-open").click();
    await until(() => day()?.querySelector(".ta-count")?.textContent === "3", "Expected three uploads on middle page");
    $(".ta-next").click();
    await until(() => !day(), "Could not advance month");
    const monthBefore = $(".ta-heading").textContent;
    $(".ta-refresh").click();
    await until(() => visited.size === 3 && page === 1 && !busy &&
      /All scheduled uploads/i.test($(".ta-status")?.textContent), "Incomplete scan or page not restored");
    check($(".ta-heading").textContent === monthBefore, "Refresh changed the displayed month");
    $(".ta-prev").click();
    await until(() => day()?.querySelector(".ta-count")?.textContent === "4", "Cross-page count");
    const total = [...document.querySelectorAll(".ta-count")].reduce((n, cell) => n + Number(cell.textContent), 0);
    check(total === 9, "Duplicate or missing upload across pages");
    day().click();
    await until(() => $(".ta-details")?.open && !$(".ta-time-status") &&
      document.querySelectorAll(".ta-details a").length === 4, "Lookup of missing publishing times");
    check(hovered.size === 3, "Expected tooltip lookups for uploads 4, 5 and 6, saw " + [...hovered].join());
    const results = [...document.querySelectorAll(".ta-details a")].map(link =>
      link.href.split("/").at(-2) + " " + link.querySelector(".ta-time").textContent);
    const expected = ["Fixture0006 06:30", "Fixture0005 12:45", "Fixture0007 16:30", "Fixture0004 20:15"];
    check(results.join() === expected.join(), "Stale or misordered publishing times · " + results.join());
    await until(() => page === 1 && !busy && !$('[role="tooltip"]'), "Tooltip or navigation cleanup");
    $(".ta-close").click();
    await testThumbnails();
  }

  async function testThumbnails() {
    const root = $("#tube-agenda");
    const selected = value => $(".ta-thumbnails")?.getAttribute("aria-pressed") === String(value)
      && $(".ta-titles")?.getAttribute("aria-pressed") === String(!value) && prefs.thumbnails === value;
    const images = () => [...day().querySelectorAll(".ta-preview img.ta-thumbnail")];
    const cell = d => $('.ta-day[data-date$="-0' + d + '"]');
    check(selected(false) && !$(".ta-thumbnail"), "Default preview should show titles");
    root.style.width = "1480px";
    $(".ta-thumbnails").click();
    await until(() => selected(true) && images().length === 3, "Wide thumbnail layout");
    expectCount(4);
    check(images().map(img => img.dataset.fixture).join() === "6,5,7", "Wrong images or order");
    check([...day().querySelectorAll(".ta-preview .ta-time")].map(t => t.textContent).join() ===
      "06:30,12:45,16:30" && day().querySelector(".ta-more")?.textContent.includes("1"), "Thumbnail times or overflow");
    for (const [d, id] of [[1, "1"], [7, "10"]]) {
      await until(() => cell(d)?.querySelector("img.ta-thumbnail")?.naturalWidth > 0, "Off-page image " + id);
      check(cell(d).querySelector("img").dataset.fixture === id, "Wrong off-page image " + id);
    }
    for (const [d, title] of [[2, "Trailer"], [3, "Bonus"], [6, "Review"]]) {
      await until(() => cell(d)?.querySelector(".ta-title")?.textContent === title &&
        !cell(d).querySelector("img.ta-thumbnail"), "Missing, mismatched or broken fallback for " + title);
    }
    root.style.width = "650px";
    await until(() => images().length === 1 && day().querySelector(".ta-more")?.textContent.includes("3"),
      "Narrow thumbnail layout");
    check(images()[0].dataset.fixture === "6", "Narrow day should retain earliest upload");
    root.style.removeProperty("width");
    for (const tab of ["upload", "short"]) {
      const previous = $("#tube-agenda");
      globalThis.TubeFixtureURL = TubeFixtureURL.replace(/videos\/(short|upload)/, "videos/" + tab);
      window.dispatchEvent(new PopStateEvent("popstate"));
      await until(() => !previous.isConnected && $(".ta-open"), "Switch to " + tab);
      $(".ta-open").click();
      await until(() => selected(true) && day() && images().length > 0, "Thumbnail preference on " + tab);
      expectCount(3);
    }
    $(".ta-titles").click();
    await until(() => selected(false) && day().querySelectorAll(".ta-preview .ta-title").length === 2 &&
      !$(".ta-thumbnail"), "Restore titles");
  }

  async function testMonthRefresh() {
    await click(".ta-list");
    showPage(1, [[5, "3:15 PM", "Update"], [4, "1:30 PM", "News"], [0, null, "Trailer", "Published"]]);
    const header = document.createElement("div");
    header.className = "tablecell-date";
    header.setAttribute("aria-sort", "descending");
    const next = document.createElement("button");
    next.id = "navigate-after";
    let moved = false;
    next.onclick = () => { moved = true; };
    list.prepend(header);
    list.querySelector("ytcp-table-footer").append(next);
    await click(".ta-open");
    await click(".ta-refresh");
    check(!moved && $(".ta-status").textContent.includes("Month checked"), "Passed the published month boundary");
    expectCount(1);
    await click(".ta-next");
    check($(".ta-status").textContent.includes("Partial schedule"), "Another month was falsely marked complete");
    await click(".ta-prev");
    check(!moved && $(".ta-status").textContent.includes("Month checked"), "Lost checked month on return");
  }

  async function run() {
    await pause();
    await click(".ta-open");
    if (!test) return;
    expectCount(3);
    check(day().querySelectorAll(".ta-preview").length === 2, "Expected two previews");
    check(day().querySelector(".ta-more")?.textContent.includes("1"), "Missing +1 more");
    check(/partial|visited/i.test($(".ta-status")?.textContent), "Partial label missing");
    await click(".ta-next");
    check(!day() || !day().querySelector(".ta-count"), "Next month still shows old uploads");
    await click(".ta-prev");
    expectCount(3);
    day().click();
    await until(() => $(".ta-details")?.open && !$(".ta-time-status"), "Missing time fallback");
    const links = [...document.querySelectorAll(".ta-details a")];
    check(links.length === 3, "Expected three scheduled editor links");
    check(links[0].textContent.includes("09:00") && links[1].textContent.includes("14:00")
      && links[2].textContent.includes("Time unavailable"), "Publishing time order or missing time");
    check(links.every(link => /^https:\/\/studio\.youtube\.com\/video\/Fixture000[123]\/edit$/.test(link.href)),
      "Unexpected or published editor link");
    await click(".ta-close");
    check(!$(".ta-details").open, "Day details did not close");
    await click(".ta-list");
    const cell = list.querySelectorAll(".tablecell-visibility")[2];
    cell.tabIndex = 0;
    cell.focus();
    const tip = document.createElement("div");
    tip.setAttribute("role","tooltip");
    tip.textContent = "You scheduled this video. This video is currently private and is scheduled to become public on "
      + format.format(new Date(year, month, 4)) + " at 11:00 AM";
    document.body.append(tip);
    await pause();
    tip.remove();
    await click(".ta-open");
    check(day().textContent.includes("11:00"), "Missing time from the focused Studio tooltip");
    for (const [start, rows] of [[5, second], [1, first]]) {
      await click(".ta-list");
      showPage(start, rows);
      await pause();
      await click(".ta-open");
      expectCount(4);
    }
    await click(".ta-list");
    globalThis.TubeFixtureURL = TubeFixtureURL.replace("UCexample", "UCother");
    showPage(1, [[4, "7:15 AM", "Another channel"]]);
    window.dispatchEvent(new PopStateEvent("popstate"));
    await pause();
    await click(".ta-open");
    expectCount(1);
    day().click();
    await click(".ta-details a");
    check(/changed/i.test($(".ta-status").textContent), "Missing stale notice");
    showPage(1, [[5, "8:15 AM", "Rescheduled upload"]]);
    await click(".ta-refresh");
    check(!day().querySelector(".ta-count"), "Rescheduled upload still on old day");
    check(document.querySelector('.ta-day[data-date$="-05"] .ta-count')?.textContent === "1", "Missing moved upload");
    showPage(1, [[4, "7:15 AM", "Another channel"]]);
    list.querySelector("ytcp-video-row").dataset.videoType = "unknown";
    await click(".ta-refresh");
    check(day().querySelector(".ta-warning") && !day().querySelector(".ta-count"), "Unknown format counted");
    list.replaceChildren();
    await click(".ta-refresh");
    check($(".ta-error") && !$(".ta-day"), "Unreadable list appeared to be an empty calendar");
    showPage(1, [[4, "7:15 AM", "Another channel"]]);
    await click(".ta-retry");
    expectCount(1);
    setEnabled(false);
    await pause();
    check(!$("#tube-agenda"), "Disabled extension left controls behind");
    check(list.getClientRects().length > 0, "Studio list was not restored");
    setEnabled(true);
    await pause();
    check(document.querySelectorAll("#tube-agenda").length === 1, "Expected exactly one widget after re-enable");
    await click(".ta-open");
    expectCount(1);
    await testPagination();
    await testMonthRefresh();
    document.title = "PASS · TubeAgenda";
    $("#result").textContent = "PASS · Counts, details, visited pages, context reset, toolbar toggle, pagination, times and thumbnails";
  }
  window.addEventListener("load", () => run().catch(error => {
    document.title = "FAIL · " + error.message;
    $("#result").textContent = document.title;
    console.error(error);
  }));
})();
