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
  let enabled = true;
  globalThis.TubeFixtureURL = "https://studio.youtube.com/channel/UCexample/videos/short?filter=%5B%5D";
  globalThis.chrome ??= {};
  chrome.storage = {
    local: {
      get(_key, callback) {
        const value = { enabled };
        if (callback) callback(value);
        else return Promise.resolve(value);
      },
    },
    onChanged: {
      addListener: fn => listeners.add(fn),
      removeListener: fn => listeners.delete(fn),
    },
  };

  function setEnabled(next) {
    const oldValue = enabled;
    enabled = next;
    for (const fn of listeners) fn({ enabled: { oldValue, newValue: next } }, "local");
  }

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
      [[4, null, "Lunch"], [4, null, "Dawn"], [4, "4:30 PM", "Afternoon"], [5, "11:00 AM", "Interview"]],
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
    check(total === 10, "Duplicate or missing upload across pages");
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
    document.title = "PASS · TubeAgenda";
    $("#result").textContent = "PASS · Counts, details, visited pages, context reset, toolbar toggle, pagination and times";
  }
  window.addEventListener("load", () => run().catch(error => {
    document.title = "FAIL · " + error.message;
    $("#result").textContent = document.title;
    console.error(error);
  }));
})();
