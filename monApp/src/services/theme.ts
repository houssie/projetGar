const KEY = 'theme-dark';

export function isDark(): boolean {
  return localStorage.getItem(KEY) === 'true';
}

export function applyTheme(dark: boolean) {
  document.documentElement.classList.toggle('ion-palette-dark', dark);
  localStorage.setItem(KEY, String(dark));
}

export function initTheme() {
  applyTheme(isDark());
}