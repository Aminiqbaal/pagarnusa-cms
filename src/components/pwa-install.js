// Tombol "Pasang aplikasi" (PWA). Chrome/Edge/Android memakai prompt bawaan; iPhone/iPad memakai petunjuk "Tambah ke Layar Utama".
// Disembunyikan di dalam aplikasi APK dan bila halaman sudah dibuka sebagai aplikasi terpasang.
import { isNative } from "../native.js";
import { icon } from "../ui/icons.js";
import "./pwa.css";

let deferred = null;
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
export const canInstall = () => !isNative() && !standalone() && (!!deferred || isIOS());

const sync = () => document.querySelectorAll("[data-pwa-install]").forEach((el) => { el.hidden = !canInstall(); });
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; sync(); });
addEventListener("appinstalled", () => { deferred = null; sync(); });

function iosSheet() {
  if (document.getElementById("pwa-sheet")) return;
  const d = document.createElement("div");
  d.id = "pwa-sheet"; d.className = "pwa-sheet"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Cara memasang aplikasi");
  d.innerHTML = `<div class="pwa-card"><button class="pwa-x" aria-label="Tutup">${icon("x")}</button>
    <b>Pasang di iPhone / iPad</b>
    <ol><li>Ketuk tombol <b>Bagikan</b> ${icon("share", 16)} di Safari.</li><li>Pilih <b>Tambah ke Layar Utama</b>.</li><li>Ketuk <b>Tambah</b>.</li></ol></div>`;
  d.onclick = (e) => { if (e.target === d || e.target.closest(".pwa-x")) d.remove(); };
  document.body.appendChild(d);
}
export async function installPwa() {
  if (deferred) { deferred.prompt(); try { await deferred.userChoice; } catch { /* diabaikan */ } deferred = null; sync(); }
  else if (isIOS()) iosSheet();
}
document.addEventListener("click", (e) => { if (e.target.closest("[data-pwa-install]")) installPwa(); });

// Tombol ikon (header). label tampil di layar lebar saja.
export const pwaIconBtn = (cls = "ibtn") => `<button type="button" class="${cls}" data-pwa-install title="Pasang aplikasi" aria-label="Pasang aplikasi" ${canInstall() ? "" : "hidden"}>${icon("download")}<span class="lbl">Pasang</span></button>`;
// Tombol penuh (layar masuk / footer).
export const pwaFullBtn = () => `<button type="button" class="pwa-btn" data-pwa-install ${canInstall() ? "" : "hidden"}>${icon("phone", 18)}<span>Pasang sebagai aplikasi</span></button>`;
