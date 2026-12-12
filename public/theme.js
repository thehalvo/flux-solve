// Restore the browser preference before the page can paint.
try {
  if (localStorage.getItem("flux.theme") === "light") {
    document.documentElement.dataset.theme = "light";
    document.querySelector('meta[name="color-scheme"]').content = "light";
    document.querySelector('meta[name="theme-color"]').content = "#ffffff";
  }
} catch {
  // Keep the dark default when browser storage is unavailable.
}
