// Memuat poster anime sesuai judul dari AniList (gratis, tanpa API key).
// Cover yang diisi manual lewat Admin Panel (coverImage) tidak ditimpa.
(() => {
  // Kata kunci khusus untuk judul yang rawan tertukar
  const HINTS = {
    "Black Clover Season 2": { s: "Black Clover", y: 2026 },
    "Magic Knight Rayearth (2026)": { s: "Magic Knight Rayearth", y: 2026 },
    "Suikoden": { s: "Genso Suikoden", y: 2026 },
    "Devils' Crest": { s: "Demons' Crest", y: 2026 },
    "Red River": { s: "Sora wa Akai Kawa no Hotori", y: 2026 },
    "The Seven Knights of the Marronnier Kingdom": { s: "Marronnier Oukoku no Shichinin no Kishi", y: 2026 },
    "Fullmetal Alchemist (2003)": { s: "Fullmetal Alchemist", y: 2003 },
    "Hunter x Hunter (2011)": { s: "Hunter x Hunter", y: 2011 }
  };
  const KEY = "nekosteam_covers_v2";
  let cache = {};
  try { cache = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  const waiting = new Map(); // judul -> daftar elemen
  const queue = new Set();
  let busy = false;

  // sambungkan lebih awal ke server poster
  ["https://graphql.anilist.co", "https://s4.anilist.co"].forEach(href => {
    const l = document.createElement("link");
    l.rel = "preconnect"; l.href = href;
    document.head.appendChild(l);
  });
  const done = () => {};

  function paint(el, img, instant) {
    const wide = !el.classList.contains("anime-cover");
    const url = (wide && img.banner) || img.cover;
    if (!url) return done(el);
    const show = () => {
      done(el);
      const shade = wide ? "linear-gradient(to top, rgba(10,6,22,.92), rgba(10,6,22,.15)), " : "";
      el.style.background = `${shade}url("${url}") center / cover no-repeat`;
      // hapus teks judul di atas gradient, badge tetap ada
      if (!wide) [...el.childNodes].forEach(n => { if (n.nodeType === 3) n.remove(); });
    };
    if (instant) return show(); // sudah pernah dimuat: langsung tampilkan
    const pre = new Image();
    pre.onload = show;
    pre.onerror = () => done(el);
    pre.src = url;
  }

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const backup = new Set(); // judul yang dicari lewat sumber cadangan
  const tries = {};
  let backupBusy = false;

  function save(t, cover, banner) {
    cache[t] = { cover, banner };
    (waiting.get(t) || []).forEach(el => paint(el, cache[t]));
    waiting.delete(t);
    try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) {}
  }
  // yang terakhir terlihat di layar didahulukan
  const newest = (set, n) => {
    const list = [...set].slice(-n);
    list.forEach(t => set.delete(t));
    return list;
  };

  // Sumber utama: AniList (banyak judul sekaligus)
  async function run() {
    if (busy) return;
    busy = true;
    while (queue.size) {
      const titles = newest(queue, 10);
      const vars = {}, defs = [], parts = [];
      titles.forEach((t, i) => {
        const h = HINTS[t] || { s: t };
        vars["s" + i] = h.s;
        defs.push(`$s${i}:String`);
        const year = h.y ? `,seasonYear:${h.y}` : "";
        parts.push(`a${i}:Page(perPage:1){media(search:$s${i},type:ANIME${year}){coverImage{large} bannerImage}}`);
      });
      let data = null;
      try {
        const res = await fetch("https://graphql.anilist.co", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: `query(${defs.join(",")}){${parts.join(" ")}}`, variables: vars })
        });
        data = (await res.json()).data;
      } catch (e) {
        console.warn("AniList gagal, pakai cadangan:", e);
      }
      titles.forEach((t, i) => {
        const m = data && data["a" + i] && data["a" + i].media[0];
        if (m && m.coverImage.large) save(t, m.coverImage.large, m.bannerImage);
        else backup.add(t);
      });
      runBackup();
      await sleep(800);
    }
    busy = false;
  }

  // Sumber cadangan: Jikan / MyAnimeList (satu per satu)
  async function runBackup() {
    if (backupBusy) return;
    backupBusy = true;
    while (backup.size) {
      const [t] = newest(backup, 1);
      const q = (HINTS[t] ? HINTS[t].s : t).replace(/\s*\(\d{4}\)|\s+Season \d+/g, "");
      try {
        const res = await fetch("https://api.jikan.moe/v4/anime?limit=1&q=" + encodeURIComponent(q));
        if (!res.ok) throw new Error("status " + res.status);
        const a = (await res.json()).data[0];
        if (a) save(t, a.images.jpg.large_image_url, null);
      } catch (e) {
        // coba lagi nanti, paling banyak 4 kali
        tries[t] = (tries[t] || 0) + 1;
        if (tries[t] < 4) setTimeout(() => { backup.add(t); runBackup(); }, 5000 * tries[t]);
      }
      await sleep(1100);
    }
    backupBusy = false;
  }

  function request(el, title) {
    if (cache[title]) return paint(el, cache[title], true);
    if (!waiting.has(title)) waiting.set(title, []);
    waiting.get(title).push(el);
    queue.add(title);
    setTimeout(run, 0);
  }

  // hanya muat poster yang (hampir) terlihat di layar
  const seen = new IntersectionObserver(list => list.forEach(x => {
    if (!x.isIntersecting) return;
    seen.unobserve(x.target);
    request(x.target, x.target.dataset.coverTitle);
  }), { rootMargin: "600px" });

  const TARGETS = [
    [".anime-cover", el => el.closest(".anime-card")?.querySelector(".title")],
    [".hero-slide", el => el.querySelector("h2")],
    [".detail-banner", () => document.querySelector(".detail-head h1")]
  ];
  function scan() {
    TARGETS.forEach(([selector, titleOf]) => document.querySelectorAll(selector).forEach(el => {
      if (el.dataset.coverTitle || el.style.backgroundImage.includes("url(")) return;
      const title = titleOf(el)?.textContent.trim();
      if (!title) return;
      el.dataset.coverTitle = title;
      if (cache[title]) return paint(el, cache[title], true);
      seen.observe(el);
    }));
  }
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
  scan();
})();
