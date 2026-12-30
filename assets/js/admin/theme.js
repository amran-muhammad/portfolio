// Loaded in <head>, so the page never flashes the wrong theme.
try {
  document.documentElement.dataset.theme = localStorage.getItem('theme') || 'light';
} catch { /* Storage is blocked, so the light theme stays. */ }
