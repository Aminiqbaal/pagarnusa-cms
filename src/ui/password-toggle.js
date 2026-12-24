// Menambahkan tombol "tampilkan/sembunyikan kata sandi" pada semua kolom kata sandi (login, ganti sandi, dll.).
import "./password-toggle.css";
const EYE = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const OFF = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a19.8 19.8 0 0 1 5.06-5.94M9.9 4.24A10.9 10.9 0 0 1 12 5c7 0 11 7 11 7a19.9 19.9 0 0 1-3.17 4.19M1 1l22 22"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/></svg>';
function enhance() {
  document.querySelectorAll('input[type="password"]:not([data-eye])').forEach((inp) => {
    inp.dataset.eye = "1";
    const wrap = document.createElement("div"); wrap.className = "pw-wrap";
    inp.parentNode.insertBefore(wrap, inp); wrap.appendChild(inp);
    const b = document.createElement("button"); b.type = "button"; b.className = "pw-eye"; b.innerHTML = EYE; b.setAttribute("aria-label", "Tampilkan kata sandi");
    b.addEventListener("click", () => {
      const show = inp.type === "password"; inp.type = show ? "text" : "password";
      b.innerHTML = show ? OFF : EYE; b.setAttribute("aria-label", show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"); inp.focus();
    });
    wrap.appendChild(b);
  });
}
new MutationObserver(enhance).observe(document.documentElement, { childList: true, subtree: true });
enhance();
