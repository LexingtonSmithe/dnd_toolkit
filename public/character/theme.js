// Loaded before the page is drawn, so a page in dark mode doesn't flash white first.
try {
  if (localStorage.getItem('theme') === 'dark') document.documentElement.dataset.theme = 'dark';
} catch {
  // Storage is blocked, so stay with black on white.
}
