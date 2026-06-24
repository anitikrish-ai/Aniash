/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, ChangeEvent } from "react";
import { useSearchParams, useNavigate, Link, useParams } from "react-router-dom";
import { 
  Play, Pause, Heart, Share2, ThumbsUp, AlertCircle, RefreshCw, 
  ChevronRight, ChevronLeft, Volume2, Maximize2, SkipForward, 
  ArrowLeft, Search, Check, Layers, AlertTriangle, Bug 
} from "lucide-react";
import { Anime, Character, Episode, ContinueWatching } from "../types";
import AnimeCard from "../components/AnimeCard";
import { useAuth } from "../context/AuthContext";
import { saveWatchHistoryItem, saveWatchHistoryList } from "../firebase";

// Module-level cache to prevent reloading and support request deduplication
const episodesCache = new Map<number, any>();
const animeCache = new Map<number, Anime>();
const characterCache = new Map<number, Character[]>();
const recommendationCache = new Map<number, any[]>();
const inFlightRequests = new Map<string, Promise<any>>();

async function fetchWithCache(url: string, cacheMap?: Map<any, any>, cacheKey?: any): Promise<any> {
  if (cacheMap && cacheKey !== undefined && cacheMap.has(cacheKey)) {
    return cacheMap.get(cacheKey);
  }
  let promise = inFlightRequests.get(url);
  if (!promise) {
    promise = fetch(url).then(async (res) => {
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      return res.json();
    }).finally(() => {
      inFlightRequests.delete(url);
    });
    inFlightRequests.set(url, promise);
  }
  const data = await promise;
  if (cacheMap && cacheKey !== undefined) {
    cacheMap.set(cacheKey, data);
  }
  return data;
}

export default function Watch() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const { animeId: routeAnimeId, episodeId: routeEpisodeId } = useParams();
  const navigate = useNavigate();
  
  const animeIdParam = routeAnimeId || searchParams.get("id");
  const initialEpParam = routeEpisodeId || searchParams.get("ep");

  const animeId = animeIdParam ? parseInt(animeIdParam) : 52299; // Default Solo Leveling
  const [currentEpisodeNum, setCurrentEpisodeNum] = useState<number>(initialEpParam ? parseInt(initialEpParam) : 1);

  // Keep state synchronized with URL parameters for forward/back navigation
  useEffect(() => {
    if (initialEpParam) {
      const parsedEp = parseInt(initialEpParam);
      if (!isNaN(parsedEp) && parsedEp !== currentEpisodeNum) {
        setCurrentEpisodeNum(parsedEp);
      }
    }
  }, [initialEpParam]);

  // States
  const [anime, setAnime] = useState<Anime | null>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  
  // Streaming configurations
  const [language, setLanguage] = useState<"sub" | "dub" | "hindi">("sub");
  const [watchedEpisodes, setWatchedEpisodes] = useState<number[]>([]);
  const [isLiked, setIsLiked] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  
  // Dynamic Player Server States
  const [dynamicPlayers, setDynamicPlayers] = useState<any[]>([]);
  const [selectedPlayer, setSelectedPlayer] = useState<any>(null);

  // Episode filter / ranges / virtualization
  const [episodeSearch, setEpisodeSearch] = useState("");
  const [activeRange, setActiveRange] = useState("1-100");
  const [visibleCount, setVisibleCount] = useState(50);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  // Loaders & Errors
  const [loadingMetadata, setLoadingMetadata] = useState(true);
  const [loadingEpisodes, setLoadingEpisodes] = useState(true);
  const [episodeError, setEpisodeError] = useState(false);
  const [videoError, setVideoError] = useState(false);

  // Toast State
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  // Simulated Media Control States
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration] = useState<number>(1440); // 24 minutes standard episode
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [volume, setVolume] = useState<number>(80);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Auto-next simulation states
  const [showAutoNextCountdown, setShowAutoNextCountdown] = useState(false);
  const [countdownSeconds, setCountdownSeconds] = useState(10);
  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Reset states when changing anime
  useEffect(() => {
    setAnime(null);
    setEpisodes([]);
    setCharacters([]);
    setRecommendations([]);
    setEpisodeSearch("");
    setActiveRange("1-100");
    setVisibleCount(50);
    setEpisodeError(false);
    setVideoError(false);
    setLoadingMetadata(true);
    setLoadingEpisodes(true);
  }, [animeId]);

  // Derived Episode Ranges and Total count
  const isMovie = anime?.type?.toLowerCase() === "movie";
  const totalEpisodesCount = isMovie 
    ? 1 
    : (episodes.length > 0 
        ? episodes.length 
        : (anime?.episodes || 0));

  const ranges: { start: number; end: number; label: string }[] = [];
  if (totalEpisodesCount > 100) {
    for (let i = 1; i <= totalEpisodesCount; i += 100) {
      const start = i;
      const end = Math.min(i + 99, totalEpisodesCount);
      ranges.push({
        start,
        end,
        label: `${start}-${end}`
      });
    }
  }

  // Reset visibleCount when filters change
  useEffect(() => {
    setVisibleCount(50);
  }, [activeRange, episodeSearch, animeId]);

  const handleScroll = () => {
    if (scrollContainerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
      if (scrollHeight - scrollTop <= clientHeight + 100) {
        setVisibleCount((prev) => Math.min(prev + 50, filteredEpisodes.length));
      }
    }
  };

  // Helper: Trigger custom toast notification
  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setShowToast(true);
    setTimeout(() => {
      setShowToast(false);
    }, 4000);
  };

  // Helper: Format seconds to MM:SS
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  // Fetch dynamic player systems on mount
  useEffect(() => {
    fetch("/api/players")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setDynamicPlayers(data);
          setSelectedPlayer(data[0]); // Default to highest priority
        } else {
          const fallbackPlayers = [
            { id: "megaplay", name: "MegaPlay", embedUrlPattern: "https://megaplay.buzz/stream/s-2/{episodeId}/{language}", enabled: true },
            { id: "vidnest", name: "VidNest", embedUrlPattern: "https://vidnest.fun/anime/{animeId}/{episodeNum}/{language}", enabled: true },
            { id: "animepahe", name: "AnimePahe", embedUrlPattern: "https://vidnest.fun/animepahe/{animeId}/{episodeNum}/{language}", enabled: true }
          ];
          setDynamicPlayers(fallbackPlayers);
          setSelectedPlayer(fallbackPlayers[0]);
        }
      })
      .catch((err) => {
        console.error("Error loading players list", err);
        const fallbackPlayers = [
          { id: "megaplay", name: "MegaPlay", embedUrlPattern: "https://megaplay.buzz/stream/s-2/{episodeId}/{language}", enabled: true },
          { id: "vidnest", name: "VidNest", embedUrlPattern: "https://vidnest.fun/anime/{animeId}/{episodeNum}/{language}", enabled: true }
        ];
        setDynamicPlayers(fallbackPlayers);
        setSelectedPlayer(fallbackPlayers[0]);
      });
  }, []);

  // Sync active range selection to follow the active episode index
  useEffect(() => {
    if (totalEpisodesCount > 100) {
      const containingRange = ranges.find(r => currentEpisodeNum >= r.start && currentEpisodeNum <= r.end);
      if (containingRange) {
        setActiveRange(containingRange.label);
      } else if (ranges.length > 0) {
        setActiveRange(ranges[0].label);
      }
    } else {
      setActiveRange(`1-${totalEpisodesCount}`);
    }
  }, [currentEpisodeNum, totalEpisodesCount]);

  // Unified metadata and episode fetching with caching & fallbacks
  useEffect(() => {
    let active = true;

    const loadData = async () => {
      try {
        setLoadingMetadata(true);
        setLoadingEpisodes(true);
        setEpisodeError(false);

        // 1. Fetch Anime Details from Jikan
        const animeData = await fetchWithCache(`/api/anime/${animeId}`, animeCache, animeId);
        if (!active) return;
        setAnime(animeData);
        setLoadingMetadata(false);

        // 2. Fetch Characters (background)
        fetchWithCache(`/api/anime/${animeId}/characters`, characterCache, animeId)
          .then((chars) => {
            if (active && Array.isArray(chars)) setCharacters(chars.slice(0, 10));
          })
          .catch((e) => console.error(e));

        // 3. Fetch Recommendations (background)
        fetchWithCache(`/api/anime/${animeId}/recommendations`, recommendationCache, animeId)
          .then((recs) => {
            if (active && Array.isArray(recs)) setRecommendations(recs.slice(0, 8));
          })
          .catch((e) => console.error(e));

        // 4. Fetch Series/Episodes
        try {
          const seriesData = await fetchWithCache(`/api/series/${animeId}`, episodesCache, animeId);
          if (!active) return;

          if (seriesData && Array.isArray(seriesData.episodes)) {
            setEpisodes(seriesData.episodes);
          } else {
            setEpisodes([]);
          }
          setLoadingEpisodes(false);
        } catch (seriesErr) {
          console.error("Error fetching series details:", seriesErr);
          if (!active) return;

          // Fallback: generate episodes list using Jikan's metadata
          const count = animeData?.episodes;
          const type = animeData?.type;

          if (type?.toLowerCase() === "movie") {
            setEpisodes([{
              id: `ep-${animeId}-1`,
              number: 1,
              title: "Movie",
              subAvailable: true,
              dubAvailable: true
            }]);
            setLoadingEpisodes(false);
          } else if (count && count > 0) {
            const fallbackList = Array.from({ length: count }).map((_, i) => ({
              id: `ep-${animeId}-${i + 1}`,
              number: i + 1,
              title: `Episode ${i + 1}: Unleashed Power`,
              subAvailable: true,
              dubAvailable: (i + 1) % 2 === 0
            }));
            setEpisodes(fallbackList);
            setLoadingEpisodes(false);
          } else {
            setEpisodes([]);
            setEpisodeError(true);
            setLoadingEpisodes(false);
          }
        }
      } catch (err) {
        console.error("Error loading anime details:", err);
        if (!active) return;
        setLoadingMetadata(false);
        setLoadingEpisodes(false);
        setEpisodeError(true);
      }
    };

    loadData();

    return () => {
      active = false;
    };
  }, [animeId]);

  // 3. Sync bookmarks & watched lists on mount / load
  useEffect(() => {
    try {
      const storedAcc = localStorage.getItem("animelok_account");
      if (storedAcc) {
        const acc = JSON.parse(storedAcc);
        setIsBookmarked(acc.favorites?.includes(animeId) || false);
      }

      // Watched list sync for this specific anime
      const storedHistory = localStorage.getItem("animelok_history");
      if (storedHistory) {
        const history = JSON.parse(storedHistory);
        const watched = history
          .filter((item: any) => item.animeId === animeId)
          .map((item: any) => item.episodeNumber);
        setWatchedEpisodes(watched);
      }
    } catch (e) {
      console.error(e);
    }
  }, [animeId]);

  // 4. Load Saved Playback Progress on Episode / Anime change
  useEffect(() => {
    try {
      const stored = localStorage.getItem("animelok_continue");
      if (stored) {
        const list: ContinueWatching[] = JSON.parse(stored);
        const entry = list.find(item => item.animeId === animeId && item.episodeNumber === currentEpisodeNum);
        if (entry && entry.progress < 95) {
          const savedSecs = Math.round((entry.progress / 100) * duration);
          setCurrentTime(savedSecs);
        } else {
          setCurrentTime(0);
        }
      } else {
        setCurrentTime(0);
      }
    } catch (e) {
      console.error(e);
      setCurrentTime(0);
    }
    // Autoplay when changing episodes
    setIsPlaying(true);
    setShowAutoNextCountdown(false);
  }, [animeId, currentEpisodeNum, duration]);

  // 5. Active watch progress simulation timer (1 second ticks)
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isPlaying && !showAutoNextCountdown && !loadingMetadata && !videoError) {
      interval = setInterval(() => {
        setCurrentTime((prev) => {
          const nextVal = prev + 1;
          if (nextVal >= duration) {
            setIsPlaying(false);
            setShowAutoNextCountdown(true);
            return duration;
          }
          // Save watching state every 5 seconds
          if (nextVal % 5 === 0) {
            const pct = (nextVal / duration) * 100;
            saveProgressValue(nextVal, pct);
          }
          return nextVal;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isPlaying, showAutoNextCountdown, duration, loadingMetadata, videoError, currentEpisodeNum, anime]);

  // 6. Auto-play next episode countdown logic
  useEffect(() => {
    if (showAutoNextCountdown) {
      setCountdownSeconds(10);
      countdownIntervalRef.current = setInterval(() => {
        setCountdownSeconds((prev) => {
          if (prev <= 1) {
            handlePlayNext();
            return 10;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
      }
    }
    return () => {
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    };
  }, [showAutoNextCountdown, currentEpisodeNum, episodes]);

  // Save Progress & Continue Watching locally
  const saveProgressValue = async (currentSecs: number, progressPercent: number) => {
    if (!anime) return;
    try {
      const stored = localStorage.getItem("animelok_continue");
      let list: ContinueWatching[] = stored ? JSON.parse(stored) : [];
      
      const entry: ContinueWatching = {
        animeId: anime.mal_id,
        animeTitle: anime.title,
        animePoster: anime.images?.jpg?.image_url || "",
        episodeNumber: currentEpisodeNum,
        episodeId: `ep-${anime.mal_id}-${currentEpisodeNum}`,
        progress: progressPercent,
        currentTime: currentSecs,
        duration: duration,
        lastWatchedAt: Date.now()
      };

      list = list.filter((item) => item.animeId !== anime.mal_id);
      list.unshift(entry);
      localStorage.setItem("animelok_continue", JSON.stringify(list.slice(0, 10)));

      // Sync with watched database logic if progress exceeds 80%
      if (progressPercent >= 80 && !watchedEpisodes.includes(currentEpisodeNum)) {
        const newWatched = [...watchedEpisodes, currentEpisodeNum];
        setWatchedEpisodes(newWatched);

        const item = {
          animeId: anime.mal_id,
          title: anime.title,
          poster: anime.images?.jpg?.image_url || "",
          episodeNumber: currentEpisodeNum,
          watchedAt: Date.now()
        };
        await saveWatchHistoryItem(user?.uid, item);
      }

      window.dispatchEvent(new Event("storage"));
    } catch (e) {
      console.error("Error saving watching progress", e);
    }
  };

  // Helper to save manual 80% watching trigger
  const saveProgress = (progressPercent: number) => {
    const nextSecs = Math.round((progressPercent / 100) * duration);
    setCurrentTime(nextSecs);
    saveProgressValue(nextSecs, progressPercent);
    triggerToast(`Progress skipped to ${progressPercent}%!`);
  };

  const handlePlayNext = () => {
    setShowAutoNextCountdown(false);
    const nextNum = currentEpisodeNum + 1;
    
    // Check if next episode exists
    const hasNext = episodes.some((ep) => ep.number === nextNum) || nextNum <= totalEpisodesCount;
    if (hasNext) {
      setCurrentEpisodeNum(nextNum);
      navigate(`/watch?id=${animeId}&ep=${nextNum}`);
    } else {
      triggerToast("You have reached the latest released episode of this anime!");
    }
  };

  const handlePlayPrev = () => {
    setShowAutoNextCountdown(false);
    if (currentEpisodeNum > 1) {
      const prevNum = currentEpisodeNum - 1;
      setCurrentEpisodeNum(prevNum);
      navigate(`/watch?id=${animeId}&ep=${prevNum}`);
    }
  };

  const toggleBookmark = () => {
    if (!anime) return;
    try {
      let stored = localStorage.getItem("animelok_account");
      let acc = stored ? JSON.parse(stored) : { favorites: [] };
      if (!acc.favorites) acc.favorites = [];
      
      if (acc.favorites.includes(animeId)) {
        acc.favorites = acc.favorites.filter((id: number) => id !== animeId);
        setIsBookmarked(false);
        triggerToast("Removed from Library");
      } else {
        acc.favorites.push(animeId);
        setIsBookmarked(true);
        triggerToast("Added to Library watchlist!");
      }
      localStorage.setItem("animelok_account", JSON.stringify(acc));
      window.dispatchEvent(new Event("storage"));
    } catch (e) {
      console.error(e);
    }
  };

  const toggleMarkWatched = async (num: number) => {
    if (!anime) return;
    try {
      let historyStored = localStorage.getItem("animelok_history");
      let history = historyStored ? JSON.parse(historyStored) : [];
      
      if (watchedEpisodes.includes(num)) {
        setWatchedEpisodes(watchedEpisodes.filter(n => n !== num));
        const updatedHistory = history.filter((item: any) => !(item.animeId === animeId && item.episodeNumber === num));
        localStorage.setItem("animelok_history", JSON.stringify(updatedHistory));
        await saveWatchHistoryList(user?.uid, updatedHistory);
        triggerToast(`Episode ${num} marked as unwatched.`);
      } else {
        setWatchedEpisodes([...watchedEpisodes, num]);
        const item = {
          animeId: animeId,
          title: anime.title,
          poster: anime.images?.jpg?.image_url || "",
          episodeNumber: num,
          watchedAt: Date.now()
        };
        await saveWatchHistoryItem(user?.uid, item);
        triggerToast(`Episode ${num} marked as watched.`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Seek and Skips Control center logic
  const handleSeek = (e: ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value);
    setCurrentTime(val);
    const pct = (val / duration) * 100;
    saveProgressValue(val, pct);
  };

  const handleSkipIntro = () => {
    setCurrentTime((prev) => {
      const nextVal = Math.min(prev + 85, duration);
      saveProgressValue(nextVal, (nextVal / duration) * 100);
      triggerToast("Skipped intro (85 seconds)");
      return nextVal;
    });
  };

  const handleSkipOutro = () => {
    setCurrentTime((prev) => {
      const nextVal = Math.min(prev + 90, duration);
      saveProgressValue(nextVal, (nextVal / duration) * 100);
      triggerToast("Skipped outro (90 seconds)");
      return nextVal;
    });
  };

  const handleReportIssue = () => {
    triggerToast("Thank you for reporting! Our engineering team has been notified of the stream latency.");
  };

  // Streaming URLs Generator
  const computedEpisodeId = 136190 + (animeId % 500) + currentEpisodeNum;
  const activeEpisodeObj = episodes.find(e => e.number === currentEpisodeNum);
  const episodeId = activeEpisodeObj?.id || computedEpisodeId;

  const getEmbedUrl = () => {
    if (selectedPlayer) {
      // Fallback if language is hindi but selected player doesn't support hindi placeholder
      const activeLang = language === "hindi" && !selectedPlayer.embedUrlPattern.includes("{language}") ? "sub" : language;
      let url = selectedPlayer.embedUrlPattern
        .replace("{animeId}", String(animeId))
        .replace("{episodeNum}", String(currentEpisodeNum))
        .replace("{episodeId}", String(episodeId))
        .replace("{language}", activeLang);
      return url;
    }
    const activeLang = language === "hindi" ? "sub" : language;
    return `https://megaplay.buzz/stream/s-2/${episodeId}/${activeLang}`;
  };

  // Filter episodes based on dynamic range selection and search term
  const allEpisodesList = isMovie 
    ? [{
        number: 1,
        title: "Movie",
        subAvailable: true,
        dubAvailable: true
      }]
    : (episodes.length > 0
        ? episodes.map(ep => ({
            number: ep.number,
            title: ep.title || `Episode ${ep.number}`,
            subAvailable: ep.subAvailable !== undefined ? ep.subAvailable : true,
            dubAvailable: ep.dubAvailable !== undefined ? ep.dubAvailable : (ep.number % 2 === 0)
          }))
        : Array.from({ length: totalEpisodesCount }).map((_, i) => {
            const epNum = i + 1;
            return {
              number: epNum,
              title: `Episode ${epNum}`,
              subAvailable: true,
              dubAvailable: epNum % 2 === 0
            };
          })
      );

  const filteredEpisodes = allEpisodesList.filter((ep) => {
    if (episodeSearch.trim() && !String(ep.number).includes(episodeSearch) && !ep.title.toLowerCase().includes(episodeSearch.toLowerCase())) {
      return false;
    }
    
    // Only apply range bounds if total episodes > 100
    if (totalEpisodesCount > 100) {
      const parts = activeRange.split("-");
      if (parts.length === 2) {
        const start = parseInt(parts[0]);
        const end = parseInt(parts[1]);
        return ep.number >= start && ep.number <= end;
      }
    }
    return true;
  });

  const virtualizedEpisodes = filteredEpisodes.slice(0, visibleCount);

  // Share functionality helper
  const handleShare = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url);
    triggerToast("Link copied to clipboard!");
  };

  const progressPct = (currentTime / duration) * 100;

  return (
    <div className="pt-20 pb-24 space-y-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      
      {/* Toast Notification */}
      {showToast && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-xl bg-neutral-900 border border-emerald-500/30 text-white flex items-center gap-3 shadow-2xl animate-slideUp font-sans text-xs">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Breadcrumb & Title Info bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/[0.01] border border-white/5 p-4 rounded-2xl glass-panel">
        <div className="flex items-center gap-3">
          <Link
            to="/home"
            className="p-2 text-gray-400 hover:text-white bg-white/5 rounded-lg border border-white/5 hover:bg-white/10 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <span className="text-xs text-blue-400 font-mono flex items-center gap-1 font-medium">
              <span>Streaming now</span>
              <ChevronRight className="w-3 h-3 text-gray-600" />
              <span>Episode {currentEpisodeNum}</span>
            </span>
            <h1 className="font-display font-bold text-lg md:text-xl text-white tracking-tight mt-1 line-clamp-1">
              {loadingMetadata ? "Buffering title..." : anime?.title}
            </h1>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setIsLiked(!isLiked);
              triggerToast(isLiked ? "Removed Like" : "Liked this anime!");
            }}
            className={`px-4 py-2 text-xs font-semibold rounded-lg border flex items-center gap-1.5 transition-colors ${
              isLiked
                ? "bg-blue-600/10 border-blue-500/30 text-blue-400 hover:bg-blue-600/20"
                : "bg-white/5 border-white/10 text-gray-300 hover:bg-white/10"
            }`}
          >
            <ThumbsUp className={`w-3.5 h-3.5 ${isLiked ? "fill-current" : ""}`} />
            <span>{isLiked ? "Liked" : "Like"}</span>
          </button>
          
          <button
            onClick={toggleBookmark}
            className={`px-4 py-2 text-xs font-semibold rounded-lg border flex items-center gap-1.5 transition-colors ${
              isBookmarked
                ? "bg-rose-600/10 border-rose-500/30 text-rose-400 hover:bg-rose-600/20"
                : "bg-white/5 border-white/10 text-gray-300 hover:bg-white/10"
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isBookmarked ? "fill-current" : ""}`} />
            <span>{isBookmarked ? "Faved" : "Add Library"}</span>
          </button>

          <button
            onClick={handleShare}
            className="px-4 py-2 text-xs font-semibold rounded-lg border bg-white/5 border-white/10 text-gray-300 hover:bg-white/10 transition-colors flex items-center gap-1.5"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share</span>
          </button>
        </div>
      </div>

      {/* Main Core Layout: Player Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-8">
        
        {/* Left Column (70% on desktop) - Video Player & Meta details */}
        <div className="lg:col-span-7 space-y-8">
          
          {/* Main Video Frame Container */}
          <div className="relative aspect-video rounded-3xl overflow-hidden bg-black border border-white/5 shadow-2xl group/player">
            
            {videoError ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-4 bg-gradient-to-br from-red-950/20 to-black z-35">
                <AlertCircle className="w-12 h-12 text-rose-500 animate-pulse" />
                <h3 className="font-display font-bold text-lg text-white">Video unavailable</h3>
                <p className="text-xs text-gray-400 max-w-sm">
                  The primary stream source returned a failure connection. Please switch servers or retry.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    onClick={() => setVideoError(false)}
                    className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Retry</span>
                  </button>
                  <button
                    onClick={() => {
                      if (dynamicPlayers.length > 1) {
                        const currentIndex = dynamicPlayers.findIndex(p => p.id === selectedPlayer?.id);
                        const nextIndex = (currentIndex + 1) % dynamicPlayers.length;
                        setSelectedPlayer(dynamicPlayers[nextIndex]);
                        setVideoError(false);
                        triggerToast(`Switched server to ${dynamicPlayers[nextIndex].name}`);
                      } else {
                        triggerToast("No alternative server available");
                      }
                    }}
                    className="px-4 py-2 text-xs font-semibold bg-white/10 hover:bg-white/15 text-white rounded-lg border border-white/10 transition-colors"
                  >
                    Switch server
                  </button>
                  <button
                    onClick={handleReportIssue}
                    className="px-4 py-2 text-xs font-semibold bg-rose-600/10 text-rose-400 hover:bg-rose-600/20 rounded-lg border border-rose-500/20 transition-colors flex items-center gap-1.5"
                  >
                    <Bug className="w-3.5 h-3.5" />
                    <span>Report issue</span>
                  </button>
                </div>
              </div>
            ) : (
              <iframe
                src={getEmbedUrl()}
                allowFullScreen
                frameBorder="0"
                scrolling="no"
                title="Anime Video Player Feed"
                className="w-full h-full"
                onError={() => setVideoError(true)}
              ></iframe>
            )}

            {/* Quick Player Overlay buttons for Next / Prev */}
            <div className="absolute top-4 right-4 z-20 flex items-center gap-2 opacity-0 group-hover/player:opacity-100 transition-opacity duration-300">
              <button
                onClick={handlePlayPrev}
                disabled={currentEpisodeNum === 1}
                className="p-2 text-white bg-black/60 backdrop-blur-md rounded-lg hover:bg-black/80 disabled:opacity-50 border border-white/5"
                title="Prev Episode"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={handlePlayNext}
                className="p-2 text-white bg-black/60 backdrop-blur-md rounded-lg hover:bg-black/80 border border-white/5"
                title="Next Episode"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Auto-Next Intercept Panel overlay */}
            {showAutoNextCountdown && (
              <div className="absolute inset-0 z-30 bg-black/90 flex flex-col items-center justify-center text-center p-6 space-y-4 animate-fadeIn">
                <SkipForward className="w-12 h-12 text-blue-400 animate-bounce" />
                <h3 className="font-display font-black text-xl text-white">Auto Playing Next Episode</h3>
                <p className="text-xs text-gray-400 font-mono">
                  Loading Episode {currentEpisodeNum + 1} in <span className="text-blue-400 font-bold">{countdownSeconds}</span> seconds...
                </p>
                <div className="flex items-center gap-3 pt-2">
                  <button
                    onClick={() => handlePlayNext()}
                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-xl shadow-lg shadow-blue-500/20"
                  >
                    Skip Countdown
                  </button>
                  <button
                    onClick={() => setShowAutoNextCountdown(false)}
                    className="px-5 py-2.5 bg-white/10 hover:bg-white/15 text-white rounded-xl border border-white/5 text-xs"
                  >
                    Cancel auto next
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Interactive Player Media Controller Bar (Watch Progress Simulator) */}
          <div className="glass-card p-4 rounded-2xl space-y-3.5 border border-white/5 shadow-xl">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 text-white flex items-center justify-center border border-white/10 transition-transform active:scale-95"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                </button>

                <div className="text-xs text-gray-400 font-mono">
                  <span className="text-white font-bold">{formatTime(currentTime)}</span>
                  <span className="text-gray-600 mx-1.5">/</span>
                  <span>{formatTime(duration)}</span>
                </div>
              </div>

              {/* Skip Intro & Outro triggers */}
              <div className="flex items-center gap-2">
                <button
                  onClick={handleSkipIntro}
                  className="px-3 py-1.5 bg-white/5 border border-white/5 hover:border-white/10 text-[10px] font-bold text-gray-300 rounded-lg hover:text-white transition-colors"
                >
                  Skip Intro (85s)
                </button>
                <button
                  onClick={handleSkipOutro}
                  className="px-3 py-1.5 bg-white/5 border border-white/5 hover:border-white/10 text-[10px] font-bold text-gray-300 rounded-lg hover:text-white transition-colors"
                >
                  Skip Outro (90s)
                </button>
                <button
                  onClick={handleReportIssue}
                  className="p-2 bg-rose-600/10 text-rose-400 rounded-lg border border-rose-500/10 hover:bg-rose-600/20 transition-all"
                  title="Report stream lag"
                >
                  <Bug className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Custom Range Seeker Slider */}
            <div className="flex items-center gap-3">
              <input
                type="range"
                min="0"
                max={duration}
                value={currentTime}
                onChange={handleSeek}
                className="flex-grow h-1.5 rounded-lg appearance-none bg-white/10 accent-blue-500 cursor-pointer outline-none transition-all"
                style={{
                  background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${progressPct}%, rgba(255,255,255,0.1) ${progressPct}%, rgba(255,255,255,0.1) 100%)`
                }}
              />
              <span className="text-[10px] font-mono text-gray-500 shrink-0 select-none">
                {Math.round(progressPct)}%
              </span>
            </div>

            {/* Dynamic Status / Actions footer */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2 border-t border-white/5">
              <div className="flex flex-wrap items-center gap-4">
                {/* Dynamic Server Selection Toggler */}
                <div className="flex flex-wrap items-center gap-1.5 p-1 bg-black/40 border border-white/5 rounded-xl text-xs font-semibold">
                  {dynamicPlayers.map((player) => {
                    const isSelected = selectedPlayer?.id === player.id;
                    return (
                      <button
                        key={player.id}
                        onClick={() => {
                          setSelectedPlayer(player);
                          setVideoError(false);
                          triggerToast(`Switched server: Loaded ${player.name}`);
                        }}
                        className={`px-3 py-1.5 rounded-lg transition-all duration-300 ${
                          isSelected 
                            ? "bg-white text-black shadow-md font-bold scale-105" 
                            : "text-gray-400 hover:text-white"
                        }`}
                      >
                        {player.name}
                      </button>
                    );
                  })}
                </div>

                {/* Languages Selection */}
                <div className="flex items-center gap-1.5 p-1 bg-black/40 border border-white/5 rounded-lg text-xs font-semibold">
                  <button
                    onClick={() => {
                      setLanguage("sub");
                      triggerToast("Switched audio: Subtitled");
                    }}
                    className={`px-2.5 py-1.5 rounded-md transition-all ${language === "sub" ? "bg-blue-600 text-white" : "text-gray-400 hover:text-white"}`}
                  >
                    SUB
                  </button>
                  <button
                    onClick={() => {
                      setLanguage("dub");
                      triggerToast("Switched audio: English Dubbed");
                    }}
                    className={`px-2.5 py-1.5 rounded-md transition-all ${language === "dub" ? "bg-blue-600 text-white" : "text-gray-400 hover:text-white"}`}
                  >
                    DUB
                  </button>
                  {selectedPlayer?.id !== "megaplay" && (
                    <button
                      onClick={() => {
                        setLanguage("hindi");
                        triggerToast("Switched audio: Hindi Dubbed");
                      }}
                      className={`px-2.5 py-1.5 rounded-md transition-all ${language === "hindi" ? "bg-blue-600 text-white" : "text-gray-400 hover:text-white"}`}
                    >
                      HINDI
                    </button>
                  )}
                </div>
              </div>

              {/* Progress markers */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => saveProgress(95)}
                  className="px-3 py-1.5 text-[10px] font-bold font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg hover:bg-emerald-500/20"
                >
                  ✓ Finish (95%)
                </button>
                <button
                  onClick={() => setShowAutoNextCountdown(true)}
                  className="px-3 py-1.5 text-[10px] font-bold font-mono text-blue-400 bg-blue-500/10 border border-blue-500/20 rounded-lg hover:bg-blue-500/20"
                >
                  ⚡ Next Countdown
                </button>
              </div>
            </div>
          </div>

          {/* Anime Meta Details Pane */}
          {anime && (
            <div className="glass-card p-6 md:p-8 rounded-3xl space-y-6">
              <div className="space-y-2">
                <h2 className="font-display font-black text-2xl text-white tracking-tight">{anime.title}</h2>
                {anime.title_japanese && <span className="text-sm text-gray-500 block">{anime.title_japanese}</span>}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-gray-400 py-2 border-y border-white/5">
                <span className="text-yellow-400 font-bold flex items-center gap-0.5">★ {anime.score || "N/A"}</span>
                <span>•</span>
                <span>{anime.type || "TV Series"}</span>
                <span>•</span>
                <span>{anime.year || "2024"}</span>
                <span>•</span>
                <span>{anime.duration || "24 min"}</span>
              </div>

              {anime.synopsis && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-white">Synopsis</h4>
                  <p className="text-xs md:text-sm text-gray-400 leading-relaxed">{anime.synopsis}</p>
                </div>
              )}

              {/* Studios and production */}
              {anime.studios && anime.studios.length > 0 && (
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-gray-500 block font-medium mb-1">Production Studio</span>
                    <span className="text-gray-300 font-bold">{anime.studios[0].name}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block font-medium mb-1 font-mono">Rating Constraint</span>
                    <span className="text-gray-300 font-bold">{anime.rating || "G - All Ages"}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Characters Section */}
          {characters.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-display font-bold text-lg text-white tracking-tight">Featured Characters</h3>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                {characters.map((ch, idx) => (
                  <div
                    key={`${ch.character.mal_id || idx}-${idx}`}
                    className="p-3 glass-card rounded-xl flex flex-col items-center text-center space-y-2"
                  >
                    <img
                      src={ch.character.images?.jpg?.image_url}
                      alt={ch.character.name}
                      className="w-16 h-16 rounded-full object-cover bg-black border border-white/10"
                      referrerPolicy="no-referrer"
                    />
                    <div className="min-w-0 w-full">
                      <h4 className="font-semibold text-xs text-white truncate">{ch.character.name}</h4>
                      <span className="text-[10px] text-gray-500 block mt-0.5">{ch.role}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Right Column (30% on desktop) - Episode Panel Side column */}
        <div className="lg:col-span-3 space-y-6">
          
          {/* Episode Dashboard */}
          <div className="glass-card rounded-3xl p-5 space-y-5">
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <h3 className="font-display font-bold text-sm text-white flex items-center gap-1.5 uppercase tracking-wider">
                <Layers className="w-4 h-4 text-blue-400" />
                Episodes Panel
              </h3>
              <button
                onClick={() => {
                  const allWatched = Array.from({ length: totalEpisodesCount }).map((_, i) => i + 1);
                  setWatchedEpisodes(allWatched);
                  triggerToast("All episodes marked as watched!");
                }}
                className="text-[10px] text-gray-500 hover:text-blue-400 transition-colors font-mono"
              >
                Mark all read
              </button>
            </div>

            {/* Quick episode input search */}
            <div className="relative">
              <input
                type="text"
                placeholder="Find episode index..."
                value={episodeSearch}
                onChange={(e) => setEpisodeSearch(e.target.value)}
                className="w-full px-4 py-2 pl-10 rounded-xl text-xs bg-white/5 focus:outline-none focus:ring-1 focus:ring-blue-500/50 border border-white/5 text-gray-200"
              />
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
            </div>

            {/* Dynamic Ranges Selector - Only show if totalEpisodesCount > 100 */}
            {totalEpisodesCount > 100 && (
              <div className="flex items-center gap-1.5 p-1 bg-white/5 rounded-xl border border-white/5 overflow-x-auto scrollbar-none shrink-0 select-none">
                {ranges.map((r) => {
                  const isActive = activeRange === r.label;
                  return (
                    <button
                      key={r.label}
                      onClick={() => setActiveRange(r.label)}
                      className={`px-3 py-1.5 rounded-lg text-center font-mono text-[10px] font-bold transition-all duration-300 ${
                        isActive 
                          ? "bg-white text-black shadow-lg scale-105 shrink-0" 
                          : "text-gray-400 hover:text-white shrink-0"
                      }`}
                    >
                      {r.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Interactive Grid List of episodes */}
            <div 
              ref={scrollContainerRef}
              onScroll={handleScroll}
              className="space-y-2 max-h-[380px] overflow-y-auto scrollbar-thin pr-1"
            >
              {loadingEpisodes ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="h-12 bg-white/[0.01] border border-white/5 rounded-lg animate-pulse" />
                ))
              ) : episodeError || allEpisodesList.length === 0 ? (
                <div className="py-8 px-4 text-center space-y-4">
                  <div className="flex flex-col items-center justify-center text-gray-500 font-mono text-xs">
                    <AlertTriangle className="w-8 h-8 text-amber-500 mb-2 animate-bounce" />
                    <span>Episodes not available yet</span>
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      onClick={() => {
                        setLoadingEpisodes(true);
                        setEpisodeError(false);
                        fetch(`/api/series/${animeId}`)
                          .then((res) => res.json())
                          .then((data) => {
                            if (data && Array.isArray(data.episodes)) {
                              setEpisodes(data.episodes);
                            } else {
                              setEpisodes([]);
                            }
                            setLoadingEpisodes(false);
                          })
                          .catch((e) => {
                            console.error(e);
                            setEpisodeError(true);
                            setLoadingEpisodes(false);
                          });
                      }}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-[10px] rounded-lg transition-all"
                    >
                      Retry
                    </button>
                    <button
                      onClick={() => {
                        window.location.reload();
                      }}
                      className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-gray-300 font-semibold text-[10px] rounded-lg border border-white/5 transition-all flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Refresh</span>
                    </button>
                  </div>
                </div>
              ) : virtualizedEpisodes.length > 0 ? (
                virtualizedEpisodes.map((ep) => {
                  const isActive = ep.number === currentEpisodeNum;
                  const isWatched = watchedEpisodes.includes(ep.number);

                  return (
                    <div
                      key={ep.number}
                      className={`group/ep w-full p-2.5 rounded-xl flex items-center justify-between border transition-all ${
                        isActive
                          ? "bg-blue-600/10 border-blue-500/40 shadow-lg"
                          : "bg-transparent border-transparent hover:bg-white/5"
                      }`}
                    >
                      {/* Play action click areas */}
                      <button
                        onClick={() => {
                          setCurrentEpisodeNum(ep.number);
                          navigate(`/watch?id=${animeId}&ep=${ep.number}`);
                        }}
                        className="flex items-center gap-3 text-left min-w-0 flex-grow"
                      >
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono text-[10px] font-bold shrink-0 ${
                          isActive ? "bg-blue-600 text-white" : "bg-white/5 text-gray-400"
                        }`}>
                          {ep.number}
                        </div>
                        <div className="min-w-0">
                          <h4 className={`font-semibold text-xs truncate ${isActive ? "text-blue-400" : "text-gray-200"}`}>
                            {ep.title}
                          </h4>
                          <span className="text-[9px] text-gray-500 font-mono mt-0.5 block">
                            {ep.subAvailable ? "Subbed" : ""} {ep.dubAvailable ? "• Dubbed" : ""}
                          </span>
                        </div>
                      </button>

                      {/* Manual watch marker checkmark action */}
                      <button
                        onClick={() => toggleMarkWatched(ep.number)}
                        className={`p-1.5 rounded-md hover:bg-white/5 transition-colors ${
                          isWatched ? "text-green-400" : "text-gray-600 hover:text-gray-400"
                        }`}
                        title={isWatched ? "Marked Unwatched" : "Mark Watched"}
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })
              ) : (
                <div className="py-8 text-center text-gray-600 text-xs font-mono">
                  No episodes found.
                </div>
              )}
            </div>
          </div>

        </div>

      </div>

      {/* Recommended Carousel Section ("You May Also Like") */}
      {recommendations.length > 0 && (
        <section className="space-y-6 pt-10 border-t border-white/5">
          <h3 className="font-display font-bold text-xl text-white tracking-tight flex items-center gap-2">
            <span className="w-1.5 h-4 rounded bg-blue-500"></span>
            You May Also Like
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-6">
            {recommendations.map((item, idx) => {
              const recAnime = item.entry;
              if (!recAnime) return null;
              return (
                <div key={`rec-${recAnime.mal_id || idx}-${idx}`}>
                  <AnimeCard anime={recAnime} />
                </div>
              );
            })}
          </div>
        </section>
      )}

    </div>
  );
}
