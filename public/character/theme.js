// Loaded before the page is drawn, so an inverted page doesn't flash black first.
try {
  if (localStorage.getItem('theme') === 'light') document.documentElement.dataset.theme = 'light';
} catch {
  // Storage is blocked, so stay with white on black.
}
