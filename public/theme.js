// Restore the browser preference before the page can paint.
try {
  if (localStorage.getItem("flux.theme") === "dark") {
    document.documentElement.dataset.theme = "dark";
    document.querySelector('meta[name="color-scheme"]').content = "dark";
    document.querySelector('meta[name="theme-color"]').content = "#0e111a";
  }
} catch {
  // Keep the light default when browser storage is unavailable.
}
