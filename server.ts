/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dns from "dns";
import fs from "fs";

// Set default DNS resolution to ipv4 first to avoid slow localhost lookups
dns.setDefaultResultOrder("ipv4first");

const app = express();
const PORT = 3000;

app.use(express.json());

// Simple In-Memory Cache
interface CacheEntry {
  data: any;
  expiry: number;
}
const cache = new Map<string, CacheEntry>();
const CACHE_DURATION = 15 * 60 * 1000; // 15 minutes cache

function getCached(key: string): any | null {
  const entry = cache.get(key);
  if (entry && entry.expiry > Date.now()) {
    return entry.data;
  }
  return null;
}

function setCached(key: string, data: any, duration = CACHE_DURATION) {
  cache.set(key, {
    data,
    expiry: Date.now() + duration,
  });
}

// Jikan API rate-limited fetch with automatic retry
let lastRequestTime = 0;
const MIN_REQUEST_INTERVAL = 1100; // 1.1s minimum spacing between Jikan calls

async function fetchWithRetry(url: string, init?: RequestInit, retries = 3, delay = 1500): Promise<Response> {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(url, init);
      if (response.status === 429) {
        console.warn(`[Jikan Fetch] 429 Too Many Requests for ${url}. Retry ${i + 1}/${retries} in ${delay}ms`);
        await new Promise(resolve => setTimeout(resolve, delay * (i + 1)));
        continue;
      }
      return response;
    } catch (e) {
      if (i === retries - 1) throw e;
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  throw new Error(`Failed to fetch ${url} after ${retries} retries due to rate limiting`);
}

async function rateLimitedFetch(url: string, init?: RequestInit): Promise<Response> {
  const now = Date.now();
  const timeSinceLast = now - lastRequestTime;
  if (timeSinceLast < MIN_REQUEST_INTERVAL) {
    const waitTime = MIN_REQUEST_INTERVAL - timeSinceLast;
    await new Promise(resolve => setTimeout(resolve, waitTime));
  }
  
  lastRequestTime = Date.now();
  return fetchWithRetry(url, init);
}

// BACKUP MOCK DATA (In case external APIs fail or are ratelimited)
const BACKUP_TV = [
  {
    mal_id: 5114,
    title: "Fullmetal Alchemist: Brotherhood",
    title_japanese: "鋼の錬金術師 FULLMETAL ALCHEMIST",
    synopsis: "Two brothers lose their mother to an incurable disease. With the power of 'alchemy', they use taboo knowledge to resurrect her. The process fails, and as a toll, the elder loses his leg, and the younger loses his entire body.",
    images: { jpg: { image_url: "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=500&q=80" } },
    score: 9.1,
    episodes: 64,
    status: "Finished Airing",
    type: "TV",
    genres: [{ mal_id: 1, name: "Action" }, { mal_id: 2, name: "Adventure" }, { mal_id: 10, name: "Fantasy" }],
    studios: [{ mal_id: 4, name: "Bones" }],
    year: 2009
  },
  {
    mal_id: 52991,
    title: "Frieren: Beyond Journey's End",
    title_japanese: "葬送のフリーレン",
    synopsis: "The adventure is over but life goes on for an elf mage who begins to learn what life is truly about after her party members pass away.",
    images: { jpg: { image_url: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=500&q=80" } },
    score: 9.3,
    episodes: 28,
    status: "Finished Airing",
    type: "TV",
    genres: [{ mal_id: 2, name: "Adventure" }, { mal_id: 10, name: "Fantasy" }, { mal_id: 8, name: "Drama" }],
    studios: [{ mal_id: 5, name: "Madhouse" }],
    year: 2023
  },
  {
    mal_id: 40028,
    title: "Attack on Titan Final Season",
    title_japanese: "進撃の巨人 The Final Season",
    synopsis: "Gabi Braun and Falco Grice have been training their entire lives to inherit one of the seven Titans under Marley's control and aid their nation in eradicating the Eldians on Paradis.",
    images: { jpg: { image_url: "https://images.unsplash.com/photo-1560942485-b2a11cc13456?w=500&q=80" } },
    score: 8.8,
    episodes: 16,
    status: "Finished Airing",
    type: "TV",
    genres: [{ mal_id: 1, name: "Action" }, { mal_id: 8, name: "Drama" }, { mal_id: 41, name: "Thriller" }],
    studios: [{ mal_id: 6, name: "MAPPA" }],
    year: 2020
  },
  {
    mal_id: 50265,
    title: "Spy x Family",
    title_japanese: "SPY×FAMILY",
    synopsis: "Corrupt politicians, frenzied nationalists, and other warmongering forces constantly jeopardize the thin veneer of peace between neighboring countries Ostania and Westalis. In response, Westalian master spy 'Twilight' is tasked with establishing an alliance with Ostania's political leader. He must form a mock family and enroll his 'child' in an elite school.",
    images: { jpg: { image_url: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=500&q=80" } },
    score: 8.6,
    episodes: 12,
    status: "Finished Airing",
    type: "TV",
    genres: [{ mal_id: 1, name: "Action" }, { mal_id: 4, name: "Comedy" }],
    studios: [{ mal_id: 1, name: "Wit Studio" }, { mal_id: 2, name: "CloverWorks" }],
    year: 2022
  }
];

const BACKUP_MOVIES = [
  {
    mal_id: 32281,
    title: "Your Name.",
    title_japanese: "君の名は。",
    synopsis: "Mitsuha Miyamizu, a high school girl, yearns to live the life of a boy in the bustling city of Tokyo—a dream that stands in stark contrast to her present life in the countryside. Meanwhile in the city, Taki Tachibana lives a busy life as a high school student while juggling his part-time job.",
    images: { jpg: { image_url: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=500&q=80" } },
    score: 8.8,
    episodes: 1,
    status: "Finished Airing",
    type: "Movie",
    genres: [{ mal_id: 8, name: "Drama" }, { mal_id: 22, name: "Romance" }, { mal_id: 37, name: "Supernatural" }],
    studios: [{ mal_id: 7, name: "CoMix Wave Films" }],
    year: 2016
  },
  {
    mal_id: 199,
    title: "Spirited Away",
    title_japanese: "千と千尋の神隠し",
    synopsis: "Stubborn, spoiled, and naïve, 10-year-old Chihiro Ogino is less than pleased when she and her parents discover an abandoned amusement park on the way to their new house.",
    images: { jpg: { image_url: "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=500&q=80" } },
    score: 8.8,
    episodes: 1,
    status: "Finished Airing",
    type: "Movie",
    genres: [{ mal_id: 2, name: "Adventure" }, { mal_id: 10, name: "Fantasy" }, { mal_id: 37, name: "Supernatural" }],
    studios: [{ mal_id: 8, name: "Studio Ghibli" }],
    year: 2001
  },
  {
    mal_id: 38898,
    title: "Demon Slayer: Mugen Train",
    title_japanese: "劇場版 鬼滅の刃 無限列車編",
    synopsis: "A mysterious string of disappearances aboard a train has captured the attention of the Demon Slayer Corps. Tanjiro and Flame Hashira Kyojuro Rengoku board the train to investigate.",
    images: { jpg: { image_url: "https://images.unsplash.com/photo-1560942485-b2a11cc13456?w=500&q=80" } },
    score: 8.6,
    episodes: 1,
    status: "Finished Airing",
    type: "Movie",
    genres: [{ mal_id: 1, name: "Action" }, { mal_id: 10, name: "Fantasy" }],
    studios: [{ mal_id: 3, name: "ufotable" }],
    year: 2020
  }
];

const BACKUP_OVAS = [
  {
    mal_id: 44,
    title: "Rurouni Kenshin: Trust & Betrayal",
    title_japanese: "るろうに剣心―明治剣客浪漫譚―追憶編",
    synopsis: "Before his days as a protector of the innocent, Kenshin Himura was a ruthless assassin known as Hitokiri Battousai.",
    images: { jpg: { image_url: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=500&q=80" } },
    score: 8.7,
    episodes: 4,
    status: "Finished Airing",
    type: "OVA",
    genres: [{ mal_id: 1, name: "Action" }, { mal_id: 8, name: "Drama" }],
    studios: [{ mal_id: 9, name: "Studio Deen" }],
    year: 1999
  },
  {
    mal_id: 777,
    title: "Hellsing Ultimate",
    title_japanese: "HELLSING ULTIMATE",
    synopsis: "There exist creatures of darkness who devour the night. Hellsing is an organization dedicated to destroying these supernatural threats.",
    images: { jpg: { image_url: "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=500&q=80" } },
    score: 8.4,
    episodes: 10,
    status: "Finished Airing",
    type: "OVA",
    genres: [{ mal_id: 1, name: "Action" }, { mal_id: 37, name: "Supernatural" }],
    studios: [{ mal_id: 10, name: "Satelight" }],
    year: 2006
  }
];

const BACKUP_ONAS = [
  {
    mal_id: 50709,
    title: "Cyberpunk: Edgerunners",
    title_japanese: "CYBERPUNK EDGERUNNERS",
    synopsis: "A street kid trying to survive in a technology and body modification-obsessed city of the future. Having everything to lose, he chooses to stay alive by becoming an edgerunner.",
    images: { jpg: { image_url: "https://images.unsplash.com/photo-1560942485-b2a11cc13456?w=500&q=80" } },
    score: 8.6,
    episodes: 10,
    status: "Finished Airing",
    type: "ONA",
    genres: [{ mal_id: 1, name: "Action" }, { mal_id: 24, name: "Sci-Fi" }],
    studios: [{ mal_id: 11, name: "Trigger" }],
    year: 2022
  },
  {
    mal_id: 35073,
    title: "Devilman Crybaby",
    title_japanese: "DEVILMAN crybaby",
    synopsis: "With demons reawakening and humanity in turmoil, a sensitive demon-boy is led into a brutal war against evil by his mysterious friend.",
    images: { jpg: { image_url: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=500&q=80" } },
    score: 7.8,
    episodes: 10,
    status: "Finished Airing",
    type: "ONA",
    genres: [{ mal_id: 1, name: "Action" }, { mal_id: 37, name: "Supernatural" }],
    studios: [{ mal_id: 12, name: "Science SARU" }],
    year: 2018
  }
];

const BACKUP_SPECIALS = [
  {
    mal_id: 37106,
    title: "Violet Evergarden Special",
    title_japanese: "ヴァイオレット・エヴァーガーデン Extra Episode",
    synopsis: "Violet Evergarden, an Auto Memoir Doll, receives a request to write a love letter for an opera singer who wants to convey her feelings.",
    images: { jpg: { image_url: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=500&q=80" } },
    score: 8.4,
    episodes: 1,
    status: "Finished Airing",
    type: "Special",
    genres: [{ mal_id: 8, name: "Drama" }, { mal_id: 10, name: "Fantasy" }],
    studios: [{ mal_id: 13, name: "Kyoto Animation" }],
    year: 2018
  }
];

const BACKUP_UPCOMING = [
  {
    mal_id: 55655,
    title: "Chainsaw Man: Reze Arc",
    title_japanese: "劇場版 チェンソーマン レゼ篇",
    synopsis: "The upcoming movie sequel following Denji and the mysterious girl named Reze.",
    images: { jpg: { image_url: "https://images.unsplash.com/photo-1560942485-b2a11cc13456?w=500&q=80" } },
    score: 8.9,
    episodes: 1,
    status: "Not yet aired",
    type: "Movie",
    genres: [{ mal_id: 1, name: "Action" }, { mal_id: 37, name: "Supernatural" }],
    studios: [{ mal_id: 6, name: "MAPPA" }],
    year: 2026
  }
];

const BACKUP_AIRING = [
  {
    mal_id: 52299,
    title: "Solo Leveling",
    title_japanese: "俺だけレベルアップな件",
    synopsis: "In a world where hunters must battle deadly monsters to protect mankind, Sung Jinwoo, the weakest hunter of all mankind, finds himself in a struggle for survival inside a double dungeon.",
    images: { jpg: { image_url: "https://images.unsplash.com/photo-1560942485-b2a11cc13456?w=500&q=80" } },
    score: 8.5,
    episodes: 12,
    status: "Currently Airing",
    type: "TV",
    genres: [{ mal_id: 1, name: "Action" }, { mal_id: 2, name: "Adventure" }, { mal_id: 10, name: "Fantasy" }],
    studios: [{ mal_id: 4, name: "A-1 Pictures" }],
    year: 2024,
    broadcast: { day: "saturdays", time: "23:00" }
  },
  {
    mal_id: 54807,
    title: "Kaiju No. 8",
    title_japanese: "怪獣8号",
    synopsis: "A man working a job far from his childhood dreams is swept up in an unexpected situation. Becoming a monster himself, he aims once more to fulfill his lifelong dream.",
    images: { jpg: { image_url: "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=500&q=80" } },
    score: 8.4,
    episodes: 12,
    status: "Currently Airing",
    type: "TV",
    genres: [{ mal_id: 1, name: "Action" }, { mal_id: 24, name: "Sci-Fi" }],
    studios: [{ mal_id: 14, name: "Production I.G" }],
    year: 2024,
    broadcast: { day: "saturdays", time: "23:00" }
  }
];

const BACKUP_SCHEDULE = {
  monday: [
    {
      mal_id: 50265,
      title: "Spy x Family",
      images: { jpg: { image_url: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=500&q=80" } },
      score: 8.6,
      status: "Currently Airing",
      studios: [{ mal_id: 1, name: "Wit Studio" }],
      broadcast: { day: "mondays", time: "23:00" }
    }
  ],
  tuesday: [
    {
      mal_id: 5114,
      title: "Fullmetal Alchemist: Brotherhood",
      images: { jpg: { image_url: "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=500&q=80" } },
      score: 9.1,
      status: "Currently Airing",
      studios: [{ mal_id: 4, name: "Bones" }],
      broadcast: { day: "tuesdays", time: "22:00" }
    }
  ],
  wednesday: [
    {
      mal_id: 52991,
      title: "Frieren: Beyond Journey's End",
      images: { jpg: { image_url: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=500&q=80" } },
      score: 9.3,
      status: "Currently Airing",
      studios: [{ mal_id: 5, name: "Madhouse" }],
      broadcast: { day: "wednesdays", time: "21:00" }
    }
  ],
  thursday: [
    {
      mal_id: 40028,
      title: "Attack on Titan Final Season",
      images: { jpg: { image_url: "https://images.unsplash.com/photo-1560942485-b2a11cc13456?w=500&q=80" } },
      score: 8.8,
      status: "Currently Airing",
      studios: [{ mal_id: 6, name: "MAPPA" }],
      broadcast: { day: "thursdays", time: "23:30" }
    }
  ],
  friday: [
    {
      mal_id: 47778,
      title: "Demon Slayer: Entertainment District Arc",
      images: { jpg: { image_url: "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=500&q=80" } },
      score: 8.8,
      status: "Currently Airing",
      studios: [{ mal_id: 3, name: "ufotable" }],
      broadcast: { day: "fridays", time: "22:30" }
    }
  ],
  saturday: [
    {
      mal_id: 52299,
      title: "Solo Leveling",
      images: { jpg: { image_url: "https://images.unsplash.com/photo-1560942485-b2a11cc13456?w=500&q=80" } },
      score: 8.5,
      status: "Currently Airing",
      studios: [{ mal_id: 4, name: "A-1 Pictures" }],
      broadcast: { day: "saturdays", time: "23:00" }
    }
  ],
  sunday: [
    {
      mal_id: 38000,
      title: "Demon Slayer: Kimetsu no Yaiba",
      images: { jpg: { image_url: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=500&q=80" } },
      score: 8.5,
      status: "Currently Airing",
      studios: [{ mal_id: 3, name: "ufotable" }],
      broadcast: { day: "sundays", time: "23:30" }
    }
  ]
};

const BACKUP_TRENDING = BACKUP_TV;

const BACKUP_RECENT = [
  {
    id: "solo-leveling-ep-12",
    animeId: 52299,
    animeTitle: "Solo Leveling",
    number: 12,
    title: "Arise",
    subAvailable: true,
    dubAvailable: true,
    releaseTime: "3 hours ago",
    poster: "https://images.unsplash.com/photo-1560942485-b2a11cc13456?w=500&q=80"
  },
  {
    id: "frieren-ep-28",
    animeId: 52991,
    animeTitle: "Frieren: Beyond Journey's End",
    number: 28,
    title: "It Would Be Embarrassing",
    subAvailable: true,
    dubAvailable: true,
    releaseTime: "5 hours ago",
    poster: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=500&q=80"
  },
  {
    id: "one-piece-ep-1100",
    animeId: 21,
    animeTitle: "One Piece",
    number: 1100,
    title: "Powers on a Different Level!",
    subAvailable: true,
    dubAvailable: false,
    releaseTime: "1 day ago",
    poster: "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=500&q=80"
  }
];

// 1. API - Trending Anime Proxy
app.get("/api/trending", async (req, res) => {
  const cacheKey = "trending";
  const cached = getCached(cacheKey);
  if (cached) return res.json(cached);

  try {
    const response = await rateLimitedFetch("https://api.jikan.moe/v4/seasons/now?limit=24");
    if (!response.ok) throw new Error("Jikan failed");
    const json = await response.json();
    setCached(cacheKey, json.data);
    res.json(json.data);
  } catch (error) {
    console.error("Trending fetch error, using fallback:", error);
    res.json(BACKUP_AIRING);
  }
});

// 2. API - Popular This Season
app.get("/api/popular-season", async (req, res) => {
  const cacheKey = "popular_season";
  const cached = getCached(cacheKey);
  if (cached) return res.json(cached);

  try {
    const response = await rateLimitedFetch("https://api.jikan.moe/v4/seasons/now?limit=24");
    if (!response.ok) throw new Error("Jikan failed");
    const json = await response.json();
    setCached(cacheKey, json.data);
    res.json(json.data);
  } catch (error) {
    console.error("Popular season fetch error, using fallback:", error);
    res.json(BACKUP_AIRING);
  }
});

// 3. API - Recent / Latest Episodes Proxy (Anikoto + Fallbacks)
const CONFIG_PATH = path.join(process.cwd(), "src/dynamic_config.json");

function getDynamicConfig() {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      return JSON.parse(fs.readFileSync(CONFIG_PATH, "utf-8"));
    }
  } catch (e) {
    console.error("Error reading dynamic config:", e);
  }
  return { apis: [], players: [] };
}

// Admin dynamic config endpoints
app.get("/api/admin/config", (req, res) => {
  res.json(getDynamicConfig());
});

app.post("/api/admin/config", (req, res) => {
  try {
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(req.body, null, 2), "utf-8");
    res.json({ success: true, config: req.body });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

app.get("/api/players", (req, res) => {
  const config = getDynamicConfig();
  const enabledPlayers = config.players?.filter((p: any) => p.enabled) || [];
  const sorted = enabledPlayers.sort((a: any, b: any) => (a.priority || 1) - (b.priority || 1));
  res.json(sorted);
});

app.get("/api/recent-anime", async (req, res) => {
  const page = req.query.page || "1";
  const cacheKey = `recent_page_${page}`;
  const cached = getCached(cacheKey);
  if (cached) return res.json(cached);

  const config = getDynamicConfig();
  const recentApi = config.apis?.find((a: any) => a.type === "recent" && a.enabled);

  if (recentApi) {
    try {
      let targetUrl = `${recentApi.baseUrl}${recentApi.endpointStructure}`;
      let qParams = recentApi.queryParams || "";
      if (qParams) {
        if (qParams.includes("page=")) {
          // Keep as is or append
        } else {
          qParams += `&page=${page}`;
        }
      } else {
        qParams = `page=${page}`;
      }
      targetUrl += `?${qParams}`;

      let headers: any = {};
      try {
        if (recentApi.headers) {
          headers = JSON.parse(recentApi.headers);
        }
      } catch (e) {}

      const response = await fetch(targetUrl, { headers });
      if (!response.ok) throw new Error("Custom recent API status not ok");
      const json = await response.json();
      setCached(cacheKey, json);
      return res.json(json);
    } catch (err) {
      console.error("Dynamic recent API failed, falling back:", err);
    }
  }

  try {
    const response = await fetch(`https://anikotoapi.site/recent-anime?page=${page}&per_page=20`);
    if (!response.ok) throw new Error("Anikoto failed");
    const json = await response.json();
    setCached(cacheKey, json);
    res.json(json);
  } catch (error) {
    console.error("Recent episodes fetch error, using fallback:", error);
    res.json(BACKUP_RECENT);
  }
});

// 4. API - Series Details Proxy
app.get("/api/series/:id", async (req, res) => {
  const id = req.params.id;
  const cacheKey = `series_${id}`;
  const cached = getCached(cacheKey);
  if (cached) return res.json(cached);

  const config = getDynamicConfig();
  const seriesApi = config.apis?.find((a: any) => a.type === "series" && a.enabled);

  if (seriesApi) {
    try {
      let endpoint = seriesApi.endpointStructure.replace(":id", id);
      let targetUrl = `${seriesApi.baseUrl}${endpoint}`;
      if (seriesApi.queryParams) {
        targetUrl += `?${seriesApi.queryParams}`;
      }

      let headers: any = {};
      try {
        if (seriesApi.headers) {
          headers = JSON.parse(seriesApi.headers);
        }
      } catch (e) {}

      const response = await fetch(targetUrl, { headers });
      if (!response.ok) throw new Error("Custom series API status not ok");
      const json = await response.json();
      setCached(cacheKey, json);
      return res.json(json);
    } catch (err) {
      console.error("Dynamic series API failed, falling back:", err);
    }
  }

  try {
    const response = await fetch(`https://anikotoapi.site/series/${id}`);
    if (!response.ok) throw new Error("Anikoto series failed");
    const json = await response.json();
    setCached(cacheKey, json);
    res.json(json);
  } catch (error) {
    console.error(`Anikoto Series ID ${id} fetch error, fetching Jikan episodes list`);
    
    let maxEpisodes = 0;
    let animeType = "TV";
    
    // Attempt to get cached Jikan metadata first to avoid hitting rate limit
    try {
      const animeCached = getCached(`anime_${id}`);
      if (animeCached) {
        if (animeCached.episodes) maxEpisodes = animeCached.episodes;
        if (animeCached.type) animeType = animeCached.type;
      } else {
        const jikanRes = await rateLimitedFetch(`https://api.jikan.moe/v4/anime/${id}`);
        if (jikanRes.ok) {
          const jikanJson = await jikanRes.json();
          if (jikanJson?.data) {
            setCached(`anime_${id}`, jikanJson.data);
            if (jikanJson.data.episodes) maxEpisodes = jikanJson.data.episodes;
            if (jikanJson.data.type) animeType = jikanJson.data.type;
          }
        }
      }
    } catch (jikanMetaErr) {
      console.error("Failed to fetch Jikan metadata in fallback:", jikanMetaErr);
    }

    if (animeType.toLowerCase() === "movie") {
      maxEpisodes = 1;
    }

    try {
      // Fetch the actual episode array from Jikan
      const episodesRes = await rateLimitedFetch(`https://api.jikan.moe/v4/anime/${id}/episodes`);
      if (!episodesRes.ok) throw new Error("Jikan episodes list failed");
      const jikanEpisodesJson = await episodesRes.ok ? await episodesRes.json() : { data: [] };
      const jikanEpisodesList = jikanEpisodesJson.data || [];
      
      const episodes = jikanEpisodesList.map((ep: any) => ({
        id: `ep-${id}-${ep.mal_id}`,
        number: ep.mal_id,
        title: ep.title || `Episode ${ep.mal_id}`,
        subAvailable: true,
        dubAvailable: ep.mal_id % 2 === 0
      }));

      // If Jikan has a non-null episode count from details, prioritize it to ensure all episodes can be loaded
      const totalEpisodes = maxEpisodes || episodes.length || 1;

      // If the metadata total episodes is larger than what we fetched, pad the array dynamically
      if (totalEpisodes > episodes.length) {
        const currentLength = episodes.length;
        for (let i = currentLength + 1; i <= totalEpisodes; i++) {
          episodes.push({
            id: `ep-${id}-${i}`,
            number: i,
            title: `Episode ${i}`,
            subAvailable: true,
            dubAvailable: i % 2 === 0
          });
        }
      }

      const result = {
        mal_id: parseInt(id),
        episodes: episodes,
        totalEpisodes: totalEpisodes
      };
      setCached(cacheKey, result);
      res.json(result);
    } catch (jikanEpisodesErr) {
      console.error("Failed to fetch Jikan episodes list, constructing list from metadata count", jikanEpisodesErr);
      
      const episodesCount = maxEpisodes || 12; // Fallback only as absolute last resort
      const episodes = [];
      for (let i = 1; i <= episodesCount; i++) {
        episodes.push({
          id: `ep-${id}-${i}`,
          number: i,
          title: animeType.toLowerCase() === "movie" ? "Movie" : `Episode ${i}`,
          subAvailable: true,
          dubAvailable: i % 2 === 0
        });
      }
      const result = {
        mal_id: parseInt(id),
        episodes: episodes,
        totalEpisodes: episodesCount
      };
      setCached(cacheKey, result);
      res.json(result);
    }
  }
});

// 5. API - Advanced Search Proxy
app.get("/api/anime/search", async (req, res) => {
  const { q, genres, score, status, type, year, order_by, sort, limit } = req.query;
  const cacheKey = `search_${JSON.stringify(req.query)}`;
  const cached = getCached(cacheKey);
  if (cached) return res.json(cached);

  // Smart Routing based on Jikan optimized endpoints for robust mapping
  let targetUrl = "";
  let defaultFallback = BACKUP_TV;

  const cleanType = type ? String(type).toLowerCase().trim() : "";

  if (cleanType === "tv") {
    targetUrl = "https://api.jikan.moe/v4/top/anime?type=tv";
    defaultFallback = BACKUP_TV;
  } else if (cleanType === "movie") {
    targetUrl = "https://api.jikan.moe/v4/top/anime?type=movie";
    defaultFallback = BACKUP_MOVIES;
  } else if (cleanType === "ova") {
    targetUrl = "https://api.jikan.moe/v4/top/anime?type=ova";
    defaultFallback = BACKUP_OVAS;
  } else if (cleanType === "ona") {
    targetUrl = "https://api.jikan.moe/v4/top/anime?type=ona";
    defaultFallback = BACKUP_ONAS;
  } else if (cleanType === "special") {
    targetUrl = "https://api.jikan.moe/v4/top/anime?type=special";
    defaultFallback = BACKUP_SPECIALS;
  } else if (order_by === "members" || order_by === "popularity") {
    targetUrl = "https://api.jikan.moe/v4/top/anime?filter=bypopularity";
    defaultFallback = BACKUP_TV;
  } else if (order_by === "score") {
    targetUrl = "https://api.jikan.moe/v4/top/anime";
    defaultFallback = BACKUP_TV;
  } else if (status === "upcoming") {
    targetUrl = "https://api.jikan.moe/v4/seasons/upcoming";
    defaultFallback = BACKUP_UPCOMING;
  }

  // If we matched an optimized Jikan Top/Season endpoint
  if (targetUrl) {
    try {
      const fetchUrl = `${targetUrl}${targetUrl.includes("?") ? "&" : "?"}limit=${limit || 24}`;
      const response = await rateLimitedFetch(fetchUrl);
      if (!response.ok) throw new Error("Optimized fetch failed");
      const json = await response.json();
      setCached(cacheKey, json.data);
      return res.json(json.data);
    } catch (err) {
      console.error(`Optimized fetch failed for ${targetUrl}, using format-specific fallback:`, err);
      return res.json(defaultFallback);
    }
  }

  // General Search Fallback using v4 search endpoint
  try {
    let url = `https://api.jikan.moe/v4/anime?limit=${limit || 24}`;
    if (q) url += `&q=${encodeURIComponent(String(q))}`;
    if (genres) url += `&genres=${genres}`;
    if (score) url += `&min_score=${score}`;
    if (status) url += `&status=${status}`;
    if (type) url += `&type=${type}`;
    if (year) url += `&start_date=${year}-01-01`;
    if (order_by) url += `&order_by=${order_by}`;
    if (sort) url += `&sort=${sort}`;

    const response = await rateLimitedFetch(url);
    if (!response.ok) throw new Error("Jikan search failed");
    const json = await response.json();
    setCached(cacheKey, json.data);
    res.json(json.data);
  } catch (error) {
    console.error("General search error, utilizing local filter of fallback list:", error);
    let filtered = [...BACKUP_TV, ...BACKUP_MOVIES, ...BACKUP_OVAS, ...BACKUP_ONAS, ...BACKUP_SPECIALS];
    if (type) {
      filtered = filtered.filter(a => a.type?.toLowerCase() === String(type).toLowerCase());
    }
    if (q) {
      filtered = filtered.filter(a => a.title.toLowerCase().includes(String(q).toLowerCase()));
    }
    res.json(filtered.slice(0, Number(limit) || 24));
  }
});

// 6. API - Jikan Anime Details
app.get("/api/anime/:id", async (req, res) => {
  const id = req.params.id;
  const cacheKey = `anime_${id}`;
  const cached = getCached(cacheKey);
  if (cached) return res.json(cached);

  try {
    const response = await rateLimitedFetch(`https://api.jikan.moe/v4/anime/${id}/full`);
    if (!response.ok) throw new Error("Jikan detail failed");
    const json = await response.json();
    setCached(cacheKey, json.data);
    res.json(json.data);
  } catch (error) {
    console.error("Jikan detail error, finding in fallback:", error);
    const item = BACKUP_TRENDING.find(a => a.mal_id === parseInt(id)) || BACKUP_TRENDING[0];
    res.json(item);
  }
});

// 6. API - Anime Characters
app.get("/api/anime/:id/characters", async (req, res) => {
  const id = req.params.id;
  const cacheKey = `characters_${id}`;
  const cached = getCached(cacheKey);
  if (cached) return res.json(cached);

  try {
    const response = await rateLimitedFetch(`https://api.jikan.moe/v4/anime/${id}/characters`);
    if (!response.ok) throw new Error("Jikan characters failed");
    const json = await response.json();
    setCached(cacheKey, json.data);
    res.json(json.data);
  } catch (error) {
    res.json([
      { character: { mal_id: 1, name: "Protagonist", images: { jpg: { image_url: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=150&q=80" } } }, role: "Main" },
      { character: { mal_id: 2, name: "Deuteragonist", images: { jpg: { image_url: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=150&q=80" } } }, role: "Main" }
    ]);
  }
});

// 7. API - Anime Recommendations
app.get("/api/anime/:id/recommendations", async (req, res) => {
  const id = req.params.id;
  const cacheKey = `recommendations_${id}`;
  const cached = getCached(cacheKey);
  if (cached) return res.json(cached);

  try {
    const response = await rateLimitedFetch(`https://api.jikan.moe/v4/anime/${id}/recommendations`);
    if (!response.ok) throw new Error("Jikan recommendations failed");
    const json = await response.json();
    setCached(cacheKey, json.data);
    res.json(json.data);
  } catch (error) {
    res.json(BACKUP_TRENDING.filter(a => a.mal_id !== parseInt(id)).map(a => ({ entry: a })));
  }
});

// 8. API - Weekly Schedules
app.get("/api/schedule", async (req, res) => {
  const cacheKey = "schedule";
  const cached = getCached(cacheKey);
  if (cached) return res.json(cached);

  try {
    const response = await rateLimitedFetch("https://api.jikan.moe/v4/schedules?limit=25");
    if (!response.ok) throw new Error("Jikan schedules failed");
    const json = await response.json();
    
    // Group by day
    const days: any = {
      monday: [], tuesday: [], wednesday: [], thursday: [], friday: [], saturday: [], sunday: []
    };
    
    const dayMap: { [key: string]: string } = {
      monday: "monday", mondays: "monday",
      tuesday: "tuesday", tuesdays: "tuesday",
      wednesday: "wednesday", wednesdays: "wednesday",
      thursday: "thursday", thursdays: "thursday",
      friday: "friday", fridays: "friday",
      saturday: "saturday", saturdays: "saturday",
      sunday: "sunday", sundays: "sunday"
    };

    if (Array.isArray(json.data)) {
      json.data.forEach((item: any) => {
        const dayRaw = (item.broadcast?.day || "monday").toLowerCase().trim();
        const day = dayMap[dayRaw] || "monday";
        if (days[day]) {
          days[day].push(item);
        }
      });
    }
    
    setCached(cacheKey, days);
    res.json(days);
  } catch (error) {
    console.error("Schedule error, returning fallbacks:", error);
    res.json(BACKUP_SCHEDULE);
  }
});

// Vite Setup for hybrid SPA
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "custom", // Use custom so we can intercept / vs /app manually
    });
    
    // Serve landing page at '/' and React App at '/app/*'
    app.use(async (req, res, next) => {
      try {
        const url = req.originalUrl;
        
        // Handle API routes first
        if (url.startsWith("/api/")) {
          return next();
        }

        // Handle the SPA application
        if (url.startsWith("/app")) {
          const template = await vite.transformIndexHtml(
            url,
            await fs.promises.readFile(path.join(process.cwd(), "app/index.html"), "utf-8")
          );
          return res.status(200).set({ "Content-Type": "text/html" }).end(template);
        }
        
        // Serve the main Pure Static Landing Page at '/'
        if (url === "/" || url === "/index.html") {
          const template = await vite.transformIndexHtml(
            url,
            await fs.promises.readFile(path.join(process.cwd(), "index.html"), "utf-8")
          );
          return res.status(200).set({ "Content-Type": "text/html" }).end(template);
        }

        // Pass to Vite assets middleware
        vite.middlewares(req, res, next);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distPath = path.join(process.cwd(), "dist");
    
    // Serve compiled assets
    app.use(express.static(distPath, { index: false }));
    
    // Serve React SPA for any route starting with /app
    app.get("/app*", (req, res) => {
      res.sendFile(path.join(distPath, "app/index.html"));
    });
    
    // Serve Static Landing page for Root '/'
    app.get("/", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    app.get("/index.html", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`ANIASH Premium server is now running on http://localhost:${PORT}`);
  });
}

startServer();
