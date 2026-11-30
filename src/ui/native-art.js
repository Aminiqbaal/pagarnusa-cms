// Ilustrasi menu & banner untuk tampilan aplikasi (SVG, gaya garis tebal + warna datar seperti template).
const S = 'stroke="#111" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
const wrap = (b) => `<svg class="nart" viewBox="0 0 64 64" aria-hidden="true" focusable="false">${b}</svg>`;
const hex = (cx, cy, r, fill) => {
  const k = r * 0.866, p = [[cx, cy - r], [cx + k, cy - r / 2], [cx + k, cy + r / 2], [cx, cy + r], [cx - k, cy + r / 2], [cx - k, cy - r / 2]].map((a) => a.join(",")).join(" ");
  return `<polygon points="${p}" fill="${fill}" ${S}/>`;
};
const person = (cx, cy, c) => `<circle cx="${cx}" cy="${cy - 3}" r="3.6" fill="${c}" ${S} stroke-width="1.8"/><path d="M${cx - 6} ${cy + 8}c0-6 3-8 6-8s6 2 6 8z" fill="${c}" ${S} stroke-width="1.8"/>`;

export const art = {
  news: wrap(`<circle cx="32" cy="26" r="20" fill="#7fd1f5" ${S}/><path d="M17 19c5-5 11-3 13 1s-4 6-3 10-6 4-8 0-6-6-2-11z" fill="#8bd45b" ${S} stroke-width="1.6"/><path d="M38 12c6 0 12 5 13 11-3 2-6 0-8 3s-6 1-6-3 2-8 1-11z" fill="#8bd45b" ${S} stroke-width="1.6"/><path d="M31 38c4-2 9-1 12 2-3 2-8 2-12-2z" fill="#8bd45b" ${S} stroke-width="1.6"/><rect x="6" y="39" width="52" height="17" rx="3" fill="#e24d5b" ${S}/><text x="32" y="52" text-anchor="middle" font-size="12.5" font-weight="900" fill="#111" font-family="Arial Black,Arial,sans-serif">NEWS</text>`),
  org: wrap(`${hex(32, 20, 14, "#f7a58f")}${hex(19, 42, 14, "#ffe27a")}${hex(45, 42, 14, "#ffe27a")}${person(32, 21, "#6aa9e9")}${person(19, 43, "#bdbdbd")}${person(45, 43, "#f6f6f6")}`),
  money: wrap(`<path d="M24 16 20 6h12l-4 10" fill="#f0b45a" ${S}/><path d="M20 20c-9 6-13 15-10 23 3 8 11 11 21 11s17-4 17-12c0-8-6-16-13-22z" fill="#f6c67d" ${S}/><rect x="21" y="17" width="14" height="5" rx="2" fill="#e2884a" ${S}/><circle cx="28" cy="38" r="8" fill="#ffd23f" ${S}/><path d="m28 33 1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z" fill="#fff" ${S} stroke-width="1.2"/><rect x="40" y="36" width="18" height="22" rx="2.5" fill="#9b9b9b" ${S}/><rect x="43" y="39" width="12" height="5" fill="#d9d9d9" ${S} stroke-width="1.4"/><g fill="#111"><circle cx="45" cy="49" r="1.2"/><circle cx="49" cy="49" r="1.2"/><circle cx="53" cy="49" r="1.2"/><circle cx="45" cy="54" r="1.2"/><circle cx="49" cy="54" r="1.2"/><circle cx="53" cy="54" r="1.2"/></g>`),
  gym: wrap(`<rect x="4" y="18" width="9" height="26" rx="3" fill="#e84a52" ${S}/><rect x="13" y="22" width="6" height="18" rx="2" fill="#e84a52" ${S}/><rect x="51" y="18" width="9" height="26" rx="3" fill="#e84a52" ${S}/><rect x="45" y="22" width="6" height="18" rx="2" fill="#e84a52" ${S}/><rect x="19" y="29" width="26" height="6" fill="#bdbdbd" ${S}/><path d="M23 54V34c0-4 6-5 8-2 2-3 8-2 8 2v20z" fill="#f8c9a0" ${S}/><path d="M31 32v8M39 34v6" ${S} stroke-width="1.8"/>`),
  idcard: wrap(`<rect x="5" y="12" width="54" height="40" rx="5" fill="#7fd1f5" ${S}/><circle cx="21" cy="30" r="10" fill="#f6a35b" ${S}/><circle cx="21" cy="27" r="3.6" fill="#6aa9e9" ${S} stroke-width="1.8"/><path d="M14 37c1-5 4-6 7-6s6 1 7 6z" fill="#6aa9e9" ${S} stroke-width="1.8"/><rect x="36" y="22" width="17" height="5" rx="1" fill="#d6f1fc" ${S} stroke-width="1.6"/><path d="M36 33h17M36 40h12" ${S} stroke-width="2"/>`),
  ukt: wrap(`<path d="M13 6h22l10 10v36H13z" fill="#fff" ${S}/><path d="M35 6v10h10" fill="#e6e6e6" ${S}/><g fill="#8bd45b" ${S} stroke-width="1.6"><rect x="18" y="20" width="6" height="6"/><rect x="18" y="31" width="6" height="6"/><rect x="18" y="42" width="6" height="6"/></g><path d="M28 23h10M28 34h8M28 45h6" ${S} stroke-width="2"/><circle cx="44" cy="43" r="11" fill="#ffe27a" fill-opacity=".9" ${S}/><path d="m38.5 43 4 4 7-8" fill="none" stroke="#2e9b45" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="m52 52 8 8" ${S} stroke-width="4"/>`),
  sk: wrap(`<path d="M16 8h28a4 4 0 0 1 4 4v36a6 6 0 0 1-6 6H14a6 6 0 0 0 6-6V12a4 4 0 0 0-4-4z" fill="#f7e7b4" ${S}/><path d="M14 54a6 6 0 0 1-6-6v-4h12v4a6 6 0 0 1-6 6z" fill="#e8cf86" ${S}/><path d="M26 18h16M26 25h16M26 32h12M26 39h8" ${S} stroke-width="2"/><path d="M60 6C46 8 38 22 38 36c0 6 2 10 2 10s4-14 20-40z" fill="#5fc16a" ${S}/><path d="M40 46c6-12 12-22 20-40" fill="none" ${S} stroke-width="1.8"/>`),
  wasit: wrap(`<rect x="18" y="4" width="26" height="36" rx="3.5" transform="rotate(-8 31 22)" fill="#f46b7b" ${S}/><path d="M22 60V40c0-4 6-5 8-2 2-3 9-2 9 2v20z" fill="#f8c9a0" ${S}/><path d="M30 38v9M38 39v8" ${S} stroke-width="1.8"/>`),
  pelatih: wrap(`<circle cx="30" cy="12" r="6.5" fill="#f8c9a0" ${S}/><path d="M23.5 10h13v3h-13z" fill="#e84a52" ${S} stroke-width="1.8"/><path d="m36 11 6 3-5 1" fill="#e84a52" ${S} stroke-width="1.8"/><path d="M22 20h16l6 10-6 6H24l-6-5z" fill="#2c2c2c" ${S}/><path d="m44 30 14-6" ${S} stroke-width="4"/><path d="M24 36h14v7H24z" fill="#ffb02e" ${S}/><path d="m24 43-14 8h8l10-2zM38 43l12 10 4-6-10-8z" fill="#2c2c2c" ${S}/><path d="m10 51 5 5M50 53l4 4" ${S} stroke-width="4" stroke="#f08a3c"/>`),
};

// Banner hitam dengan pola segitiga merah/abu/putih di sisi kanan.
export const bannerSVG = `<svg class="nbanner-art" viewBox="0 0 358 66" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false">
  <g stroke="#2a2a2a" stroke-width=".8" fill="none"><path d="M0 66 40 40l40 26M60 66l40-26 40 26M120 66l40-26 40 26M180 66l40-26 40 26M0 40 40 14l40 26M80 40l40-26 40 26M160 40l40-26 40 26"/></g>
  <g>
    <polygon points="250,66 296,20 296,66" fill="#e6e6e6"/><polygon points="270,66 300,36 300,66" fill="#ababab"/>
    <polygon points="300,66 358,8 358,66" fill="#f0f0f0"/><polygon points="318,66 358,26 358,66" fill="#b3b3b3"/>
    <polygon points="304,0 330,0 304,26" fill="#ef3340"/><polygon points="330,0 358,0 358,14 344,28" fill="#bdbdbd"/>
    <polygon points="318,66 340,42 358,60 358,66" fill="#ef3340"/><polygon points="338,16 358,16 358,36" fill="#ef3340"/>
    <polygon points="296,66 316,46 336,66" fill="#111"/><polygon points="270,66 284,52 298,66" fill="#fff"/>
  </g></svg>`;
