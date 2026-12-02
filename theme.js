(() => {
  const storageKey = 'shiken-note.theme';
  const root = document.documentElement;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const lightColor = themeColor.content;
  let toggle;

  function applyTheme(preference) {
    const dark = preference === 'dark';
    root.dataset.theme = dark ? 'dark' : 'light';
    themeColor.content = dark ? '#151925' : lightColor;
    toggle?.setAttribute('aria-pressed', String(dark));
  }

  let preference;
  try {
    preference = localStorage.getItem(storageKey);
  } catch {
    // The app can still switch themes when browser storage is unavailable.
  }
  applyTheme(preference);

  document.addEventListener('DOMContentLoaded', () => {
    toggle = document.getElementById('theme-toggle');
    toggle.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
    toggle.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try {
        localStorage.setItem(storageKey, next);
      } catch {
        // The choice stays active while this page is open.
      }
    });
    toggle.hidden = false;
  });

  window.addEventListener('storage', (event) => {
    if (event.key === storageKey || event.key === null) applyTheme(event.newValue);
  });
})();
