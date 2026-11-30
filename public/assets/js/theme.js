/* Applies the theme before first paint. Load in <head> without defer.
   Shares the 'be-theme' key with the gearing calculator (FUNC-012), so a choice made
   anywhere applies everywhere. With no saved choice: pages marked
   data-default-theme="dark" (the calculator) start dark; content pages follow the
   device setting and fall back to light (site spec v4, Section 12.2). */
(function () {
  var root = document.documentElement, saved = null;
  try { saved = localStorage.getItem('be-theme'); } catch (e) { /* storage blocked: use defaults */ }
  var theme = saved === 'dark' || saved === 'light' ? saved : null;
  if (!theme) {
    if (root.getAttribute('data-default-theme') === 'dark') theme = 'dark';
    else theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  root.setAttribute('data-theme', theme);
})();
