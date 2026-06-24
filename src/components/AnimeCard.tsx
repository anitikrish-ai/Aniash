/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, MouseEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Play, Heart, Star, Check } from "lucide-react";
import { Anime } from "../types";

interface AnimeCardProps {
  anime: Anime;
}

export default function AnimeCard({ anime }: AnimeCardProps) {
  const navigate = useNavigate();
  const [isFavorited, setIsFavorited] = useState(false);

  // Sync favorites on load
  useEffect(() => {
    try {
      const stored = localStorage.getItem("animelok_account");
      if (stored) {
        const acc = JSON.parse(stored);
        setIsFavorited(acc.favorites?.includes(anime.mal_id) || false);
      }
    } catch (e) {
      console.error("Error loading state in card", e);
    }
  }, [anime.mal_id]);

  const toggleFavorite = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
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

      if (acc.favorites.includes(anime.mal_id)) {
        acc.favorites = acc.favorites.filter((id: number) => id !== anime.mal_id);
        setIsFavorited(false);
      } else {
        acc.favorites.push(anime.mal_id);
        setIsFavorited(true);
      }

      localStorage.setItem("animelok_account", JSON.stringify(acc));
      // Dispatch storage event so other elements update (like Navbar)
      window.dispatchEvent(new Event("storage"));
    } catch (err) {
      console.error("Error saving favorites", err);
    }
  };

  const handleCardClick = (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    // Do not trigger if user clicked inside button, anchor, or input elements
    if (target.closest("button") || target.closest("a")) {
      return;
    }
    navigate(`/watch?id=${anime.mal_id}`);
  };

  const scoreText = anime.score ? anime.score.toFixed(1) : "N/A";
  const posterUrl = anime.images?.jpg?.image_url || "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=500&q=80";
  const displayGenres = anime.genres?.slice(0, 2) || [];

  return (
    <div
      onClick={handleCardClick}
      className="group relative rounded-xl overflow-hidden bg-white/[0.02] border border-white/5 hover:border-blue-500/40 shadow-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-blue-500/5 select-none w-full flex-col flex h-full cursor-pointer"
    >
      {/* Aspect Ratio Box */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#0a0a14]">
        <img
          src={posterUrl}
          alt={anime.title}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {/* Hover overlay mask */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-3 z-20">
          <Link
            to={`/watch?id=${anime.mal_id}`}
            className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/30 hover:bg-blue-500 hover:scale-110 active:scale-95 transition-all"
            title="Quick Play"
          >
            <Play className="w-5 h-5 fill-current ml-0.5" />
          </Link>
          <button
            onClick={toggleFavorite}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
              isFavorited
                ? "bg-rose-600 text-white shadow-lg shadow-rose-500/30 hover:bg-rose-500"
                : "bg-white/10 hover:bg-white/20 text-gray-200"
            }`}
            title={isFavorited ? "Remove from List" : "Add to List"}
          >
            <Heart className={`w-5 h-5 ${isFavorited ? "fill-current" : ""}`} />
          </button>
        </div>

        {/* Badges */}
        <div className="absolute top-2.5 left-2.5 z-10 flex flex-col gap-1.5">
          {anime.score && (
            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/70 backdrop-blur-md border border-white/5 text-yellow-400 font-mono text-[10px] font-bold">
              <Star className="w-3 h-3 fill-current text-yellow-400" />
              <span>{scoreText}</span>
            </div>
          )}
          {anime.status && (
            <div className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider backdrop-blur-md border border-white/5 ${
              anime.status === "Currently Airing" || anime.status === "Airing"
                ? "bg-emerald-500/20 text-emerald-400"
                : "bg-blue-500/20 text-blue-400"
            }`}>
              {anime.status === "Currently Airing" || anime.status === "Airing" ? "Airing" : "Completed"}
            </div>
          )}
        </div>

        {/* Episode count bottom right */}
        {anime.episodes && (
          <div className="absolute bottom-2.5 right-2.5 z-10 px-2 py-0.5 rounded bg-black/70 backdrop-blur-md border border-white/5 text-[9px] font-mono text-gray-300">
            {anime.episodes} Ep{anime.episodes > 1 ? "s" : ""}
          </div>
        )}
      </div>

      {/* Info Panel */}
      <div className="p-3 flex-grow flex flex-col">
        <Link
          to={`/watch?id=${anime.mal_id}`}
          className="font-display font-semibold text-sm text-gray-200 hover:text-blue-400 line-clamp-1 transition-colors duration-200 mb-1"
          title={anime.title}
        >
          {anime.title}
        </Link>
        {anime.title_japanese && (
          <span className="text-[10px] text-gray-500 font-sans line-clamp-1 mb-2">
            {anime.title_japanese}
          </span>
        )}
        
        {/* Genre Tags */}
        <div className="mt-auto flex flex-wrap gap-1">
          {displayGenres.map((g, idx) => (
            <span
              key={`${g.mal_id || idx}-${idx}`}
              className="px-1.5 py-0.5 rounded bg-white/5 text-gray-400 text-[9px] font-medium"
            >
              {g.name}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
