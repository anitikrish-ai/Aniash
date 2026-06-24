/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { Link } from "react-router-dom";
import { Sparkles, Play, Shuffle, Heart, RefreshCw } from "lucide-react";
import { Anime } from "../types";

export default function Random() {
  const [randomAnime, setRandomAnime] = useState<Anime | null>(null);
  const [isShuffling, setIsShuffling] = useState(false);

  const handleShuffle = () => {
    setIsShuffling(true);
    // Simulate premium visual card shuffle animation
    setTimeout(() => {
      // Query top recommendations or random database lists
      fetch("/api/trending")
        .then((res) => res.json())
        .then((list) => {
          if (list && list.length > 0) {
            const randomIndex = Math.floor(Math.random() * list.length);
            setRandomAnime(list[randomIndex]);
          }
          setIsShuffling(false);
        })
        .catch(() => {
          setIsShuffling(false);
        });
    }, 1500);
  };

  return (
    <div className="pt-24 pb-20 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center justify-center text-center space-y-8 animate-fadeIn min-h-[70vh]">
      
      {/* Title */}
      <div className="space-y-2">
        <h1 className="font-display font-black text-2xl md:text-3xl text-white tracking-tight uppercase flex items-center justify-center gap-2">
          <Sparkles className="w-6 h-6 text-purple-400 animate-pulse" />
          Anime Randomizer
        </h1>
        <p className="text-xs text-gray-400 max-w-md">
          Indecisive? Let fate choose your next binge. Shuffles through high-rated timeless masterpieces instantly.
        </p>
      </div>

      {/* Main card box area */}
      <div className="relative w-full max-w-[340px] aspect-[3/4.2] rounded-3xl glass-card hover:border-purple-500/30 p-5 shadow-2xl flex flex-col items-center justify-between group overflow-hidden">
        
        {/* Glow Effects */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-purple-500/10 rounded-full blur-[80px] pointer-events-none group-hover:bg-purple-500/15" />

        {isShuffling ? (
          <div className="flex-grow flex flex-col items-center justify-center space-y-4 animate-pulse">
            <RefreshCw className="w-10 h-10 text-purple-400 animate-spin" />
            <span className="font-mono text-xs text-gray-400 tracking-wider uppercase">Shuffling Deck...</span>
          </div>
        ) : randomAnime ? (
          <>
            <div className="w-full aspect-[3/4] rounded-xl overflow-hidden relative border border-white/5 shadow-lg shrink-0">
              <img
                src={randomAnime.images?.jpg?.image_url}
                alt={randomAnime.title}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-black/70 backdrop-blur-md text-yellow-400 font-mono text-[10px] font-bold">
                ★ {randomAnime.score || "8.5"}
              </div>
            </div>

            <div className="space-y-1 mt-4 text-center w-full">
              <h3 className="font-display font-bold text-sm text-white line-clamp-1">{randomAnime.title}</h3>
              <span className="text-[10px] text-gray-500 font-mono block">
                {randomAnime.genres?.[0]?.name || "Fantasy"} • {randomAnime.episodes || "12"} Episodes
              </span>
            </div>

            <div className="w-full flex items-center gap-2.5 pt-4 border-t border-white/5 mt-4">
              <Link
                to={`/watch?id=${randomAnime.mal_id}`}
                className="flex-grow py-2.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-lg shadow-purple-500/20"
              >
                <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                <span>Stream Now</span>
              </Link>
            </div>
          </>
        ) : (
          <div className="flex-grow flex flex-col items-center justify-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-purple-400 shadow-inner">
              <Shuffle className="w-7 h-7" />
            </div>
            <p className="text-xs text-gray-500 max-w-[200px] leading-relaxed">
              Click the generator below to deal a custom anime card.
            </p>
          </div>
        )}
      </div>

      {/* Action Button */}
      <button
        onClick={handleShuffle}
        disabled={isShuffling}
        className="px-8 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-semibold text-xs uppercase tracking-wider shadow-xl shadow-purple-500/20 hover:scale-[1.02] active:scale-98 transition-all flex items-center gap-2 disabled:opacity-50"
      >
        <Shuffle className="w-4 h-4" />
        <span>Surprise Me</span>
      </button>

    </div>
  );
}
