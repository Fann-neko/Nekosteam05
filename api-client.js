/* NekoSteam API bridge: data live from the bundled Otakudesu API. */
(() => {
  const DEFAULT_BASE = "";
  const base = (localStorage.getItem("nekosteam_api_base") || DEFAULT_BASE).replace(/\/+$/, "");
  async function request(path) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(base + path, { headers: { "Accept": "application/json" }, signal: controller.signal });
      if (!res.ok) throw new Error("API error " + res.status + " pada " + path);
      const data = await res.json();
      if (data.status === false) throw new Error(data.message || "API gagal");
      return data;
    } catch (err) {
      if (err.name === "AbortError") throw new Error("API Otakudesu terlalu lama merespons (timeout 15 detik)");
      throw err;
    } finally { clearTimeout(timer); }
  }
  function slugOf(endpoint) { return String(endpoint || "").replace(/^\/+|\/+$/g, ""); }
  function mapAnime(a, index=0, completed=false) {
    const endpoint = slugOf(a.endpoint);
    return {
      id: endpoint, endpoint, title: a.title || "Tanpa judul",
      coverImage: a.thumb || "", thumb: a.thumb || "",
      episodes: completed ? (parseInt((a.episode || "").match(/\d+/)?.[0] || "0", 10) || "Completed") : "Ongoing",
      ongoing: !completed, genres: a.genres || [],
      synopsis: a.synopsis || "", status: a.status || (completed ? "Completed" : "Ongoing"),
      rating: a.rating || "", episodeText: a.episode || "", upload_on: a.upload_on || "",
      day_updated: a.day_updated || "", score: a.score || "", source: "otakudesu"
    };
  }
  window.NekoAPI = {
    base,
    home: async () => {
      const d = await request("/api/home");
      return {
        ongoing: (d.ongoing_anime || []).map((a,i)=>mapAnime(a,i,false)),
        completed: (d.complete_anime || []).map((a,i)=>mapAnime(a,i,true))
      };
    },
    search: async q => {
      const d = await request("/api/search/" + encodeURIComponent(q));
      return (d.search_results || []).map((a,i)=>mapAnime(a,i, a.status === "Completed"));
    },
    anime: async (endpoint, titleHint = "") => {
      let sourceEndpoint = slugOf(endpoint);
      let d = await request("/api/anime/" + encodeURIComponent(sourceEndpoint));
      let a = d.anime_detail || {};
      let episodeList = Array.isArray(a.episode_list) ? a.episode_list.filter(ep => ep && ep.endpoint) : [];

      // ID anime lokal NekoSteam tidak selalu sama dengan slug Otakudesu.
      // Jika slug lokal tidak dikenal, cari berdasarkan judul lalu ambil detail dari slug hasil pencarian.
      if ((!a.title || !episodeList.length) && titleHint) {
        const found = await request("/api/search/" + encodeURIComponent(titleHint));
        const results = found.search_results || [];
        const norm = value => String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
        const wanted = norm(titleHint);
        const best = results.find(item => norm(item.title) === wanted)
          || results.find(item => norm(item.title).includes(wanted) || wanted.includes(norm(item.title)))
          || results[0];
        if (best && best.endpoint) {
          sourceEndpoint = slugOf(best.endpoint);
          d = await request("/api/anime/" + encodeURIComponent(sourceEndpoint));
          a = d.anime_detail || {};
          episodeList = Array.isArray(a.episode_list) ? a.episode_list.filter(ep => ep && ep.endpoint) : [];
        }
      }
      return {
        id: slugOf(endpoint), endpoint: sourceEndpoint, title: a.title || titleHint || "Tanpa judul",
        coverImage: a.thumb || "", thumb: a.thumb || "", synopsis: a.synopsis || "",
        genres: a.genre ? String(a.genre).split(",").map(x=>x.trim()).filter(Boolean) : [],
        episodes: episodeList.length || "Ongoing",
        ongoing: /ongoing|airing/i.test(a.status || ""),
        status: a.status || "", info: a,
        episode_list: episodeList, source: "otakudesu"
      };
    },
    episode: async endpoint => {
      const d = await request("/api/episode/" + encodeURIComponent(slugOf(endpoint)));
      return d.episode_detail || {};
    },
    mapAnime, slugOf
  };
})();
