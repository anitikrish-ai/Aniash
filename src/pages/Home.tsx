/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Play, Plus, Check, Star, ArrowRight, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { Anime, ContinueWatching } from "../types";
import AnimeCard from "../components/AnimeCard";

export default function Home() {
  const navigate = useNavigate();
  const [trending, setTrending] = useState<Anime[]>([]);
  const [seasonal, setSeasonal] = useState<Anime[]>([]);
  const [selectedSeasonAnime, setSelectedSeasonAnime] = useState<Anime | null>(null);
  const [recentEpisodes, setRecentEpisodes] = useState<any[]>([]);
  const [continueWatching, setContinueWatching] = useState<ContinueWatching[]>([]);
  const [scheduleToday, setScheduleToday] = useState<any[]>([]);
  const [isFavorited, setIsFavorited] = useState(false);

  // Loaders
  const [loadingTrending, setLoadingTrending] = useState(true);
  const [loadingSeason, setLoadingSeason] = useState(true);
  const [loadingRecent, setLoadingRecent] = useState(true);

  // Slide references
  const trendingScrollRef = useRef<HTMLDivElement>(null);

  // Popular genres lists
  const genresList = [
    { id: 1, name: "Action" },
    { id: 2, name: "Adventure" },
    { id: 4, name: "Comedy" },
    { id: 8, name: "Drama" },
    { id: 10, name: "Fantasy" },
    { id: 22, name: "Romance" },
    { id: 24, name: "Sci-Fi" },
    { id: 37, name: "Supernatural" },
    { id: 40, name: "Psychological" },
    { id: 41, name: "Thriller" }
  ];

  // Fetch initial data
  useEffect(() => {
    // 1. Fetch Trending
    fetch("/api/trending")
      .then((res) => res.json())
      .then((data) => {
        setTrending(data || []);
        setLoadingTrending(false);
      })
      .catch(() => setLoadingTrending(false));

    // 2. Fetch Season Popular
    fetch("/api/popular-season")
      .then((res) => res.json())
      .then((data) => {
        setSeasonal(data || []);
        if (data && data.length > 0) {
          setSelectedSeasonAnime(data[0]);
        }
        setLoadingSeason(false);
      })
      .catch(() => setLoadingSeason(false));

    // 3. Fetch Recent / Latest Episodes
    fetch("/api/recent-anime")
      .then((res) => res.json())
      .then((data) => {
        // Adapt data shape if array or from API
        if (Array.isArray(data)) {
          setRecentEpisodes(data.slice(0, 8));
        } else if (data && Array.isArray(data.data)) {
          setRecentEpisodes(data.data.slice(0, 8));
        } else {
          setRecentEpisodes([]);
        }
        setLoadingRecent(false);
      })
      .catch(() => setLoadingRecent(false));

    // 4. Fetch Schedules for Today
    fetch("/api/schedule")
      .then((res) => res.json())
      .then((days) => {
        const weekdays = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
        const todayName = weekdays[new Date().getDay()];
        setScheduleToday(days[todayName] || days.monday || []);
      })
      .catch((e) => console.error("Error loading schedule", e));

    // 5. Load Continue Watching from localStorage
    try {
      const stored = localStorage.getItem("animelok_continue");
      if (stored) {
        setContinueWatching(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Error parsing continue watching", e);
    }
  }, []);

  // Sync favorites of selected anime
  useEffect(() => {
    if (!selectedSeasonAnime) return;
    try {
      const stored = localStorage.getItem("animelok_account");
      if (stored) {
        const acc = JSON.parse(stored);
        setIsFavorited(acc.favorites?.includes(selectedSeasonAnime.mal_id) || false);
      } else {
        setIsFavorited(false);
      }
    } catch (e) {
      console.error(e);
    }
  }, [selectedSeasonAnime]);

  const toggleFavoriteSelected = () => {
    if (!selectedSeasonAnime) return;
    try {
      let stored = localStorage.getItem("animelok_account");
      let acc;
      if (stored) {
        acc = JSON.parse(stored);
      } else {
        acc = {
          username: "Guest",
          avatarUrl: "",
          joinedAt: Date.now(),
          favorites: [],
          watching: [],
          planToWatch: [],
          completed: [],
          dropped: []
        };
      }

      if (acc.favorites.includes(selectedSeasonAnime.mal_id)) {
        acc.favorites = acc.favorites.filter((id: number) => id !== selectedSeasonAnime.mal_id);
        setIsFavorited(false);
      } else {
        acc.favorites.push(selectedSeasonAnime.mal_id);
        setIsFavorited(true);
      }

      localStorage.setItem("animelok_account", JSON.stringify(acc));
      window.dispatchEvent(new Event("storage"));
    } catch (err) {
      console.error(err);
    }
  };

  const scrollTrending = (direction: "left" | "right") => {
    if (trendingScrollRef.current) {
      const { scrollLeft, clientWidth } = trendingScrollRef.current;
      const offset = direction === "left" ? -clientWidth * 0.75 : clientWidth * 0.75;
      trendingScrollRef.current.scrollTo({ left: scrollLeft + offset, behavior: "smooth" });
    }
  };

  // Hero Featured Spotlight details (e.g., use top trending or solo leveling)
  const heroAnime = trending[0] || seasonal[0] || null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16 pb-20 pt-24">
      
      {/* Dynamic Cinematic Featured Spotlight Hero */}
      {heroAnime ? (
        <div className="relative h-[65vh] md:h-[80vh] w-full rounded-3xl overflow-hidden border border-white/5 shadow-2xl">
          {/* Background Poster Cover */}
          <div className="absolute inset-0 w-full h-full">
            <img
              src={heroAnime.images?.jpg?.large_image_url || heroAnime.images?.jpg?.image_url}
              alt={heroAnime.title}
              className="w-full h-full object-cover brightness-[0.4]"
            />
            {/* Ambient gradients */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#020205] via-transparent to-black/30 z-10" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent z-10" />
          </div>

          {/* Spotlight Content */}
          <div className="absolute bottom-0 left-0 right-0 p-6 md:p-12 max-w-3xl z-20 space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-600/20 text-blue-400 font-mono text-xs tracking-wider border border-blue-500/20 shadow-lg uppercase">
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>Spotlight #1</span>
            </div>
            
            <h2 className="font-display font-black text-3xl md:text-5xl tracking-tight text-white leading-tight">
              {heroAnime.title}
            </h2>
            
            {heroAnime.synopsis && (
              <p className="text-gray-300 text-xs md:text-sm leading-relaxed line-clamp-3 max-w-2xl">
                {heroAnime.synopsis}
              </p>
            )}

            <div className="flex items-center gap-4 text-xs font-mono text-gray-400">
              {heroAnime.score && (
                <span className="text-yellow-400 font-bold flex items-center gap-1">
                  ★ {heroAnime.score.toFixed(2)}
                </span>
              )}
              <span>•</span>
              <span>{heroAnime.episodes || "?"} Episodes</span>
              <span>•</span>
              <span>{heroAnime.studios?.[0]?.name || "Anime Studio"}</span>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3 pt-2">
              <Link
                to={`/watch?id=${heroAnime.mal_id}`}
                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-medium text-sm rounded-xl flex items-center gap-2 shadow-lg shadow-blue-500/20 hover:scale-[1.02] transition-all"
              >
                <Play className="w-4 h-4 fill-current ml-0.5" />
                <span>Watch Season 1</span>
              </Link>
              <button
                onClick={() => {
                  try {
                    let stored = localStorage.getItem("animelok_account");
                    let acc = stored ? JSON.parse(stored) : { favorites: [] };
                    if (!acc.favorites) acc.favorites = [];
                    if (!acc.favorites.includes(heroAnime.mal_id)) {
                      acc.favorites.push(heroAnime.mal_id);
                      localStorage.setItem("animelok_account", JSON.stringify(acc));
                      window.dispatchEvent(new Event("storage"));
                    }
                  } catch (e) {
                    console.error(e);
                  }
                }}
                className="px-6 py-3 bg-white/5 hover:bg-white/10 text-white border border-white/5 hover:border-white/15 rounded-xl text-sm font-medium transition-colors"
              >
                Add to Watchlist
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="h-[50vh] bg-white/[0.01] border border-white/5 animate-pulse rounded-3xl flex items-center justify-center">
          <div className="text-gray-500 flex items-center gap-2 text-sm font-mono">
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span>Buffering featured spotlight spotlight...</span>
          </div>
        </div>
      )}

      {/* Continue Watching Section */}
      {continueWatching.length > 0 && (
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-xl text-white tracking-tight flex items-center gap-2">
              <span className="w-1.5 h-4 rounded bg-purple-500"></span>
              Continue Watching
            </h3>
            <button
              onClick={() => {
                localStorage.removeItem("animelok_continue");
                setContinueWatching([]);
              }}
              className="text-xs text-gray-500 hover:text-rose-400 transition-colors font-mono"
            >
              Clear Progress
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {continueWatching.map((item) => (
              <div
                key={`${item.animeId}-${item.episodeNumber}`}
                onClick={(e) => {
                  const target = e.target as HTMLElement;
                  if (target.closest("a") || target.closest("button")) return;
                  navigate(`/watch?id=${item.animeId}&ep=${item.episodeNumber}`);
                }}
                className="group relative rounded-xl overflow-hidden bg-white/[0.02] border border-white/5 hover:border-purple-500/30 p-3 flex gap-3.5 hover:bg-white/[0.04] transition-all cursor-pointer"
              >
                <div className="relative w-20 h-28 rounded-lg overflow-hidden shrink-0 bg-[#0c0c14]">
                  <img
                    src={item.animePoster}
                    alt={item.animeTitle}
                    className="w-full h-full object-cover transition-transform group-hover:scale-105"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 group-hover:bg-black/20 transition-all">
                    <Link
                      to={`/watch?id=${item.animeId}&ep=${item.episodeNumber}`}
                      className="w-8 h-8 rounded-full bg-purple-600 text-white flex items-center justify-center scale-90 group-hover:scale-100 shadow-md transition-all"
                    >
                      <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                    </Link>
                  </div>
                </div>

                <div className="flex flex-col justify-between py-1 flex-grow">
                  <div>
                    <h4 className="font-semibold text-xs text-white line-clamp-1 group-hover:text-purple-400 transition-colors">
                      {item.animeTitle}
                    </h4>
                    <span className="text-[10px] text-gray-400 font-mono block mt-1">
                      Episode {item.episodeNumber}
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-1.5">
                    <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                    <span className="text-[9px] text-gray-500 font-mono block">
                      {Math.round(item.progress)}% watched
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Trending Anime Section */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-xl text-white tracking-tight flex items-center gap-2">
            <span className="w-1.5 h-4 rounded bg-blue-500"></span>
            Trending Anime
          </h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => scrollTrending("left")}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 text-gray-300 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => scrollTrending("right")}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 text-gray-300 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {loadingTrending ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="aspect-[3/4] rounded-xl bg-white/[0.01] border border-white/5 animate-pulse" />
            ))}
          </div>
        ) : (
          <div
            ref={trendingScrollRef}
            className="flex gap-6 overflow-x-auto scrollbar-none pb-4 snap-x select-none"
          >
            {trending.map((anime, idx) => (
              <div key={`${anime.mal_id}-${idx}`} className="w-[180px] sm:w-[200px] shrink-0 snap-start">
                <AnimeCard anime={anime} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Popular This Season - Split View Component */}
      <section className="space-y-6">
        <h3 className="font-display font-bold text-xl text-white tracking-tight flex items-center gap-2">
          <span className="w-1.5 h-4 rounded bg-purple-500"></span>
          Popular This Season
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 glass-card p-6 rounded-3xl">
          {/* Left Side: Scrollable List */}
          <div className="lg:col-span-2 space-y-3 max-h-[480px] overflow-y-auto scrollbar-thin pr-2">
            {loadingSeason ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-16 rounded-lg bg-white/[0.01] border border-white/5 animate-pulse" />
              ))
            ) : (
              seasonal.map((anime, idx) => (
                <button
                  key={`${anime.mal_id}-${idx}`}
                  onClick={() => setSelectedSeasonAnime(anime)}
                  className={`w-full p-3 rounded-xl flex items-center gap-3.5 text-left border transition-all ${
                    selectedSeasonAnime?.mal_id === anime.mal_id
                      ? "bg-blue-600/10 border-blue-500/40 shadow-lg shadow-blue-500/5"
                      : "bg-transparent border-transparent hover:bg-white/5"
                  }`}
                >
                  <img
                    src={anime.images?.jpg?.image_url}
                    alt={anime.title}
                    className="w-10 h-14 rounded object-cover shrink-0 bg-black"
                    referrerPolicy="no-referrer"
                  />
                  <div className="min-w-0 flex-grow">
                    <h4 className="font-semibold text-xs text-white truncate group-hover:text-blue-400">
                      {anime.title}
                    </h4>
                    <span className="text-[10px] text-gray-500 font-mono mt-1 block">
                      {anime.studios?.[0]?.name || "N/A"}
                    </span>
                  </div>
                  <div className="shrink-0 flex items-center text-xs font-mono text-yellow-400 font-bold">
                    ★ {anime.score ? anime.score.toFixed(1) : "N/A"}
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Right Side: Selected Anime Details */}
          <div className="lg:col-span-3 flex flex-col md:flex-row gap-6 border-t lg:border-t-0 lg:border-l border-white/5 pt-6 lg:pt-0 lg:pl-8">
            {selectedSeasonAnime ? (
              <>
                <div className="w-full md:w-44 aspect-[3/4] rounded-xl overflow-hidden bg-black shrink-0 relative border border-white/5 shadow-2xl">
                  <img
                    src={selectedSeasonAnime.images?.jpg?.large_image_url || selectedSeasonAnime.images?.jpg?.image_url}
                    alt={selectedSeasonAnime.title}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                
                <div className="flex-grow flex flex-col justify-between min-w-0 space-y-4">
                  <div className="space-y-2">
                    <h4 className="font-display font-extrabold text-xl text-white tracking-tight">
                      {selectedSeasonAnime.title}
                    </h4>
                    {selectedSeasonAnime.title_japanese && (
                      <span className="text-xs text-gray-500 font-medium block">
                        {selectedSeasonAnime.title_japanese}
                      </span>
                    )}
                    
                    <div className="flex flex-wrap items-center gap-2.5 text-[10px] font-mono text-gray-400 pt-1">
                      <span className="text-yellow-400 font-bold">★ {selectedSeasonAnime.score || "N/A"}</span>
                      <span>•</span>
                      <span>{selectedSeasonAnime.episodes || "Ongoing"} Episodes</span>
                      <span>•</span>
                      <span>{selectedSeasonAnime.year || "Current"}</span>
                    </div>

                    {selectedSeasonAnime.synopsis && (
                      <p className="text-gray-400 text-xs leading-relaxed line-clamp-4 pt-2 border-t border-white/5">
                        {selectedSeasonAnime.synopsis}
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap gap-3 pt-2">
                    <Link
                      to={`/watch?id=${selectedSeasonAnime.mal_id}`}
                      className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-lg flex items-center gap-1.5 transition-colors shadow-lg shadow-blue-500/20"
                    >
                      <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                      <span>Watch Now</span>
                    </Link>
                    <button
                      onClick={toggleFavoriteSelected}
                      className={`px-5 py-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                        isFavorited
                          ? "bg-rose-600/10 border-rose-500/30 text-rose-400 hover:bg-rose-600/20"
                          : "bg-white/5 border-white/10 text-gray-300 hover:bg-white/10"
                      }`}
                    >
                      {isFavorited ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      <span>{isFavorited ? "Added to List" : "Add to List"}</span>
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-grow flex items-center justify-center text-gray-500 text-xs font-mono">
                Select an anime from the season list to load preview...
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Latest Episodes Section with Grid and Infinite Navigation */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-xl text-white tracking-tight flex items-center gap-2">
            <span className="w-1.5 h-4 rounded bg-blue-500"></span>
            Latest Episodes
          </h3>
          <Link
            to="/latest"
            className="text-xs font-mono font-medium text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors"
          >
            <span>View All</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {loadingRecent ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-44 rounded-xl bg-white/[0.01] border border-white/5 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recentEpisodes.map((ep, i) => {
              // Handle shapes of anikoto structures or simulated items
              const animeId = ep.animeId || ep.mal_id || 52299;
              const title = ep.animeTitle || ep.title || "Unknown Anime";
              const epNum = ep.number || (i + 1);
              const poster = ep.poster || "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=500&q=80";

              return (
                <div
                  key={`recent-ep-${ep.id || i}-${i}`}
                  onClick={(e) => {
                    const target = e.target as HTMLElement;
                    if (target.closest("a") || target.closest("button")) return;
                    navigate(`/watch?id=${animeId}&ep=${epNum}`);
                  }}
                  className="group relative rounded-xl overflow-hidden glass-card hover:border-blue-500/30 shadow-md transition-all duration-300 hover:scale-[1.01] hover:shadow-lg cursor-pointer"
                >
                  <div className="relative aspect-video w-full overflow-hidden bg-black">
                    <img
                      src={poster}
                      alt={title}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex items-end justify-between p-3.5 z-10">
                      <div>
                        <span className="px-2 py-0.5 rounded bg-blue-600 font-mono text-[9px] font-bold text-white uppercase tracking-wider block w-fit">
                          Ep {epNum}
                        </span>
                      </div>
                      <Link
                        to={`/watch?id=${animeId}&ep=${epNum}`}
                        className="w-8 h-8 rounded-full bg-white text-black flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-all"
                      >
                        <Play className="w-3.5 h-3.5 fill-current ml-0.5 text-black" />
                      </Link>
                    </div>
                  </div>
                  <div className="p-3">
                    <h4 className="font-semibold text-xs text-white line-clamp-1 group-hover:text-blue-400 transition-colors">
                      {title}
                    </h4>
                    <div className="flex items-center justify-between text-[10px] text-gray-500 font-mono mt-1.5">
                      <span>{ep.releaseTime || "Recently Updated"}</span>
                      <span className="text-gray-400 font-semibold">{ep.subAvailable ? "Sub" : ""} {ep.dubAvailable ? "• Dub" : ""}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Popular Genres Badges */}
      <section className="space-y-6">
        <h3 className="font-display font-bold text-xl text-white tracking-tight flex items-center gap-2">
          <span className="w-1.5 h-4 rounded bg-purple-500"></span>
          Explore Popular Genres
        </h3>
        <div className="flex flex-wrap gap-3">
          {genresList.map((g) => (
            <Link
              key={g.id}
              to={`/search?genres=${g.id}`}
              className="px-5 py-3 rounded-xl bg-white/[0.02] hover:bg-blue-600/10 border border-white/5 hover:border-blue-500/30 text-gray-300 hover:text-blue-400 font-display font-medium text-sm transition-all shadow-md active:scale-95"
            >
              #{g.name}
            </Link>
          ))}
        </div>
      </section>

      {/* Schedule Today Mini Preview */}
      {scheduleToday.length > 0 && (
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-xl text-white tracking-tight flex items-center gap-2">
              <span className="w-1.5 h-4 rounded bg-blue-500"></span>
              Airing Schedule Today
            </h3>
            <Link
              to="/schedules"
              className="text-xs font-mono font-medium text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors"
            >
              <span>Full Schedule</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {scheduleToday.slice(0, 6).map((item, idx) => {
              const poster = item.images?.jpg?.image_url || "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=500&q=80";
              const title = item.title;
              const rating = item.score ? `★ ${item.score.toFixed(1)}` : "N/A";
              return (
                <div
                  key={`${item.mal_id}-${idx}`}
                  onClick={(e) => {
                    const target = e.target as HTMLElement;
                    if (target.closest("a") || target.closest("button")) return;
                    navigate(`/watch?id=${item.mal_id}`);
                  }}
                  className="p-3 rounded-xl bg-white/[0.01] border border-white/5 hover:border-blue-500/20 flex items-center gap-3 cursor-pointer transition-all hover:bg-white/[0.03]"
                >
                  <img
                    src={poster}
                    alt={title}
                    className="w-10 h-14 rounded object-cover shrink-0 bg-black"
                    referrerPolicy="no-referrer"
                  />
                  <div className="min-w-0 flex-grow">
                    <h4 className="font-semibold text-xs text-white truncate">{title}</h4>
                    <span className="text-[10px] text-gray-500 font-mono mt-0.5 block">
                      {item.broadcast?.time || "Time N/A"} (JST)
                    </span>
                  </div>
                  <div className="shrink-0 flex items-center gap-1.5 text-xs font-mono">
                    <span className="text-yellow-400">{rating}</span>
                    <Link
                      to={`/watch?id=${item.mal_id}`}
                      className="px-2.5 py-1.5 rounded bg-white/5 hover:bg-blue-600 text-white font-bold text-[10px] uppercase tracking-wider hover:shadow-lg hover:shadow-blue-500/10 transition-colors"
                    >
                      Play
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

    </div>
  );
}
