export type Theme = "light" | "dark";

const KEY = "theme";

// Alegerea salvată; dacă nu există, urmăm setarea din Windows / telefon
export function getInitialTheme(): Theme {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    /* modul privat: mergem mai departe */
  }
  return window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.dataset.theme = theme; // folosit în theme.css: [data-theme="light"]
  root.style.colorScheme = theme; // bare de derulare și câmpuri native în aceeași temă
}

export function saveTheme(theme: Theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* ignorăm */
  }
}

// Aplicăm tema imediat, înainte să apară pagina, ca să nu clipească
applyTheme(getInitialTheme());