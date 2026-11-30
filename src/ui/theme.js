// Tema terang/gelap. Pilihan disimpan di perangkat. Di aplikasi Android bawaannya terang (sesuai desain).
import { isNative } from "../native.js";
const KEY = "pn_theme";
const root = document.documentElement;
export const getTheme = () => root.dataset.theme || (!isNative() && matchMedia("(prefers-color-scheme:dark)").matches ? "dark" : "light");
export function initTheme() {
  let t = null;
  try { t = localStorage.getItem(KEY); } catch { /* penyimpanan diblokir */ }
  if (!t && isNative()) t = "light";
  if (t) root.dataset.theme = t;
}
export function toggleTheme() {
  const n = getTheme() === "dark" ? "light" : "dark";
  root.dataset.theme = n;
  try { localStorage.setItem(KEY, n); } catch { /* abaikan */ }
  try { // bilah status Android mengikuti tema
    const sb = window.Capacitor?.Plugins?.StatusBar;
    sb?.setStyle?.({ style: n === "dark" ? "DARK" : "LIGHT" }); sb?.setBackgroundColor?.({ color: n === "dark" ? "#0f1512" : "#ffffff" });
  } catch { /* abaikan */ }
  return n;
}
