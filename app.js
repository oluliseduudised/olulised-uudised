"use strict";
const $ = id => document.getElementById(id);
const letters = ["E","T","K","N","R","L","P"];
const reports = new Map();
const toDate = key => new Date(key + "T12:00:00Z");
const iso = day => day.toISOString().slice(0,10);
const format = (key, options = {day:"numeric",month:"long",year:"numeric"}) =>
  toDate(key).toLocaleDateString("et-EE", {...options,timeZone:"UTC"});
const weekday = day => (day.getUTCDay()+6)%7;
let latest;
let archiveDates = new Set();
function el(tag, text, cls) {
  const item = document.createElement(tag);
  if (text) item.textContent = text;
  if (cls) item.className = cls;
  return item;
}
function story(item) {
  const card = el("article");
  card.append(el("div",item.category,"tag"), el("h2",item.title,"headline"), el("p",item.summary));
  if (item.why) {
    const why = el("aside");
    why.append(el("strong","Miks see oluline on?"),el("p",item.why));
    card.append(why);
  }
  if (typeof item.detail === "string" && item.detail.trim()) {
    const details = el("details");
    const toggle = el("summary","Loe pikemat ülevaadet");
    details.append(toggle);
    details.ontoggle = () => {toggle.textContent = details.open ? "Sulge pikem ülevaade" : "Loe pikemat ülevaadet"};
    for (const paragraph of item.detail.trim().split(/\n\s*\n/)) details.append(el("p",paragraph));
    card.append(details);
  }
  const sources = el("div", "", "sources");
  for (const source of Array.isArray(item.sources) ? item.sources : []) {
    if (!source?.name || !/^https?:\/\//i.test(source.url)) continue;
    const link = el("a",source.name);
    link.href = source.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    sources.append(link);
  }
  if (sources.childElementCount) {
    sources.prepend("Allikad · ");
    card.append(sources);
  }
  return card;
}
function display(page) {
  if (page === "about") {
    $("technical").open = false;
    $("intro").open = true;
  }
  for (const button of document.querySelectorAll("[data-page]")) {
    const active = page === button.dataset.page;
    button.setAttribute("aria-current",active ? "page" : "false");
    $(button.dataset.page+"-view").hidden = !active;
  }
}
function dayButton(day, selected, strip) {
  const key = iso(day);
  const button = el("button",String(day.getUTCDate()));
  button.setAttribute("aria-label",format(key));
  button.disabled = !reports.has(key) && !archiveDates.has(key);
  if (strip) {
    button.prepend(el("span",letters[weekday(day)]));
    button.setAttribute("aria-pressed",String(key===selected));
  }
  button.onclick = async () => {
    const visit = ++navigation;
    cancelSearch();
    try {
      if (!reports.has(key)) {
        $("status").textContent = "Laadin valitud päeva…";
        addDays([await feed("days/"+key)]);
      }
    } catch {
      if (visit === navigation) $("status").textContent = "Päeva laadimine ebaõnnestus. Vali päev uuesti.";
      return;
    }
    if (visit !== navigation) return;
    $("status").textContent = "";
    showDay(key);
    const target = strip ? $("strip").querySelector('[aria-pressed=true]') : $("date");
    target.focus();
  };
  return button;
}
function showDay(key) {
  display("day");
  const items = reports.get(key);
  if (!items) return;
  $("date").textContent = format(key);
  $("date").tabIndex = -1;
  $("count").textContent = items.length === 1 ? "1 uudis" : items.length+" uudist";
  const cursor = toDate(key);
  cursor.setUTCDate(cursor.getUTCDate()-weekday(cursor));
  $("strip").replaceChildren();
  for (let i=0;i<7;i++) {
    $("strip").append(dayButton(cursor,key,true));
    cursor.setUTCDate(cursor.getUTCDate()+1);
  }
  $("stories").replaceChildren(...items.map(story));
  if (!items.length) $("stories").append("Sel päeval pole uudiseid.");
}
function calendar() {
  const box = $("calendar");
  box.replaceChildren(...letters.map(x=>el("span",x)));
  const cursor = toDate($("month").value+"-01");
  const month = cursor.getUTCMonth();
  for (let i=0;i<weekday(cursor);i++) box.append(el("span"));
  while (cursor.getUTCMonth()===month) {
    box.append(dayButton(cursor,null,false));
    cursor.setUTCDate(cursor.getUTCDate()+1);
  }
}
const pageSize = 20;
let searchTimer;
let searchVersion = 0;
let matches = [];
let shown = 0;

function cancelSearch() {
  clearTimeout(searchTimer);
  searchVersion++;
}

function appendMatches() {
  const end = Math.min(shown + pageSize, matches.length);
  const items = document.createDocumentFragment();
  for (const {day, index, title, category} of matches.slice(shown, end)) {
    const entry = el("details");
    const label = el("summary", title);
    label.prepend(el("span", format(day)+" · "+category, "result-meta"));
    entry.append(label);
    entry.ontoggle = async () => {
      if (!entry.open || entry.childElementCount > 1) return;
      const body = el("div", "Laadin lugu…");
      entry.append(body);
      try {
        const report = await feed("days/"+day);
        const item = report.stories[index];
        if (item?.title !== title) throw Error();
        const article = story(item);
        article.querySelector(".tag").remove();
        article.querySelector(".headline").remove();
        body.replaceChildren(article);
      } catch {
        body.textContent = "Loo laadimine ebaõnnestus. Sulge ja ava lugu uuesti.";
        entry.addEventListener("toggle", () => body.remove(), {once:true});
      }
    };
    items.append(entry);
  }
  $("results").append(items);
  shown = end;
  $("more-results").hidden = shown >= matches.length;
}

function scheduleSearch() {
  cancelSearch();
  const version = searchVersion;
  const query = $("search").value.trim().toLocaleLowerCase("et");
  const category = $("category").value;
  $("more-results").hidden = true;
  $("results").replaceChildren();
  $("search-status").textContent = "";
  if (!query && !category) return;
  $("search-status").textContent = "Otsin kogu arhiivist…";
  searchTimer = setTimeout(async () => {
    try {
      const days = await feed("search");
      if (version !== searchVersion) return;
      matches = [];
      shown = 0;
      for (const [day, entries] of days) {
        for (const [index, title, topic, text] of entries) {
          if (category && topic !== category) continue;
          if (query && !(title+" "+topic).toLocaleLowerCase("et").includes(query) && !text.includes(query)) continue;
          matches.push({day, index, title, category:topic});
        }
      }
      $("search-status").textContent = matches.length ? "Leitud lugusid: "+matches.length : "Sobivaid uudiseid ei leitud.";
      appendMatches();
    } catch {
      if (version === searchVersion) $("search-status").textContent = "Otsingut ei saanud laadida. Proovi uuesti.";
    }
  }, 200);
}
const feeds = new Map();
const offline = $("edition-data") ? JSON.parse($("edition-data").textContent) : null;
function feed(name) {
  if (offline) return Promise.resolve(offline[name]);
  if (!feeds.has(name)) {
    const request = fetch("news/"+name+".json",{cache:"no-cache"}).then(response => {
      if (!response.ok) throw Error();
      return response.json();
    }).catch(error => {
      feeds.delete(name);
      throw error;
    });
    feeds.set(name,request);
  }
  return feeds.get(name);
}
function addDays(days) {
  for (const day of days.slice().sort((a,b)=>b.date.localeCompare(a.date))) {
    if (Array.isArray(day.stories)) reports.set(day.date,day.stories.filter(s=>s?.title));
  }
}
function period(week) {
  const end = toDate(week.date);
  end.setUTCDate(end.getUTCDate()+6);
  return format(week.date)+" – "+format(iso(end));
}
function weekBody(week) {
  const body = document.createDocumentFragment();
  if (week.title) body.append(el("h2",week.title));
  for (const item of week.stories) body.append(story(item));
  return body;
}
let navigation = 0;
async function navigate(page, weeklyArchive = false, weekDate = null) {
  const visit = ++navigation;
  cancelSearch();
  display(page);
  $("status").textContent = "";
  if (visit > 1) {
    const heading = $(page+"-view").querySelector("h1");
    heading.tabIndex = -1;
    heading.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  if (page === "about") return;
  if (page === "archive") {
    if (!weeklyArchive) scheduleSearch();
    $("archive-weeks").hidden = !weeklyArchive;
    $("archive-days").hidden = weeklyArchive;
    $("weeks-tab").setAttribute("aria-pressed",String(weeklyArchive));
    $("days-tab").setAttribute("aria-pressed",String(!weeklyArchive));
  }
  try {
    $("status").textContent = "Laadimine…";
    if (page === "day") {
      const current = await feed("current");
      if (visit !== navigation) return;
      addDays(current);
      latest = current[0]?.date;
      showDay(latest);
      if (!latest) $("stories").textContent = "Esimest päevaülevaadet pole veel avaldatud.";
    } else if (page === "weeks") {
      const weeks = await feed(weekDate ? "weeks" : "latest-week");
      const index = weekDate ? weeks.findIndex(week => week.date === weekDate) : 0;
      const week = weeks[index];
      if (visit !== navigation) return;
      const box = $("weekly");
      box.replaceChildren();
      if (week) {
        const controls = el("div", "", "week-controls");
        const older = weekDate ? weeks[index+1]?.date : week.previous;
        for (const [label, date] of [["Eelmine nädal", older], ["Järgmine nädal", weeks[index-1]?.date]]) {
          const button = el("button",label);
          button.disabled = !date;
          button.onclick = () => navigate("weeks",false,date);
          controls.append(button);
        }
        box.append(el("p",period(week)),controls,weekBody(week));
      }
      else box.textContent = "Esimene nädalakokkuvõte ilmub siia.";
    } else if (weeklyArchive) {
      const weeks = await feed("weeks");
      if (visit !== navigation) return;
      const box = $("archive-weeks");
      box.replaceChildren();
      for (const week of weeks) {
        const entry = el("button",period(week),"week-entry");
        entry.onclick = () => navigate("weeks",false,week.date);
        box.append(entry);
      }
      if (!weeks.length) box.textContent = "Avaldatud nädalakokkuvõtteid veel pole.";
    } else {
      const dates = await feed("dates");
      if (visit !== navigation) return;
      archiveDates = new Set(dates);
      if (!$("month").options.length) {
        const months = [...new Set(dates.map(key=>key.slice(0,7)))].sort().reverse();
        for (const month of months) $("month").add(new Option(format(month+"-01",{month:"long",year:"numeric"}),month));
      }
      if ($("month").value) calendar();
    }
    $("status").textContent = "";
  } catch {
    if (visit === navigation) $("status").textContent = "Laadimine ebaõnnestus. Proovi vaade uuesti avada.";
  }
}
for (const button of document.querySelectorAll("[data-page]")) button.onclick = () => navigate(button.dataset.page);
$("weeks-tab").onclick = () => navigate("archive",true);
$("days-tab").onclick = () => navigate("archive");
$("month").onchange = calendar;
$("search").oninput = scheduleSearch;
$("category").onchange = scheduleSearch;
$("more-results").onclick = appendMatches;
navigate("day");

async function loadVisitCounter() {
  const footer = $("visit-count");
  const site = footer?.dataset.goatcounterSite;
  if (!site || !/^[a-z0-9][a-z0-9-]*$/.test(site)) return;
  if (location.protocol !== "https:" || !["oluliseduudised.ee", "www.oluliseduudised.ee"].includes(location.hostname)) return;

  const base = "https://" + site + ".goatcounter.com";
  const tracker = document.createElement("script");
  tracker.async = true;
  tracker.src = "https://gc.zgo.at/count.js";
  tracker.dataset.goatcounter = base + "/count";
  tracker.dataset.goatcounterSettings = JSON.stringify({path: "/", no_events: true});
  document.head.append(tracker);

  try {
    const start = new Date();
    start.setDate(start.getDate() - 29);
    const startDate = [start.getFullYear(), String(start.getMonth() + 1).padStart(2, "0"), String(start.getDate()).padStart(2, "0")].join("-");
    const response = await fetch(base + "/counter/TOTAL.json?start=" + startDate, {credentials: "omit"});
    if (!response.ok) throw new Error("GoatCounter counter request failed");
    const {count} = await response.json();
    if (typeof count !== "string" || !/^\d+(?:[.,'’\s]\d{3})*$/.test(count)) throw new Error("Unexpected GoatCounter counter response");
    const total = Number(count.replace(/\D/g, ""));
    if (!Number.isSafeInteger(total)) throw new Error("Invalid GoatCounter counter value");
    footer.textContent = "Viimase 30 päeva lehevaatamised · " + total.toLocaleString("et-EE");
    footer.hidden = false;
  } catch {
    footer.textContent = "Viimase 30 päeva külastatavuse andmed pole praegu saadaval.";
    footer.hidden = false;
  }
}
loadVisitCounter();
