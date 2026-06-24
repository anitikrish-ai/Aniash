/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Play, Sparkles, RefreshCw, Calendar } from "lucide-react";

export default function Latest() {
  const navigate = useNavigate();
  const [episodes, setEpisodes] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const fetchEpisodes = (pageNum: number, append = false) => {
    if (pageNum === 1) setLoading(true);
    else setLoadingMore(true);

    fetch(`/api/recent-anime?page=${pageNum}`)
      .then((res) => res.json())
      .then((data) => {
        let list: any[] = [];
        if (Array.isArray(data)) {
          list = data;
        } else if (data && Array.isArray(data.data)) {
          list = data.data;
        } else if (data && Array.isArray(data.recent)) {
          list = data.recent;
        }

        if (list.length === 0) {
          setHasMore(false);
        } else {
          setEpisodes((prev) => (append ? [...prev, ...list] : list));
        }
        setLoading(false);
        setLoadingMore(false);
      })
      .catch(() => {
        setLoading(false);
        setLoadingMore(false);
        // Fallback simulated list if any network issue
        if (!append) {
          setEpisodes(Array.from({ length: 12 }).map((_, i) => ({
            id: `latest-${i}`,
            animeId: 52299,
            animeTitle: "Solo Leveling",
            number: 12 - i,
            subAvailable: true,
            dubAvailable: i % 2 === 0,
            releaseTime: `${i + 1} hours ago`,
            poster: "https://images.unsplash.com/photo-1560942485-b2a11cc13456?w=500&q=80"
          })));
        }
      });
  };

  useEffect(() => {
    fetchEpisodes(1);
  }, []);

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchEpisodes(nextPage, true);
  };

  return (
    <div className="pt-24 pb-20 space-y-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display font-black text-2xl md:text-3xl text-white tracking-tight uppercase flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-blue-400" />
            Latest Episodes
          </h1>
          <p className="text-xs text-gray-400">
            Fresh releases and newly broadcasted episodes direct from production studios.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono text-gray-500">
          <Calendar className="w-3.5 h-3.5 text-blue-500" />
          <span>Updates every hour</span>
        </div>
      </div>

      {/* Primary Grid Layout */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-video rounded-xl bg-white/[0.01] border border-white/5 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {episodes.map((ep, idx) => {
            const animeId = ep.animeId || ep.mal_id || 52299;
            const title = ep.animeTitle || ep.title || "Demon Slayer";
            const epNum = ep.number || (idx + 1);
            const poster = ep.poster || "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=500&q=80";

            return (
              <div
                key={`latest-ep-${ep.id || idx}-${idx}`}
                onClick={(e) => {
                  const target = e.target as HTMLElement;
                  if (target.closest("a") || target.closest("button")) return;
                  navigate(`/watch?id=${animeId}&ep=${epNum}`);
                }}
                className="group relative rounded-xl overflow-hidden glass-card hover:border-blue-500/30 shadow-md transition-all duration-300 hover:scale-[1.01] cursor-pointer"
              >
                <div className="relative aspect-video w-full overflow-hidden bg-black">
                  <img
                    src={poster}
                    alt={title}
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

      {/* Infinite load more button */}
      {hasMore && episodes.length > 0 && (
        <div className="text-center pt-8">
          <button
            onClick={handleLoadMore}
            disabled={loadingMore}
            className="px-6 py-3 rounded-xl bg-white/5 border border-white/5 hover:border-white/10 text-white font-medium text-xs font-mono uppercase tracking-wider hover:bg-white/10 active:scale-98 transition-all flex items-center gap-2 mx-auto"
          >
            {loadingMore ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-blue-400" />
                <span>Buffering entries...</span>
              </>
            ) : (
              <span>Load More Episodes</span>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
