import { useEffect, useState } from "react";

export const THEME_OPTIONS = [
  { id: "pastel", name: "Khushi Pastel" },
  { id: "plum", name: "Royal Plum" },
  { id: "ocean", name: "Ocean Blue" },
  { id: "slate", name: "Classic Slate" },
];

const STORAGE_KEY = "khushi-theme";
const validTheme = (value) => THEME_OPTIONS.some((option) => option.id === value) ? value : "pastel";

function readTheme() {
  try { return validTheme(window.localStorage.getItem(STORAGE_KEY)); }
  catch { return "pastel"; }
}

export function useTheme() {
  const [theme, setTheme] = useState(readTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { window.localStorage.setItem(STORAGE_KEY, theme); } catch { /* Storage may be unavailable. */ }
  }, [theme]);

  useEffect(() => {
    const sync = (event) => { if (event.key === STORAGE_KEY) setTheme(validTheme(event.newValue)); };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  return { theme, setTheme };
}
