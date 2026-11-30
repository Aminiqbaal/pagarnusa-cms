// Deteksi & penyesuaian saat berjalan di dalam aplikasi Capacitor (Android/iOS).
// Sengaja TIDAK mengimpor paket @capacitor/*: plugin diakses lewat window.Capacitor,
// sehingga build web (Vercel) tidak bergantung pada paket Capacitor.
// Pratinjau di browser (HANYA saat `npm run dev`): buka http://localhost:5173/admin?native=1 untuk melihat tampilan aplikasi.
// Matikan dengan ?native=0. Tidak berlaku di build produksi.
const preview = () => {
  if (!import.meta.env.DEV) return false;
  try {
    const q = new URLSearchParams(location.search).get("native");
    if (q === "1") sessionStorage.setItem("pn_preview_native", "1");
    if (q === "0") sessionStorage.removeItem("pn_preview_native");
    return sessionStorage.getItem("pn_preview_native") === "1";
  } catch { return false; }
};
export const isNative = () => !!window.Capacitor?.isNativePlatform?.() || preview();
export const platform = () => window.Capacitor?.getPlatform?.() || "web";

export function initNative() {
  if (!isNative()) return;
  document.documentElement.classList.add("native", "native-" + platform());
  const P = window.Capacitor?.Plugins || {};
  try {
    P.StatusBar?.setOverlaysWebView?.({ overlay: false });
    const dark = document.documentElement.dataset.theme === "dark"; // bawaan: bilah status terang + ikon gelap (sesuai template)
    P.StatusBar?.setStyle?.({ style: dark ? "DARK" : "LIGHT" });
    P.StatusBar?.setBackgroundColor?.({ color: dark ? "#0f1512" : "#ffffff" });
  } catch { /* plugin opsional */ }
  // Tombol kembali Android: tutup dialog -> tutup menu -> kembali ke Dashboard -> keluar aplikasi.
  P.App?.addListener?.("backButton", ({ canGoBack }) => {
    const d = document.getElementById("dlg");
    if (d?.open) return d.close();
    if (document.body.classList.contains("nav-open")) return document.body.classList.remove("nav-open");
    if (document.getElementById("nav") || document.getElementById("nshell")) { // di dalam CMS
      const h = location.hash;
      if (h && h !== "#dasbor") { if (canGoBack) history.back(); else location.hash = "#dasbor"; return; }
      return P.App.exitApp?.();
    }
    if (canGoBack) history.back(); else P.App.exitApp?.(); // website publik / halaman login
  });
}
