// --- Ge'ez Numeral Converter (1..30) ---
function toGeez(num) {
    if (num < 1 || num > 30) return String(num);
    const units = ["", "፩", "፪", "፫", "፬", "፭", "፮", "፯", "፰", "፱"];
    const tens = ["", "፲", "፳", "፴"];
    return `${tens[Math.floor(num / 10)]}${units[num % 10]}`;
}

// --- Calendar Conversion Helpers (Gregorian <-> JDN <-> Ethiopian) ---
function gregorianToJdn(y, m, d) {
    const a = Math.floor((14 - m) / 12);
    const y1 = y + 4800 - a;
    const m1 = m + 12 * a - 3;
    return (
        d +
        Math.floor((153 * m1 + 2) / 5) +
        365 * y1 +
        Math.floor(y1 / 4) -
        Math.floor(y1 / 100) +
        Math.floor(y1 / 400) -
        32045
    );
}

function jdnToGregorian(jdn) {
    let f = jdn + 1401 + Math.floor((Math.floor((4 * jdn + 274277) / 146097) * 3) / 4) - 38;
    let e = 4 * f + 3;
    let g = Math.floor((e % 1461) / 4);
    let h = 5 * g + 2;
    const day = Math.floor((h % 153) / 5) + 1;
    const month = ((Math.floor(h / 153) + 2) % 12) + 1;
    const year = Math.floor(e / 1461) - 4716 + Math.floor((14 - month) / 12);
    return { year, month, day };
}

function isEthLeapYear(ethYear) {
    return (ethYear + 1) % 4 === 0;
}

function ethiopianToJdn(ethYear, ethMonth, ethDay) {
    const ETHIOPIAN_EPOCH = 1724221;
    return (
        ETHIOPIAN_EPOCH +
        365 * (ethYear - 1) +
        Math.floor(ethYear / 4) +
        30 * (ethMonth - 1) +
        (ethDay - 1)
    );
}

function jdnToEthiopian(jdn) {
    const ETHIOPIAN_EPOCH = 1724221;
    const r = (jdn - ETHIOPIAN_EPOCH) % 1461;
    const n = (r % 365) + 365 * Math.floor(r / 1460);
    const year =
        4 * Math.floor((jdn - ETHIOPIAN_EPOCH) / 1461) +
        Math.floor(r / 365) -
        Math.floor(r / 1460) +
        1;
    const month = Math.floor(n / 30) + 1;
    const day = (n % 30) + 1;
    return { year, month, day };
}

const WEEKDAY_NAMES_AMH = ["እሑድ", "ሰኞ", "ማክሰኞ", "ረቡዕ", "ሐሙስ", "ዓርብ", "ቅዳሜ"];
const WEEKDAY_NAMES_ENG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// --- Categorized Holidays: National, Christian (Fixed + Bahire Hasab), and Major Muslim Feasts ---
const FIXED_HOLIDAYS = [
    { month: 1, day: 1, category: "national", name: "Enkutatash / Ethiopian New Year (እንቁጣጣሽ)" },
    { month: 1, day: 17, category: "christian", name: "Meskel (መስቀል)" },
    { month: 4, day: 29, category: "christian", name: "Genna / Christmas (ገና)" },
    { month: 5, day: 11, category: "christian", name: "Timkat / Epiphany (ጥምቀት)" },
    { month: 6, day: 23, category: "national", name: "Adwa Victory Day (የአድዋ ድል በዓል)" },
    { month: 8, day: 23, category: "national", name: "International Labour Day (የሰራተኞች ቀን)" },
    { month: 8, day: 27, category: "national", name: "Patriots' Victory Day (የአርበኞች ቀን)" },
    { month: 9, day: 20, category: "national", name: "Downfall of Derg (ግንቦት 20)" }
];

const MUSLIM_FEAST_REFERENCES = [
    { name: "Eid al-Fitr (ዒድ አል-ፈጥር)", refGreg: { year: 2026, month: 3, day: 20 } },
    { name: "Eid al-Adha / Arafa (ዒድ አል-አድሃ / አረፋ)", refGreg: { year: 2026, month: 5, day: 27 } },
    { name: "Mawlid al-Nabi (መውሊድ)", refGreg: { year: 2026, month: 8, day: 26 } }
];

function getMuslimFeastMapForEthYear(ethYear) {
    const map = {};
    const addFeast = (jdn, label) => {
        if (!map[jdn]) map[jdn] = [];
        map[jdn].push({ name: label, category: "muslim" });
    };

    const startJdn = ethiopianToJdn(ethYear, 1, 1);
    const endJdn = ethiopianToJdn(ethYear, 13, isEthLeapYear(ethYear) ? 6 : 5);
    const LUNAR_YEAR_DAYS = 354.367;

    MUSLIM_FEAST_REFERENCES.forEach((item) => {
        const refJdn = gregorianToJdn(item.refGreg.year, item.refGreg.month, item.refGreg.day);
        const approxOffsetCycles = Math.round((startJdn - refJdn) / LUNAR_YEAR_DAYS);
        for (let k = approxOffsetCycles - 2; k <= approxOffsetCycles + 2; k++) {
            const candidateJdn = Math.round(refJdn + k * LUNAR_YEAR_DAYS);
            if (candidateJdn >= startJdn && candidateJdn <= endJdn) {
                addFeast(candidateJdn, item.name);
            }
        }
    });

    return map;
}

function getMovableChristianMapForEthYear(ethYear) {
    const gregYear = ethYear + 7;
    const a = gregYear % 19;
    const b = Math.floor(gregYear / 100);
    const c = gregYear % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31);
    const day = ((h + l - 7 * m + 114) % 31) + 1;

    const easterJdn = gregorianToJdn(gregYear, month, day);
    const map = {};
    const addHoliday = (jdn, label) => {
        if (!map[jdn]) map[jdn] = [];
        map[jdn].push({ name: label, category: "christian" });
    };

    addHoliday(easterJdn - 69, "Nineveh Fast (ጾመ ነነዌ)");
    addHoliday(easterJdn - 55, "Abiy Tsom Starts / Hudad (ዓቢይ ጾም መጀመሪያ)");
    addHoliday(easterJdn - 14, "Hosanna / Palm Sunday (ሆሳዕና)");
    addHoliday(easterJdn - 2, "Siklet / Good Friday (ስቅለት)");
    addHoliday(easterJdn, "Fasika / Easter (ትንሣኤ / ፋሲካ)");
    addHoliday(easterJdn + 24, "Rikbe Kahinat (ርክበ ካህናት)");
    addHoliday(easterJdn + 39, "Ascension / Erget (ዕርገት)");
    addHoliday(easterJdn + 49, "Pentecost / Be'ale Hamsa (በዓለ ሃምሳ)");
    addHoliday(easterJdn + 50, "Fast of Apostles Starts (ጾመ ሐዋርያት)");
    addHoliday(easterJdn + 51, "Fast of Salvation (ጾመ ድኅነት)");

    return map;
}

const movableCache = {};
const muslimCache = {};

function getHolidayItemsForJdn(jdn) {
    const eth = jdnToEthiopian(jdn);
    const list = [];

    for (const fh of FIXED_HOLIDAYS) {
        if (fh.month === eth.month && fh.day === eth.day) {
            list.push({ name: fh.name, category: fh.category });
        }
    }

    for (const y of [eth.year - 1, eth.year]) {
        if (!movableCache[y]) movableCache[y] = getMovableChristianMapForEthYear(y);
        if (movableCache[y][jdn]) list.push(...movableCache[y][jdn]);
    }

    if (!muslimCache[eth.year]) muslimCache[eth.year] = getMuslimFeastMapForEthYear(eth.year);
    if (muslimCache[eth.year][jdn]) list.push(...muslimCache[eth.year][jdn]);

    return list;
}

function getHolidaysForJdn(jdn) {
    return getHolidayItemsForJdn(jdn).map((item) => item.name);
}

// --- Month Names ---
const ethMonthsAmh = [
    "መስከረም", "ጥቅምት", "ኅዳር", "ታኅሣሥ", "ጥር", "የካቲት",
    "መጋቢት", "ሚያዝያ", "ግንቦት", "ሰኔ", "ሐምሌ", "ነሐሴ", "ጳጉሜ"
];
const ethMonthsEng = [
    "Meskerem", "Tikimt", "Hidar", "Tahsas", "Tir", "Yekatit",
    "Megabit", "Miazia", "Ginbot", "Sene", "Hamle", "Nehase", "Pagume"
];
const gregMonths = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];
const gregMonthsAmh = [
    "ጃንዋሪ", "ፌብሩወሪ", "ማርች", "ኤፕሪል", "ሜይ", "ጁን",
    "ጁላይ", "ኦገስት", "ሴፕቴምበር", "ኦክቶበር", "ኖቬምበር", "ዲሴምበር"
];

// --- Developer Metadata ---
const DEVELOPER_INFO = {
    name: "Goytom Werkey",
    id: "00662/17",
    project: "Pro Ethio-Greg Calendar & Calculator"
};

// --- Storage Keys & Settings ---
const EVENTS_KEY = "eth_greg_calendar_events_v2";
const LEGACY_EVENTS_KEY = "eth_greg_calendar_events_v1";
const THEME_KEY = "eth_greg_calendar_theme_v1";
const AUTO_ALERT_KEY = "eth_greg_auto_alert_v1";
const SENT_ALERTS_KEY = "eth_greg_sent_alerts_v1";
const SETTINGS_KEY = "eth_greg_settings_v1";

const DEFAULT_SETTINGS = {
    language: "bilingual",
    theme: "light",
    primaryCalendar: "ethiopian",
    numeralMode: "both",
    clockMode: "both",
    autoAlert: true,
    soundAlert: true,
    showDayDetails: true
};

function loadSettings() {
    try {
        const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {};
        const legacyTheme = localStorage.getItem(THEME_KEY);
        const legacyAuto = localStorage.getItem(AUTO_ALERT_KEY);
        return {
            ...DEFAULT_SETTINGS,
            ...saved,
            theme: saved.theme || (legacyTheme === "dark" ? "dark" : "light"),
            autoAlert: saved.autoAlert !== undefined ? saved.autoAlert : (legacyAuto !== null ? legacyAuto === "true" : true)
        };
    } catch {
        return { ...DEFAULT_SETTINGS };
    }
}

let appSettings = loadSettings();

function persistSettings() {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(appSettings));
    localStorage.setItem(THEME_KEY, appSettings.theme);
    localStorage.setItem(AUTO_ALERT_KEY, String(appSettings.autoAlert));
}

function normalizeEventEntry(entry) {
    if (typeof entry === "string") {
        return { text: entry, time: "", repeat: "none" };
    }
    return {
        text: String(entry.text || ""),
        time: String(entry.time || ""),
        repeat: entry.repeat === "yearly" ? "yearly" : "none"
    };
}

function loadEvents() {
    try {
        const raw = JSON.parse(localStorage.getItem(EVENTS_KEY) || localStorage.getItem(LEGACY_EVENTS_KEY)) || {};
        const normalized = {};
        Object.keys(raw).forEach((k) => {
            if (Array.isArray(raw[k])) {
                normalized[k] = raw[k].map(normalizeEventEntry).filter((x) => x.text.trim().length > 0);
            }
        });
        return normalized;
    } catch {
        return {};
    }
}

function saveEvents(obj) {
    localStorage.setItem(EVENTS_KEY, JSON.stringify(obj));
}

let eventsStore = loadEvents();

function getEventsForJdn(jdn) {
    const direct = (eventsStore[jdn] || []).map(normalizeEventEntry);
    const targetEth = jdnToEthiopian(jdn);
    const yearlyMatches = [];

    Object.keys(eventsStore).forEach((k) => {
        const srcJdn = Number(k);
        if (srcJdn === jdn) return;
        const srcEth = jdnToEthiopian(srcJdn);
        if (srcEth.month === targetEth.month && srcEth.day === targetEth.day) {
            (eventsStore[k] || []).forEach((rawItem) => {
                const norm = normalizeEventEntry(rawItem);
                if (norm.repeat === "yearly") {
                    yearlyMatches.push({ ...norm, isRecurringInstance: true });
                }
            });
        }
    });

    return [...direct, ...yearlyMatches];
}

// --- Language Labels ---
const NAV_LABELS = {
    "calendar-view": { bilingual: "Calendar (የቀን መቁጠሪያ)", am: "የቀን መቁጠሪያ", en: "Calendar" },
    "calculator-view": { bilingual: "Calendar Calculator (ማስያ)", am: "የቀን ማስያ", en: "Calendar Calculator" },
    "year-view": { bilingual: "13-Month Year View", am: "የ13 ወራት ዓመት እይታ", en: "13-Month Year View" },
    "time-view": { bilingual: "Time (Digital & Analog)", am: "ሰዓት (ዲጂታል እና አናሎግ)", en: "Time (Digital & Analog)" },
    "date-jump-view": { bilingual: "Day / Month / Year Jump", am: "ቀን / ወር / ዓመት መዝለያ", en: "Day / Month / Year Jump" },
    "holidays-view": { bilingual: "Holidays & Feasts (በዓላት)", am: "በዓላት እና አጽዋማት", en: "Holidays & Feasts" },
    "notes-view": { bilingual: "Notes & Alarms (ማስታወሻ)", am: "ማስታወሻ እና ማንቂያ", en: "Notes & Alarms" },
    "settings-view": { bilingual: "Settings (ቅንብሮች)", am: "ቅንብሮች", en: "Settings" }
};

function getEthMonthLabel(idx0) {
    if (appSettings.language === "am") return ethMonthsAmh[idx0];
    if (appSettings.language === "en") return ethMonthsEng[idx0];
    return `${ethMonthsAmh[idx0]} (${ethMonthsEng[idx0]})`;
}

function getGregMonthLabel(idx0) {
    if (appSettings.language === "am") return gregMonthsAmh[idx0];
    if (appSettings.language === "en") return gregMonths[idx0];
    return `${gregMonths[idx0]} (${gregMonthsAmh[idx0]})`;
}

function getWeekdayLabel(dow) {
    if (appSettings.language === "am") return WEEKDAY_NAMES_AMH[dow];
    if (appSettings.language === "en") return WEEKDAY_NAMES_ENG[dow];
    return `${WEEKDAY_NAMES_AMH[dow]} / ${WEEKDAY_NAMES_ENG[dow]}`;
}

// --- 3-Bar Drawer & View Switching ---
const appRoot = document.getElementById("app-root");
const menuToggleBtn = document.getElementById("menu-toggle-btn");
const closeDrawerBtn = document.getElementById("close-drawer-btn");
const navDrawer = document.getElementById("nav-drawer");
const sidebarBackdrop = document.getElementById("sidebar-backdrop");
const activeSectionTitle = document.getElementById("active-section-title");
const drawerBrandText = document.getElementById("drawer-brand-text");
const menuItems = document.querySelectorAll(".menu-item");
const viewSections = document.querySelectorAll(".view-section");

function isDrawerOpen() { return navDrawer.classList.contains("open"); }
function openDrawer() {
    navDrawer.classList.add("open");
    sidebarBackdrop.classList.remove("hidden");
}
function closeDrawer() {
    navDrawer.classList.remove("open");
    sidebarBackdrop.classList.add("hidden");
}

menuToggleBtn.addEventListener("click", openDrawer);
closeDrawerBtn.addEventListener("click", closeDrawer);
sidebarBackdrop.addEventListener("click", closeDrawer);

function getCurrentActiveViewId() {
    const activeSec = document.querySelector(".view-section.active");
    return activeSec ? activeSec.id : "calendar-view";
}

function applyLanguageLabels() {
    const lang = appSettings.language;
    if (drawerBrandText) {
        drawerBrandText.textContent = lang === "am" ? "ዝርዝር" : lang === "en" ? "Menu" : "Menu (ዝርዝር)";
    }
    menuItems.forEach((btn) => {
        const viewId = btn.dataset.view;
        const textEl = btn.querySelector(".m-text");
        if (textEl && NAV_LABELS[viewId]) {
            textEl.textContent = NAV_LABELS[viewId][lang] || NAV_LABELS[viewId].bilingual;
        }
    });
    const curView = getCurrentActiveViewId();
    if (NAV_LABELS[curView]) {
        activeSectionTitle.textContent = NAV_LABELS[curView][lang] || NAV_LABELS[curView].bilingual;
    }
}

function switchView(viewId) {
    viewSections.forEach((sec) => sec.classList.toggle("active", sec.id === viewId));
    menuItems.forEach((btn) => {
        const isMatch = btn.dataset.view === viewId;
        btn.classList.toggle("active", isMatch);
        if (isMatch) {
            const lang = appSettings.language;
            activeSectionTitle.textContent = NAV_LABELS[viewId]
                ? (NAV_LABELS[viewId][lang] || NAV_LABELS[viewId].bilingual)
                : btn.querySelector(".m-text").textContent.trim();
        }
    });
    closeDrawer();
    render();
}

menuItems.forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
});

// --- Theme & Notification Engine ---
const themeToggleBtn = document.getElementById("theme-toggle-btn");
const notifyBtn = document.getElementById("notify-btn");
const testAlertBtn = document.getElementById("test-alert-btn");
const autoReminderCheck = document.getElementById("auto-reminder-check");
const alertStatusBadge = document.getElementById("alert-status-badge");

function applyTheme() {
    const isDark = appSettings.theme === "dark";
    appRoot.classList.toggle("dark-mode", isDark);
    themeToggleBtn.textContent = isDark ? "☀️ Light" : "🌙 Dark";
    const settingThemeEl = document.getElementById("setting-theme");
    if (settingThemeEl) settingThemeEl.value = appSettings.theme;
}

themeToggleBtn.addEventListener("click", () => {
    appSettings.theme = appSettings.theme === "dark" ? "light" : "dark";
    persistSettings();
    applyTheme();
});

if (autoReminderCheck) {
    autoReminderCheck.checked = appSettings.autoAlert;
    autoReminderCheck.addEventListener("change", () => {
        appSettings.autoAlert = autoReminderCheck.checked;
        const sAuto = document.getElementById("setting-auto-alert");
        if (sAuto) sAuto.checked = appSettings.autoAlert;
        persistSettings();
        updateAlertStatusBadge();
        if (appSettings.autoAlert) runBackgroundNotificationCheck();
    });
}

function playAlertBeep() {
    if (!appSettings.soundAlert) return;
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.22);
    } catch {
        // Ignore audio errors when autoplay is blocked
    }
}

function getSentAlertsSet() {
    try {
        return JSON.parse(localStorage.getItem(SENT_ALERTS_KEY)) || {};
    } catch {
        return {};
    }
}

function markAlertSent(key) {
    const sent = getSentAlertsSet();
    sent[key] = Date.now();
    localStorage.setItem(SENT_ALERTS_KEY, JSON.stringify(sent));
}

function updateAlertStatusBadge() {
    if (!alertStatusBadge) return;
    if (!("Notification" in window)) {
        alertStatusBadge.textContent = "Status: Unsupported";
        return;
    }
    const perm = Notification.permission;
    const autoOn = appSettings.autoAlert;
    alertStatusBadge.textContent = `Permission: ${perm} • Auto: ${autoOn ? "ON" : "OFF"}`;
}

function showInAppToast(title, body) {
    let toast = document.getElementById("bg-toast-banner");
    if (!toast) {
        toast = document.createElement("div");
        toast.id = "bg-toast-banner";
        toast.style.cssText = `
            position: fixed;
            bottom: 18px;
            right: 18px;
            max-width: 340px;
            background: #0f172a;
            color: #f8fafc;
            border-left: 4px solid #38bdf8;
            border-radius: 10px;
            padding: 12px 14px;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.35);
            z-index: 200;
            font-size: 13px;
            line-height: 1.45;
            transition: opacity 0.25s ease;
        `;
        document.body.appendChild(toast);
    }
    toast.innerHTML = `<div style="font-weight:700;margin-bottom:3px;">${title}</div><div>${body}</div>`;
    toast.style.opacity = "1";
    toast.style.display = "block";

    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(() => {
        toast.style.opacity = "0";
        setTimeout(() => { toast.style.display = "none"; }, 250);
    }, 5000);
}

async function fireSystemNotification(title, body) {
    playAlertBeep();
    showInAppToast(title, body);

    if ("Notification" in window && Notification.permission === "granted") {
        try {
            if ("serviceWorker" in navigator) {
                const reg = await navigator.serviceWorker.ready;
                await reg.showNotification(title, {
                    body,
                    icon: "./icon-192.png",
                    silent: !appSettings.soundAlert
                });
                return;
            }
            new Notification(title, { body });
        } catch {
            // Fallback already handled via beep + toast
        }
    }
}

function runBackgroundNotificationCheck() {
    updateAlertStatusBadge();
    if (!appSettings.autoAlert) return;

    const liveNow = new Date();
    const curJdn = gregorianToJdn(liveNow.getFullYear(), liveNow.getMonth() + 1, liveNow.getDate());
    const nowHhMm = `${String(liveNow.getHours()).padStart(2, "0")}:${String(liveNow.getMinutes()).padStart(2, "0")}`;
    const sentMap = getSentAlertsSet();

    const todaysNotes = getEventsForJdn(curJdn);
    todaysNotes.forEach((ev, idx) => {
        if (ev.time && ev.time > nowHhMm) return;
        const timeTag = ev.time ? ` [${ev.time}]` : "";
        const alertKey = `note-${curJdn}-${idx}-${ev.text}-${ev.time}-${ev.repeat}`;
        if (!sentMap[alertKey]) {
            fireSystemNotification("📅 Calendar Reminder (የዛሬ ማስታወሻ)", `${ev.text}${timeTag}`);
            markAlertSent(alertKey);
        }
    });

    const todaysHolidays = getHolidaysForJdn(curJdn);
    todaysHolidays.forEach((holName) => {
        const alertKey = `hol-${curJdn}-${holName}`;
        if (!sentMap[alertKey]) {
            fireSystemNotification("🎉 Holiday Alert (የዛሬ በዓል)", holName);
            markAlertSent(alertKey);
        }
    });
}

async function requestNotificationPermissionFlow() {
    if (!("Notification" in window)) {
        updateAlertStatusBadge();
        showInAppToast("🔔 Background Mode", "Using built-in sound & toast alerts.");
        return;
    }
    if (Notification.permission === "default") {
        await Notification.requestPermission();
    }
    updateAlertStatusBadge();
    if (Notification.permission === "granted") {
        fireSystemNotification(
            "Ethio-Greg Calendar",
            "Background notifications are active! (የማሳሰቢያ ማንቂያዎች ተከፍተዋል)"
        );
        runBackgroundNotificationCheck();
    } else {
        showInAppToast(
            "🔔 Silent Background Mode",
            "Browser permission is blocked/off. In-app & sound reminders remain active."
        );
    }
}

if (notifyBtn) notifyBtn.addEventListener("click", requestNotificationPermissionFlow);

if (testAlertBtn) {
    testAlertBtn.addEventListener("click", async () => {
        if ("Notification" in window && Notification.permission === "default") {
            await Notification.requestPermission();
        }
        updateAlertStatusBadge();
        fireSystemNotification("🔔 Test Reminder Alert", "Background check & alert test completed!");
    });
}

setInterval(runBackgroundNotificationCheck, 30000);

// --- Analog & Digital Clock Logic ---
const clockTicksGroup = document.getElementById("clock-ticks");
const clockNumbersGroup = document.getElementById("clock-numbers");
const hourHand = document.getElementById("hour-hand");
const minuteHand = document.getElementById("minute-hand");
const secondHand = document.getElementById("second-hand");
const ethClockEl = document.getElementById("eth-clock");
const stdClockEl = document.getElementById("std-clock");
const clockModeBtn = document.getElementById("clock-mode-btn");
const analogBox = document.getElementById("analog-box");
const digitalBox = document.getElementById("digital-box");

(function buildAnalogDial() {
    const svgNS = "http://www.w3.org/2000/svg";
    for (let i = 0; i < 60; i++) {
        const angle = (i * 6) * (Math.PI / 180);
        const isMajor = i % 5 === 0;
        const rOuter = 86;
        const rInner = isMajor ? 77 : 82;
        const line = document.createElementNS(svgNS, "line");
        line.setAttribute("x1", 100 + rInner * Math.sin(angle));
        line.setAttribute("y1", 100 - rInner * Math.cos(angle));
        line.setAttribute("x2", 100 + rOuter * Math.sin(angle));
        line.setAttribute("y2", 100 - rOuter * Math.cos(angle));
        line.setAttribute("class", isMajor ? "tick-mark major" : "tick-mark");
        clockTicksGroup.appendChild(line);
    }
    for (let h = 1; h <= 12; h++) {
        const angle = (h * 30) * (Math.PI / 180);
        const rText = 64;
        const text = document.createElementNS(svgNS, "text");
        text.setAttribute("x", 100 + rText * Math.sin(angle));
        text.setAttribute("y", 100 - rText * Math.cos(angle));
        text.setAttribute("class", "clock-num");
        text.textContent = h;
        clockNumbersGroup.appendChild(text);
    }
})();

function applyClockMode() {
    const mode = appSettings.clockMode;
    const settingClockEl = document.getElementById("setting-clock-mode");
    if (settingClockEl) settingClockEl.value = mode;

    if (mode === "analog") {
        analogBox.classList.remove("hidden");
        digitalBox.classList.add("hidden");
        clockModeBtn.textContent = "Show: Analog Only";
    } else if (mode === "digital") {
        analogBox.classList.add("hidden");
        digitalBox.classList.remove("hidden");
        clockModeBtn.textContent = "Show: Digital Only";
    } else {
        analogBox.classList.remove("hidden");
        digitalBox.classList.remove("hidden");
        clockModeBtn.textContent = "Show: Both";
    }
}

clockModeBtn.addEventListener("click", () => {
    if (appSettings.clockMode === "both") appSettings.clockMode = "analog";
    else if (appSettings.clockMode === "analog") appSettings.clockMode = "digital";
    else appSettings.clockMode = "both";
    persistSettings();
    applyClockMode();
});

function updateClocks() {
    const d = new Date();
    const hours24 = d.getHours();
    const mins = d.getMinutes();
    const secs = d.getSeconds();
    const minsStr = String(mins).padStart(2, "0");
    const secsStr = String(secs).padStart(2, "0");

    const ethHour12 = ((hours24 + 6) % 12) || 12;
    let periodAmh = "ከቀኑ";
    if (hours24 >= 0 && hours24 < 6) periodAmh = "ከሌሊቱ";
    else if (hours24 >= 18) periodAmh = "ከምሽቱ";

    ethClockEl.textContent = `${periodAmh} ${ethHour12}:${minsStr}:${secsStr}`;
    stdClockEl.textContent = d.toLocaleTimeString([], { hour12: true });

    secondHand.setAttribute("transform", `rotate(${secs * 6} 100 100)`);
    minuteHand.setAttribute("transform", `rotate(${mins * 6 + secs * 0.1} 100 100)`);
    hourHand.setAttribute("transform", `rotate(${((ethHour12 % 12) * 30) + (mins * 0.5)} 100 100)`);
}
setInterval(updateClocks, 1000);
updateClocks();

// --- Populate Month Selectors Across Views ---
const ethSelectTargets = [
    document.getElementById("eth-jump-month"),
    document.getElementById("age-asof-month"),
    document.getElementById("quick-eth-month")
];

ethSelectTargets.forEach((sel) => {
    if (!sel) return;
    ethMonthsAmh.forEach((m, idx) => {
        const opt = document.createElement("option");
        opt.value = idx + 1;
        opt.textContent = `${idx + 1}. ${m} (${ethMonthsEng[idx]})`;
        sel.appendChild(opt);
    });
});

function populateMonthDropdown(selectEl, calType) {
    if (!selectEl) return;
    const prevVal = selectEl.value;
    selectEl.innerHTML = "";
    if (calType === "gregorian") {
        gregMonths.forEach((m, idx) => {
            const opt = document.createElement("option");
            opt.value = idx + 1;
            opt.textContent = `${idx + 1}. ${m} (${gregMonthsAmh[idx]})`;
            selectEl.appendChild(opt);
        });
    } else {
        ethMonthsAmh.forEach((m, idx) => {
            const opt = document.createElement("option");
            opt.value = idx + 1;
            opt.textContent = `${idx + 1}. ${m} (${ethMonthsEng[idx]})`;
            selectEl.appendChild(opt);
        });
    }
    if (prevVal) selectEl.value = prevVal;
}

const birthMonthEl = document.getElementById("birth-month");
const diffSMonthEl = document.getElementById("diff-s-month");
const diffEMonthEl = document.getElementById("diff-e-month");
const baseMonthEl = document.getElementById("base-month");
const gregJumpMonth = document.getElementById("greg-jump-month");

gregMonths.forEach((m, idx) => {
    const opt = document.createElement("option");
    opt.value = idx + 1;
    opt.textContent = `${idx + 1}. ${m}`;
    gregJumpMonth.appendChild(opt);
});

// --- App State ---
const now = new Date();
const todayJdn = gregorianToJdn(now.getFullYear(), now.getMonth() + 1, now.getDate());
const todayEth = jdnToEthiopian(todayJdn);
const todayGreg = { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };

let primaryIsEthiopian = appSettings.primaryCalendar !== "gregorian";
let numeralMode = appSettings.numeralMode || "both";
let viewEth = { year: todayEth.year, month: todayEth.month };
let viewGreg = { year: todayGreg.year, month: todayGreg.month };
let yearOverviewEthYear = todayEth.year;
let holidayListEthYear = todayEth.year;
let activeHolidayCategory = "all";
let selectedJdn = todayJdn;

(function prefillCalculatorDefaults() {
    populateMonthDropdown(birthMonthEl, "ethiopian");
    populateMonthDropdown(diffSMonthEl, "ethiopian");
    populateMonthDropdown(diffEMonthEl, "ethiopian");
    populateMonthDropdown(baseMonthEl, "ethiopian");

    document.getElementById("diff-s-day").value = todayEth.day;
    diffSMonthEl.value = todayEth.month;
    document.getElementById("diff-s-year").value = todayEth.year;

    document.getElementById("diff-e-day").value = todayEth.day;
    diffEMonthEl.value = todayEth.month;
    document.getElementById("diff-e-year").value = todayEth.year + 1;

    document.getElementById("base-day").value = todayEth.day;
    baseMonthEl.value = todayEth.month;
    document.getElementById("base-year").value = todayEth.year;

    document.getElementById("birth-day").value = 1;
    birthMonthEl.value = 1;
    document.getElementById("birth-year").value = todayEth.year - 20;

    document.getElementById("age-asof-day").value = todayEth.day;
    document.getElementById("age-asof-month").value = todayEth.month;
    document.getElementById("age-asof-year").value = todayEth.year;

    const qDay = document.getElementById("quick-eth-day");
    const qMonth = document.getElementById("quick-eth-month");
    const qYear = document.getElementById("quick-eth-year");
    if (qDay && qMonth && qYear) {
        qDay.value = todayEth.day;
        qMonth.value = todayEth.month;
        qYear.value = todayEth.year;
    }
})();

function pad2(n) { return String(n).padStart(2, "0"); }
function getGregMonthDays(year, month1to12) { return new Date(year, month1to12, 0).getDate(); }

function formatEthDateLabel(eth) {
    return `${getEthMonthLabel(eth.month - 1)} ${eth.day}, ${eth.year} ዓ.ም.`;
}

function formatGregDateLabel(greg) {
    return `${getGregMonthLabel(greg.month - 1)} ${greg.day}, ${greg.year}`;
}

function computeYmdDiff(startYmd, endYmd, monthCountInYear, daysInMonth) {
    let y = endYmd.year - startYmd.year;
    let m = endYmd.month - startYmd.month;
    let d = endYmd.day - startYmd.day;

    if (d < 0) {
        d += daysInMonth;
        m -= 1;
    }
    if (m < 0) {
        m += monthCountInYear;
        y -= 1;
    }
    return { years: Math.max(0, y), months: Math.max(0, m), days: Math.max(0, d) };
}

// --- Calendar Calculator Tabs & Logic ---
const calcTabBtns = document.querySelectorAll(".calc-tab-btn");
const calcPanels = document.querySelectorAll(".calc-panel");

calcTabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
        calcTabBtns.forEach((b) => b.classList.remove("highlight-btn"));
        btn.classList.add("highlight-btn");
        calcPanels.forEach((p) => p.classList.toggle("active", p.id === btn.dataset.calc));
    });
});

function readEthInput(dayId, monthId, yearId) {
    const y = parseInt(document.getElementById(yearId).value, 10) || todayEth.year;
    const m = parseInt(document.getElementById(monthId).value, 10) || 1;
    const maxDay = m === 13 ? (isEthLeapYear(y) ? 6 : 5) : 30;
    const d = Math.min(Math.max(1, parseInt(document.getElementById(dayId).value, 10) || 1), maxDay);
    return { year: y, month: m, day: d };
}

function readGregInput(dayId, monthId, yearId) {
    const y = parseInt(document.getElementById(yearId).value, 10) || todayGreg.year;
    const m = Math.min(Math.max(1, parseInt(document.getElementById(monthId).value, 10) || 1), 12);
    const maxDay = getGregMonthDays(y, m);
    const d = Math.min(Math.max(1, parseInt(document.getElementById(dayId).value, 10) || 1), maxDay);
    return { year: y, month: m, day: d };
}

const diffCalTypeEl = document.getElementById("diff-cal-type");
diffCalTypeEl.addEventListener("change", () => {
    const isGreg = diffCalTypeEl.value === "gregorian";
    populateMonthDropdown(diffSMonthEl, diffCalTypeEl.value);
    populateMonthDropdown(diffEMonthEl, diffCalTypeEl.value);
    document.getElementById("diff-start-heading").textContent = isGreg
        ? "Start Date (መነሻ ቀን - Gregorian)"
        : "Start Date (መነሻ ቀን - Ethiopian)";
    document.getElementById("diff-end-heading").textContent = isGreg
        ? "End Date (መድረሻ ቀን - Gregorian)"
        : "End Date (መድረሻ ቀን - Ethiopian)";
    if (isGreg) {
        document.getElementById("diff-s-day").value = todayGreg.day;
        diffSMonthEl.value = todayGreg.month;
        document.getElementById("diff-s-year").value = todayGreg.year;
        document.getElementById("diff-e-day").value = todayGreg.day;
        diffEMonthEl.value = todayGreg.month;
        document.getElementById("diff-e-year").value = todayGreg.year + 1;
    } else {
        document.getElementById("diff-s-day").value = todayEth.day;
        diffSMonthEl.value = todayEth.month;
        document.getElementById("diff-s-year").value = todayEth.year;
        document.getElementById("diff-e-day").value = todayEth.day;
        diffEMonthEl.value = todayEth.month;
        document.getElementById("diff-e-year").value = todayEth.year + 1;
    }
});

document.getElementById("calc-diff-btn").addEventListener("click", () => {
    const isGreg = diffCalTypeEl.value === "gregorian";
    const s = isGreg
        ? readGregInput("diff-s-day", "diff-s-month", "diff-s-year")
        : readEthInput("diff-s-day", "diff-s-month", "diff-s-year");
    const e = isGreg
        ? readGregInput("diff-e-day", "diff-e-month", "diff-e-year")
        : readEthInput("diff-e-day", "diff-e-month", "diff-e-year");

    const jdn1 = isGreg ? gregorianToJdn(s.year, s.month, s.day) : ethiopianToJdn(s.year, s.month, s.day);
    const jdn2 = isGreg ? gregorianToJdn(e.year, e.month, e.day) : ethiopianToJdn(e.year, e.month, e.day);

    const minJdn = Math.min(jdn1, jdn2);
    const maxJdn = Math.max(jdn1, jdn2);
    const diffDays = maxJdn - minJdn;
    const weeks = (diffDays / 7).toFixed(1);

    const ymd = isGreg
        ? computeYmdDiff(jdnToGregorian(minJdn), jdnToGregorian(maxJdn), 12, 30)
        : computeYmdDiff(jdnToEthiopian(minJdn), jdnToEthiopian(maxJdn), 13, 30);

    document.getElementById("diff-result").innerHTML = `
        <strong>Total Difference:</strong> ${diffDays.toLocaleString()} days (${diffDays.toLocaleString()} ቀናት)<br>
        <strong>Calendar Breakdown:</strong> ${ymd.years} year(s), ${ymd.months} month(s), ${ymd.days} day(s)<br>
        <strong>In Weeks:</strong> ~${weeks} weeks
    `;
});

const addsubCalTypeEl = document.getElementById("addsub-cal-type");
addsubCalTypeEl.addEventListener("change", () => {
    const isGreg = addsubCalTypeEl.value === "gregorian";
    populateMonthDropdown(baseMonthEl, addsubCalTypeEl.value);
    document.getElementById("addsub-base-heading").textContent = isGreg
        ? "Base Date (መነሻ ቀን - Gregorian)"
        : "Base Date (መነሻ ቀን - Ethiopian)";
    if (isGreg) {
        document.getElementById("base-day").value = todayGreg.day;
        baseMonthEl.value = todayGreg.month;
        document.getElementById("base-year").value = todayGreg.year;
    } else {
        document.getElementById("base-day").value = todayEth.day;
        baseMonthEl.value = todayEth.month;
        document.getElementById("base-year").value = todayEth.year;
    }
});

document.getElementById("calc-addsub-btn").addEventListener("click", () => {
    const isGreg = addsubCalTypeEl.value === "gregorian";
    const base = isGreg
        ? readGregInput("base-day", "base-month", "base-year")
        : readEthInput("base-day", "base-month", "base-year");
    const baseJdn = isGreg ? gregorianToJdn(base.year, base.month, base.day) : ethiopianToJdn(base.year, base.month, base.day);

    const offsetRaw = parseInt(document.getElementById("days-offset").value, 10) || 0;
    const op = document.getElementById("days-op").value;
    const delta = op === "sub" ? -Math.abs(offsetRaw) : Math.abs(offsetRaw);

    const targetJdn = baseJdn + delta;
    const resEth = jdnToEthiopian(targetJdn);
    const resGreg = jdnToGregorian(targetJdn);
    const dow = (targetJdn + 1) % 7;

    document.getElementById("addsub-result").innerHTML = `
        <strong>Resulting Ethiopian Date:</strong> ${formatEthDateLabel(resEth)} (${getWeekdayLabel(dow)})<br>
        <strong>Gregorian Equivalent:</strong> ${formatGregDateLabel(resGreg)}
    `;
});

const ageCalTypeEl = document.getElementById("age-cal-type");
const ageTargetModeEl = document.getElementById("age-target-mode");
const ageCustomTargetBox = document.getElementById("age-custom-target-box");
const ageBirthHeading = document.getElementById("age-birth-heading");

ageCalTypeEl.addEventListener("change", () => {
    const type = ageCalTypeEl.value;
    populateMonthDropdown(birthMonthEl, type);
    if (type === "gregorian") {
        ageBirthHeading.textContent = "Birth Date (የትውልድ ቀን - Gregorian)";
        document.getElementById("birth-day").value = todayGreg.day;
        birthMonthEl.value = todayGreg.month;
        document.getElementById("birth-year").value = todayGreg.year - 20;
    } else {
        ageBirthHeading.textContent = "Birth Date (የትውልድ ቀን - Ethiopian)";
        document.getElementById("birth-day").value = todayEth.day;
        birthMonthEl.value = todayEth.month;
        document.getElementById("birth-year").value = todayEth.year - 20;
    }
});

ageTargetModeEl.addEventListener("change", () => {
    ageCustomTargetBox.style.display = ageTargetModeEl.value === "custom" ? "block" : "none";
});

document.getElementById("age-use-selected-btn").addEventListener("click", () => {
    const selEth = jdnToEthiopian(selectedJdn);
    const selGreg = jdnToGregorian(selectedJdn);
    if (ageCalTypeEl.value === "gregorian") {
        document.getElementById("birth-day").value = selGreg.day;
        birthMonthEl.value = selGreg.month;
        document.getElementById("birth-year").value = selGreg.year;
    } else {
        document.getElementById("birth-day").value = selEth.day;
        birthMonthEl.value = selEth.month;
        document.getElementById("birth-year").value = selEth.year;
    }
    document.getElementById("calc-age-btn").click();
});

document.getElementById("calc-age-btn").addEventListener("click", () => {
    const calType = ageCalTypeEl.value;
    const birthParts = calType === "gregorian"
        ? readGregInput("birth-day", "birth-month", "birth-year")
        : readEthInput("birth-day", "birth-month", "birth-year");

    const birthJdn = calType === "gregorian"
        ? gregorianToJdn(birthParts.year, birthParts.month, birthParts.day)
        : ethiopianToJdn(birthParts.year, birthParts.month, birthParts.day);

    const asOfJdn = ageTargetModeEl.value === "custom"
        ? (() => {
            const t = readEthInput("age-asof-day", "age-asof-month", "age-asof-year");
            return ethiopianToJdn(t.year, t.month, t.day);
        })()
        : todayJdn;

    const ageResultEl = document.getElementById("age-result");
    if (birthJdn > asOfJdn) {
        ageResultEl.innerHTML = `<strong>Note:</strong> Birth date is after the selected calculation date.`;
        return;
    }

    const birthEth = jdnToEthiopian(birthJdn);
    const birthGreg = jdnToGregorian(birthJdn);
    const asOfEth = jdnToEthiopian(asOfJdn);
    const asOfGreg = jdnToGregorian(asOfJdn);
    const birthDow = (birthJdn + 1) % 7;

    const ymd = calType === "gregorian"
        ? computeYmdDiff(birthGreg, asOfGreg, 12, 30)
        : computeYmdDiff(birthEth, asOfEth, 13, 30);

    const totalDays = asOfJdn - birthJdn;
    const totalWeeks = (totalDays / 7).toFixed(1);
    const totalHours = (totalDays * 24).toLocaleString();
    const zodiacOrSeason = ethMonthsAmh[birthEth.month - 1];

    let nextEthBYear = asOfEth.year;
    const clampEthDay = (yr, mo, da) => Math.min(da, mo === 13 ? (isEthLeapYear(yr) ? 6 : 5) : 30);
    let nextEthBJdn = ethiopianToJdn(nextEthBYear, birthEth.month, clampEthDay(nextEthBYear, birthEth.month, birthEth.day));
    if (nextEthBJdn < asOfJdn) {
        nextEthBYear += 1;
        nextEthBJdn = ethiopianToJdn(nextEthBYear, birthEth.month, clampEthDay(nextEthBYear, birthEth.month, birthEth.day));
    }
    const daysToNextEthBday = nextEthBJdn - asOfJdn;
    const nextEthBdayDow = (nextEthBJdn + 1) % 7;
    const upcomingEthAge = jdnToEthiopian(nextEthBJdn).year - birthEth.year;

    const milestones = [18, 25, 30, 40, 50, 60, 75]
        .filter((mAge) => mAge > ymd.years)
        .slice(0, 3)
        .map((mAge) => {
            const mYear = birthEth.year + mAge;
            const mJdn = ethiopianToJdn(mYear, birthEth.month, clampEthDay(mYear, birthEth.month, birthEth.day));
            const mGreg = jdnToGregorian(mJdn);
            return `<li><strong>Age ${mAge}:</strong> ${formatEthDateLabel(jdnToEthiopian(mJdn))} (${formatGregDateLabel(mGreg)})</li>`;
        })
        .join("");

    ageResultEl.innerHTML = `
        <div><strong>🎂 Exact Age:</strong> ${ymd.years} years, ${ymd.months} months, ${ymd.days} days</div>
        <div><strong>📅 Birth Date:</strong> ${formatEthDateLabel(birthEth)} • ${formatGregDateLabel(birthGreg)} (${getWeekdayLabel(birthDow)})</div>
        <div><strong>🎉 Next Eth. Birthday:</strong> In <strong>${daysToNextEthBday}</strong> day(s) — ${formatEthDateLabel(jdnToEthiopian(nextEthBJdn))} (${getWeekdayLabel(nextEthBdayDow)}) • Turning <strong>${upcomingEthAge}</strong></div>

        <div class="age-stats-grid">
            <div class="age-stat-card">
                <span class="age-stat-label">Total Days Lived</span>
                <span class="age-stat-val">${totalDays.toLocaleString()}</span>
            </div>
            <div class="age-stat-card">
                <span class="age-stat-label">Total Weeks</span>
                <span class="age-stat-val">${Number(totalWeeks).toLocaleString()}</span>
            </div>
            <div class="age-stat-card">
                <span class="age-stat-label">Approx. Hours</span>
                <span class="age-stat-val">${totalHours}</span>
            </div>
            <div class="age-stat-card">
                <span class="age-stat-label">Eth. Birth Month</span>
                <span class="age-stat-val">${zodiacOrSeason}</span>
            </div>
        </div>

        ${milestones ? `<ul class="age-milestones-list">${milestones}</ul>` : ""}
    `;
});

// --- Calendar Grid, Year Overview, Categorized Holidays, Notes & Settings ---
const ethTitleEl = document.getElementById("eth-title");
const gregSubTitleEl = document.getElementById("greg-sub-title");
const calendarGridEl = document.getElementById("calendar-grid");
const selectedDayDetailsEl = document.getElementById("selected-day-details");
const selectedEthEl = document.getElementById("selected-eth-date");
const selectedGregEl = document.getElementById("selected-greg-date");

const yearOverviewHeading = document.getElementById("year-overview-heading");
const yearMonthsGrid = document.getElementById("year-months-grid");
const yrPrevBtn = document.getElementById("yr-prev-btn");
const yrNextBtn = document.getElementById("yr-next-btn");

const prevYearBtn = document.getElementById("prev-year-btn");
const nextYearBtn = document.getElementById("next-year-btn");
const prevMonthBtn = document.getElementById("prev-month-btn");
const nextMonthBtn = document.getElementById("next-month-btn");
const toggleCalendarModeBtn = document.getElementById("toggle-calendar-mode");
const toggleNumeralModeBtn = document.getElementById("toggle-numeral-mode");
const todayBtn = document.getElementById("today-btn");

const ethJumpDay = document.getElementById("eth-jump-day");
const ethJumpMonth = document.getElementById("eth-jump-month");
const ethJumpYear = document.getElementById("eth-jump-year");
const ethSetBtn = document.getElementById("eth-set-btn");

const gregJumpDay = document.getElementById("greg-jump-day");
const gregJumpYear = document.getElementById("greg-jump-year");
const gregSetBtn = document.getElementById("greg-set-btn");

const holidaysYearHeading = document.getElementById("holidays-year-heading");
const holPrevYearBtn = document.getElementById("hol-prev-year");
const holNextYearBtn = document.getElementById("hol-next-year");
const holCatBtns = document.querySelectorAll(".hol-cat-btn");
const searchInputEl = document.getElementById("search-input");
const holidaysListContainer = document.getElementById("holidays-list-container");

const notesSelectedDateEl = document.getElementById("notes-selected-date");
const eventInputEl = document.getElementById("event-input");
const eventTimeInputEl = document.getElementById("event-time-input");
const eventRepeatInputEl = document.getElementById("event-repeat-input");
const addEventBtn = document.getElementById("add-event-btn");
const eventListEl = document.getElementById("event-list");
const exportNotesBtn = document.getElementById("export-notes-btn");
const importNotesInput = document.getElementById("import-notes-input");

holCatBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
        holCatBtns.forEach((b) => b.classList.remove("highlight-btn"));
        btn.classList.add("highlight-btn");
        activeHolidayCategory = btn.dataset.cat;
        renderHolidaysView();
    });
});

function createDayCell(jdn, primaryDayNumber, geezDayNumber, isSunday) {
    const cell = document.createElement("div");
    cell.className = "day-cell";
    if (isSunday) cell.classList.add("sunday-cell");
    if (jdn === todayJdn) cell.classList.add("today");
    if (jdn === selectedJdn) cell.classList.add("selected");

    const holidays = getHolidaysForJdn(jdn);
    const dayEvents = getEventsForJdn(jdn);
    if (holidays.length > 0) cell.classList.add("holiday-day");

    const topRow = document.createElement("div");
    topRow.className = "cell-top";

    if (numeralMode === "both" || numeralMode === "geez") {
        const geezSpan = document.createElement("span");
        geezSpan.className = "geez-num";
        geezSpan.textContent = toGeez(geezDayNumber);
        topRow.appendChild(geezSpan);
    }

    const indBox = document.createElement("div");
    indBox.className = "indicators";
    if (holidays.length > 0) {
        const hDot = document.createElement("span");
        hDot.className = "mini-dot h-dot";
        hDot.title = holidays.join(", ");
        indBox.appendChild(hDot);
    }
    if (dayEvents.length > 0) {
        const eDot = document.createElement("span");
        eDot.className = "mini-dot e-dot";
        eDot.title = `${dayEvents.length} note(s)`;
        indBox.appendChild(eDot);
    }
    topRow.appendChild(indBox);
    cell.appendChild(topRow);

    if (numeralMode === "both" || numeralMode === "arabic") {
        const numSpan = document.createElement("span");
        numSpan.className = "arabic-num";
        numSpan.textContent = primaryDayNumber;
        cell.appendChild(numSpan);
    }

    cell.addEventListener("click", () => {
        selectedJdn = jdn;
        render();
    });

    return cell;
}

function renderSelectedDayDetails() {
    if (!selectedDayDetailsEl) return;
    if (!appSettings.showDayDetails) {
        selectedDayDetailsEl.classList.add("hidden");
        return;
    }
    selectedDayDetailsEl.classList.remove("hidden");

    const eth = jdnToEthiopian(selectedJdn);
    const greg = jdnToGregorian(selectedJdn);
    const dow = (selectedJdn + 1) % 7;
    const holidays = getHolidaysForJdn(selectedJdn);
    const notes = getEventsForJdn(selectedJdn).map((ev) => {
        const parts = [ev.text];
        if (ev.time) parts.push(`⏰ ${ev.time}`);
        if (ev.repeat === "yearly") parts.push("🔁 Yearly");
        return parts.join(" ");
    });

    const holText = holidays.length > 0 ? holidays.join(" • ") : "None / የለም";
    const noteText = notes.length > 0 ? notes.join(" | ") : "None / የለም";

    selectedDayDetailsEl.innerHTML = `
        <div><strong>${getWeekdayLabel(dow)}:</strong> ${formatEthDateLabel(eth)} ↔ ${formatGregDateLabel(greg)}</div>
        <div><strong>🎉 Holidays / በዓላት:</strong> ${holText}</div>
        <div><strong>📝 Notes & Alarms / ማስታወሻ:</strong> ${noteText}</div>
    `;
}

function renderCalendarGrid() {
    calendarGridEl.innerHTML = "";

    if (primaryIsEthiopian) {
        toggleCalendarModeBtn.textContent = "Primary: Ethiopian";
        ethTitleEl.textContent = `${getEthMonthLabel(viewEth.month - 1)} ${viewEth.year} ዓ.ም.`;

        const daysInEthMonth = viewEth.month === 13 ? (isEthLeapYear(viewEth.year) ? 6 : 5) : 30;
        const firstJdn = ethiopianToJdn(viewEth.year, viewEth.month, 1);
        const lastJdn = ethiopianToJdn(viewEth.year, viewEth.month, daysInEthMonth);
        const gStart = jdnToGregorian(firstJdn);
        const gEnd = jdnToGregorian(lastJdn);

        gregSubTitleEl.textContent =
            gStart.month === gEnd.month && gStart.year === gEnd.year
                ? `${getGregMonthLabel(gStart.month - 1)} ${gStart.year}`
                : `${getGregMonthLabel(gStart.month - 1)} ${gStart.year} – ${getGregMonthLabel(gEnd.month - 1)} ${gEnd.year}`;

        const monOffset = (((firstJdn + 1) % 7) + 6) % 7;
        for (let i = 0; i < monOffset; i++) {
            const empty = document.createElement("div");
            empty.className = "day-cell empty";
            calendarGridEl.appendChild(empty);
        }

        for (let d = 1; d <= daysInEthMonth; d++) {
            const jdn = ethiopianToJdn(viewEth.year, viewEth.month, d);
            const isSunday = ((jdn + 1) % 7) === 0;
            calendarGridEl.appendChild(createDayCell(jdn, d, d, isSunday));
        }
    } else {
        toggleCalendarModeBtn.textContent = "Primary: Gregorian";
        ethTitleEl.textContent = `${getGregMonthLabel(viewGreg.month - 1)} ${viewGreg.year}`;

        const daysInGregMonth = getGregMonthDays(viewGreg.year, viewGreg.month);
        const firstJdn = gregorianToJdn(viewGreg.year, viewGreg.month, 1);
        const lastJdn = gregorianToJdn(viewGreg.year, viewGreg.month, daysInGregMonth);
        const eStart = jdnToEthiopian(firstJdn);
        const eEnd = jdnToEthiopian(lastJdn);

        gregSubTitleEl.textContent =
            eStart.month === eEnd.month && eStart.year === eEnd.year
                ? `${getEthMonthLabel(eStart.month - 1)} ${eStart.year} ዓ.ም.`
                : `${getEthMonthLabel(eStart.month - 1)} ${eStart.year} – ${getEthMonthLabel(eEnd.month - 1)} ${eEnd.year} ዓ.ም.`;

        const monOffset = (((firstJdn + 1) % 7) + 6) % 7;
        for (let i = 0; i < monOffset; i++) {
            const empty = document.createElement("div");
            empty.className = "day-cell empty";
            calendarGridEl.appendChild(empty);
        }

        for (let d = 1; d <= daysInGregMonth; d++) {
            const jdn = gregorianToJdn(viewGreg.year, viewGreg.month, d);
            const isSunday = ((jdn + 1) % 7) === 0;
            const ethForCell = jdnToEthiopian(jdn);
            calendarGridEl.appendChild(createDayCell(jdn, d, ethForCell.day, isSunday));
        }
    }

    if (numeralMode === "both") toggleNumeralModeBtn.textContent = "Numerals: Ge'ez + 123";
    else if (numeralMode === "geez") toggleNumeralModeBtn.textContent = "Numerals: Ge'ez Only";
    else toggleNumeralModeBtn.textContent = "Numerals: 123 Only";

    const selEth = jdnToEthiopian(selectedJdn);
    const selGreg = jdnToGregorian(selectedJdn);
    selectedEthEl.textContent = `${getEthMonthLabel(selEth.month - 1)} ${selEth.day}, ${selEth.year}`;
    selectedGregEl.textContent = `${getGregMonthLabel(selGreg.month - 1)} ${selGreg.day}, ${selGreg.year}`;

    renderSelectedDayDetails();
}

function renderYearOverview() {
    yearOverviewHeading.textContent = `13-Month Ethiopian Year — ${yearOverviewEthYear} ዓ.ም.`;
    yearMonthsGrid.innerHTML = "";

    for (let m = 1; m <= 13; m++) {
        const card = document.createElement("div");
        card.className = "mini-month-card";

        const title = document.createElement("div");
        title.className = "mini-month-title";
        title.textContent = `${m}. ${getEthMonthLabel(m - 1)}`;
        card.appendChild(title);

        const grid = document.createElement("div");
        grid.className = "mini-days-grid";

        const firstJdn = ethiopianToJdn(yearOverviewEthYear, m, 1);
        const totalDays = m === 13 ? (isEthLeapYear(yearOverviewEthYear) ? 6 : 5) : 30;
        const monOffset = (((firstJdn + 1) % 7) + 6) % 7;

        for (let i = 0; i < monOffset; i++) grid.appendChild(document.createElement("div"));

        for (let d = 1; d <= totalDays; d++) {
            const jdn = ethiopianToJdn(yearOverviewEthYear, m, d);
            const md = document.createElement("div");
            md.className = "mini-day";
            md.textContent = d;
            if (jdn === todayJdn) md.classList.add("today");
            else if (getHolidaysForJdn(jdn).length > 0) md.classList.add("holiday");
            grid.appendChild(md);
        }

        card.appendChild(grid);
        card.addEventListener("click", () => {
            primaryIsEthiopian = true;
            viewEth = { year: yearOverviewEthYear, month: m };
            switchView("calendar-view");
        });
        yearMonthsGrid.appendChild(card);
    }
}

function getCategoryBadgeText(cat) {
    if (cat === "national") return "🇪🇹 National / ብሔራዊ";
    if (cat === "muslim") return "☪️ Muslim Feast / የሙስሊም በዓል";
    return "✝️ Christian / ክርስቲያን";
}

function renderHolidaysView() {
    holidaysYearHeading.textContent = `Holidays & Feasts — ${holidayListEthYear} ዓ.ም.`;
    const q = searchInputEl.value.trim().toLowerCase();
    holidaysListContainer.innerHTML = "";

    const startJdn = ethiopianToJdn(holidayListEthYear, 1, 1);
    const endJdn = ethiopianToJdn(holidayListEthYear, 13, isEthLeapYear(holidayListEthYear) ? 6 : 5);

    for (let j = startJdn; j <= endJdn; j++) {
        const holItems = getHolidayItemsForJdn(j);
        if (holItems.length === 0) continue;

        const eth = jdnToEthiopian(j);
        const greg = jdnToGregorian(j);
        const dateLabel = `${getEthMonthLabel(eth.month - 1)} ${eth.day}, ${eth.year} (${getGregMonthLabel(greg.month - 1)} ${greg.day}, ${greg.year})`;

        for (const item of holItems) {
            if (activeHolidayCategory !== "all" && item.category !== activeHolidayCategory) continue;
            if (q && !item.name.toLowerCase().includes(q) && !dateLabel.toLowerCase().includes(q)) continue;

            const row = document.createElement("div");
            row.className = `holiday-row ${item.category === "muslim" ? "muslim-row" : ""}`;
            const icon = item.category === "muslim" ? "☪️" : "🎉";
            row.innerHTML = `
                <div class="holiday-main">
                    <span class="holiday-name">${icon} ${item.name}</span>
                    <span class="holiday-cat-tag">${getCategoryBadgeText(item.category)}</span>
                </div>
                <span class="holiday-date-tag">${dateLabel}</span>
            `;
            row.addEventListener("click", () => {
                primaryIsEthiopian = true;
                viewEth = { year: eth.year, month: eth.month };
                selectedJdn = j;
                switchView("calendar-view");
            });
            holidaysListContainer.appendChild(row);
        }
    }

    if (!holidaysListContainer.children.length) {
        holidaysListContainer.innerHTML = `<div class="holiday-row"><span class="holiday-date-tag">No matching holidays found for this filter.</span></div>`;
    }
}

function renderNotesView() {
    const eth = jdnToEthiopian(selectedJdn);
    const greg = jdnToGregorian(selectedJdn);
    notesSelectedDateEl.textContent = `${formatEthDateLabel(eth)} (${pad2(greg.day)}/${pad2(greg.month)}/${greg.year})`;

    const directEvents = (eventsStore[selectedJdn] || []).map(normalizeEventEntry);
    const allForDay = getEventsForJdn(selectedJdn);
    eventListEl.innerHTML = "";

    if (allForDay.length === 0) {
        eventListEl.innerHTML = `<li class="event-item"><span>No notes or alarms saved for this date yet.</span></li>`;
        return;
    }

    allForDay.forEach((ev, idx) => {
        const li = document.createElement("li");
        li.className = "event-item";

        const metaParts = [];
        if (ev.time) metaParts.push(`⏰ ${ev.time}`);
        if (ev.repeat === "yearly") metaParts.push("🔁 Yearly");
        const metaStr = metaParts.length > 0 ? ` <strong>(${metaParts.join(" • ")})</strong>` : "";

        const span = document.createElement("span");
        span.innerHTML = `📝 ${ev.text}${metaStr}`;

        li.appendChild(span);

        if (!ev.isRecurringInstance && idx < directEvents.length) {
            const delBtn = document.createElement("button");
            delBtn.className = "del-event-btn";
            delBtn.textContent = "Delete";
            delBtn.addEventListener("click", () => {
                eventsStore[selectedJdn].splice(idx, 1);
                if (eventsStore[selectedJdn].length === 0) delete eventsStore[selectedJdn];
                saveEvents(eventsStore);
                render();
            });
            li.appendChild(delBtn);
        }

        eventListEl.appendChild(li);
    });
}

function syncSettingsFormUI() {
    const sLang = document.getElementById("setting-language");
    const sTheme = document.getElementById("setting-theme");
    const sPrim = document.getElementById("setting-primary-cal");
    const sNum = document.getElementById("setting-numerals");
    const sClock = document.getElementById("setting-clock-mode");
    const sAuto = document.getElementById("setting-auto-alert");
    const sSound = document.getElementById("setting-sound-alert");
    const sDetails = document.getElementById("setting-show-details");

    if (sLang) sLang.value = appSettings.language;
    if (sTheme) sTheme.value = appSettings.theme;
    if (sPrim) sPrim.value = appSettings.primaryCalendar;
    if (sNum) sNum.value = appSettings.numeralMode;
    if (sClock) sClock.value = appSettings.clockMode;
    if (sAuto) sAuto.checked = appSettings.autoAlert;
    if (sSound) sSound.checked = appSettings.soundAlert;
    if (sDetails) sDetails.checked = appSettings.showDayDetails;
    if (autoReminderCheck) autoReminderCheck.checked = appSettings.autoAlert;
}

function render() {
    applyLanguageLabels();
    applyTheme();
    applyClockMode();
    updateAlertStatusBadge();
    syncSettingsFormUI();
    renderCalendarGrid();
    renderYearOverview();
    renderHolidaysView();
    renderNotesView();
}

// --- Navigation & Jump Event Listeners ---
prevYearBtn.addEventListener("click", () => {
    if (primaryIsEthiopian) viewEth.year -= 1;
    else viewGreg.year -= 1;
    render();
});

nextYearBtn.addEventListener("click", () => {
    if (primaryIsEthiopian) viewEth.year += 1;
    else viewGreg.year += 1;
    render();
});

prevMonthBtn.addEventListener("click", () => {
    if (primaryIsEthiopian) {
        viewEth.month -= 1;
        if (viewEth.month < 1) { viewEth.month = 13; viewEth.year -= 1; }
    } else {
        viewGreg.month -= 1;
        if (viewGreg.month < 1) { viewGreg.month = 12; viewGreg.year -= 1; }
    }
    render();
});

nextMonthBtn.addEventListener("click", () => {
    if (primaryIsEthiopian) {
        viewEth.month += 1;
        if (viewEth.month > 13) { viewEth.month = 1; viewEth.year += 1; }
    } else {
        viewGreg.month += 1;
        if (viewGreg.month > 12) { viewGreg.month = 1; viewGreg.year += 1; }
    }
    render();
});

toggleCalendarModeBtn.addEventListener("click", () => {
    primaryIsEthiopian = !primaryIsEthiopian;
    appSettings.primaryCalendar = primaryIsEthiopian ? "ethiopian" : "gregorian";
    persistSettings();
    const refEth = jdnToEthiopian(selectedJdn);
    const refGreg = jdnToGregorian(selectedJdn);
    viewEth = { year: refEth.year, month: refEth.month };
    viewGreg = { year: refGreg.year, month: refGreg.month };
    render();
});

toggleNumeralModeBtn.addEventListener("click", () => {
    if (numeralMode === "both") numeralMode = "geez";
    else if (numeralMode === "geez") numeralMode = "arabic";
    else numeralMode = "both";
    appSettings.numeralMode = numeralMode;
    persistSettings();
    render();
});

todayBtn.addEventListener("click", () => {
    selectedJdn = todayJdn;
    viewEth = { year: todayEth.year, month: todayEth.month };
    viewGreg = { year: todayGreg.year, month: todayGreg.month };
    render();
});

yrPrevBtn.addEventListener("click", () => { yearOverviewEthYear -= 1; renderYearOverview(); });
yrNextBtn.addEventListener("click", () => { yearOverviewEthYear += 1; renderYearOverview(); });

ethSetBtn.addEventListener("click", () => {
    const y = parseInt(ethJumpYear.value, 10) || todayEth.year;
    const m = parseInt(ethJumpMonth.value, 10) || 1;
    const maxDay = m === 13 ? (isEthLeapYear(y) ? 6 : 5) : 30;
    const d = Math.min(Math.max(1, parseInt(ethJumpDay.value, 10) || 1), maxDay);
    selectedJdn = ethiopianToJdn(y, m, d);
    viewEth = { year: y, month: m };
    primaryIsEthiopian = true;
    switchView("calendar-view");
});

gregSetBtn.addEventListener("click", () => {
    const y = parseInt(gregJumpYear.value, 10) || todayGreg.year;
    const m = parseInt(gregJumpMonth.value, 10) || 1;
    const maxDay = getGregMonthDays(y, m);
    const d = Math.min(Math.max(1, parseInt(gregJumpDay.value, 10) || 1), maxDay);
    selectedJdn = gregorianToJdn(y, m, d);
    viewGreg = { year: y, month: m };
    primaryIsEthiopian = false;
    switchView("calendar-view");
});

holPrevYearBtn.addEventListener("click", () => { holidayListEthYear -= 1; renderHolidaysView(); });
holNextYearBtn.addEventListener("click", () => { holidayListEthYear += 1; renderHolidaysView(); });
searchInputEl.addEventListener("input", renderHolidaysView);

addEventBtn.addEventListener("click", () => {
    const text = eventInputEl.value.trim();
    if (!text) return;
    const timeVal = eventTimeInputEl ? eventTimeInputEl.value : "";
    const repeatVal = eventRepeatInputEl ? eventRepeatInputEl.value : "none";

    if (!eventsStore[selectedJdn]) eventsStore[selectedJdn] = [];
    eventsStore[selectedJdn].push({
        text,
        time: timeVal,
        repeat: repeatVal === "yearly" ? "yearly" : "none"
    });
    saveEvents(eventsStore);
    eventInputEl.value = "";
    if (eventTimeInputEl) eventTimeInputEl.value = "";
    render();
    runBackgroundNotificationCheck();
});

eventInputEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter") addEventBtn.click();
});

exportNotesBtn.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(eventsStore, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ethio-greg-notes-${todayGreg.year}-${pad2(todayGreg.month)}-${pad2(todayGreg.day)}.json`;
    a.click();
    URL.revokeObjectURL(url);
});

importNotesInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
        try {
            const imported = JSON.parse(reader.result);
            if (typeof imported === "object" && imported !== null) {
                Object.keys(imported).forEach((k) => {
                    if (Array.isArray(imported[k])) {
                        eventsStore[k] = imported[k].map(normalizeEventEntry).filter((x) => x.text.trim().length > 0);
                    }
                });
                saveEvents(eventsStore);
                render();
            }
        } catch {
            // Ignore invalid JSON file
        }
    };
    reader.readAsText(file);
    e.target.value = "";
});

// --- Settings Controls Event Listeners ---
document.getElementById("setting-language").addEventListener("change", (e) => {
    appSettings.language = e.target.value;
    persistSettings();
    render();
});

document.getElementById("setting-theme").addEventListener("change", (e) => {
    appSettings.theme = e.target.value;
    persistSettings();
    applyTheme();
});

document.getElementById("setting-primary-cal").addEventListener("change", (e) => {
    appSettings.primaryCalendar = e.target.value;
    primaryIsEthiopian = appSettings.primaryCalendar === "ethiopian";
    persistSettings();
    render();
});

document.getElementById("setting-numerals").addEventListener("change", (e) => {
    appSettings.numeralMode = e.target.value;
    numeralMode = appSettings.numeralMode;
    persistSettings();
    render();
});

document.getElementById("setting-clock-mode").addEventListener("change", (e) => {
    appSettings.clockMode = e.target.value;
    persistSettings();
    applyClockMode();
});

document.getElementById("setting-auto-alert").addEventListener("change", (e) => {
    appSettings.autoAlert = e.target.checked;
    persistSettings();
    updateAlertStatusBadge();
    if (appSettings.autoAlert) runBackgroundNotificationCheck();
});

document.getElementById("setting-sound-alert").addEventListener("change", (e) => {
    appSettings.soundAlert = e.target.checked;
    persistSettings();
    if (appSettings.soundAlert) playAlertBeep();
});

document.getElementById("setting-show-details").addEventListener("change", (e) => {
    appSettings.showDayDetails = e.target.checked;
    persistSettings();
    renderSelectedDayDetails();
});

document.getElementById("setting-req-perm-btn").addEventListener("click", requestNotificationPermissionFlow);

document.getElementById("setting-test-sound-btn").addEventListener("click", () => {
    fireSystemNotification("🔊 Sound & Alert Test", `Developer: ${DEVELOPER_INFO.name} (${DEVELOPER_INFO.id})`);
});

document.getElementById("quick-convert-btn").addEventListener("click", () => {
    const eth = readEthInput("quick-eth-day", "quick-eth-month", "quick-eth-year");
    const jdn = ethiopianToJdn(eth.year, eth.month, eth.day);
    const greg = jdnToGregorian(jdn);
    const dow = (jdn + 1) % 7;
    document.getElementById("quick-convert-output").textContent =
        `${formatEthDateLabel(eth)} → ${formatGregDateLabel(greg)} (${getWeekdayLabel(dow)})`;
});

document.getElementById("settings-export-btn").addEventListener("click", () => exportNotesBtn.click());

document.getElementById("settings-clear-alerts-btn").addEventListener("click", () => {
    localStorage.removeItem(SENT_ALERTS_KEY);
    showInAppToast("🧹 Alert History Cleared", "Sent alert log has been reset.");
});

document.getElementById("settings-clear-notes-btn").addEventListener("click", () => {
    eventsStore = {};
    saveEvents(eventsStore);
    render();
    showInAppToast("🗑️ Notes Cleared", "All saved notes have been removed.");
});

document.getElementById("reset-settings-btn").addEventListener("click", () => {
    appSettings = { ...DEFAULT_SETTINGS };
    primaryIsEthiopian = true;
    numeralMode = "both";
    persistSettings();
    render();
    showInAppToast("↺ Settings Reset", "Default preferences restored.");
});

// --- Keyboard Shortcuts ---
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isDrawerOpen()) {
        closeDrawer();
        return;
    }
    const tag = document.activeElement ? document.activeElement.tagName : "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (e.key === "t" || e.key === "T") todayBtn.click();
    else if (e.key === "ArrowLeft") prevMonthBtn.click();
    else if (e.key === "ArrowRight") nextMonthBtn.click();
});

// --- Initial Render & Service Worker ---
render();
runBackgroundNotificationCheck();

if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").catch(() => {
            // Ignore SW registration errors on non-secure origins
        });
    });
}

console.info(`${DEVELOPER_INFO.project} | Developer: ${DEVELOPER_INFO.name} | ID: ${DEVELOPER_INFO.id}`);