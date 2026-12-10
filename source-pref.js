/**
 * Optional price-board link preference: GeckoTerminal ↔ Dex Screener.
 * Does not change market.php data — only the status-dot attribution link.
 * Stored in localStorage. Click the source link to toggle.
 */
const KEY = "hex-calculator-price-source";
const OPTIONS = {
  gecko: {
    label: "GeckoTerminal",
    href: "https://www.geckoterminal.com/",
  },
  dexscreener: {
    label: "Dex Screener",
    href: "https://dexscreener.com/pulsechain/hex",
  },
};

function readPref() {
  try {
    const v = localStorage.getItem(KEY);
    return v === "dexscreener" ? "dexscreener" : "gecko";
  } catch {
    return "gecko";
  }
}

function writePref(id) {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    /* ignore */
  }
}

const mo = new MutationObserver(() => apply());

function observe() {
  if (!document.documentElement) return;
  mo.observe(document.documentElement, { childList: true, subtree: true });
}

function apply() {
  // Disconnect while mutating — otherwise text/href writes retrigger this
  // observer forever and freeze the page (footer never paints).
  mo.disconnect();
  try {
    const pref = readPref();
    const opt = OPTIONS[pref];
    const links = document.querySelectorAll(".status-dot a");
    for (const a of links) {
      const text = (a.textContent || "").trim();
      const href = a.getAttribute("href") || "";
      const isPriceBoard =
        text === "GeckoTerminal" ||
        text === "Dex Screener" ||
        /geckoterminal\.com/i.test(href) ||
        /dexscreener\.com/i.test(href) ||
        a.dataset.sourcePrefBound === "1";
      if (!isPriceBoard) continue;
      if (a.textContent !== opt.label) a.textContent = opt.label;
      if (a.getAttribute("href") !== opt.href) a.href = opt.href;
      if (a.getAttribute("title") !== "Click to switch price-board link (GeckoTerminal ↔ Dex Screener)") {
        a.title = "Click to switch price-board link (GeckoTerminal ↔ Dex Screener)";
      }
      if (a.dataset.sourcePref !== pref) a.dataset.sourcePref = pref;
      if (!a.dataset.sourcePrefBound) {
        a.dataset.sourcePrefBound = "1";
        a.addEventListener("click", (ev) => {
          // Keep middle-click / modified click as open-in-new-tab of current target
          if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button === 1) return;
          ev.preventDefault();
          const next = readPref() === "gecko" ? "dexscreener" : "gecko";
          writePref(next);
          apply();
        });
      }
    }
  } finally {
    observe();
  }
}

observe();
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", apply);
} else {
  apply();
}
