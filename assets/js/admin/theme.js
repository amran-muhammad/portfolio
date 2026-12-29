// Loaded in <head>, so the page never flashes the wrong theme.
try {
  document.documentElement.dataset.theme = localStorage.getItem('site-theme') || 'dark';
} catch { /* Storage is blocked, so the dark theme stays. */ }
