/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { Layers, Film, Tv, Video, Compass, RefreshCw } from "lucide-react";
import { Anime } from "../types";
import AnimeCard from "../components/AnimeCard";

type FormatType = "tv" | "movie" | "ova" | "ona" | "special";

export default function AnimeList() {
  const [activeFormat, setActiveFormat] = useState<FormatType>("tv");
  const [list, setList] = useState<Anime[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/anime/search?type=${activeFormat}&limit=24`)
      .then((res) => res.json())
      .then((data) => {
        setList(data || []);
        setLoading(false);
      })
      .catch((e) => {
        console.error(e);
        setLoading(false);
      });
  }, [activeFormat]);

  const formats = [
    { id: "tv", label: "TV Series", icon: Tv },
    { id: "movie", label: "Movies", icon: Film },
    { id: "ova", label: "OVAs", icon: Video },
    { id: "ona", label: "ONAs", icon: Compass },
    { id: "special", label: "Specials", icon: Layers }
  ];

  return (
    <div className="pt-24 pb-20 space-y-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 animate-fadeIn">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="font-display font-black text-2xl md:text-3xl text-white tracking-tight uppercase flex items-center gap-2">
          Format Directory
        </h1>
        <p className="text-xs text-gray-400">
          Browse anime catalogs filtered meticulously by broadcast and media publishing formats.
        </p>
      </div>

      {/* Tabs list bar */}
      <div className="flex flex-wrap items-center gap-3 border-b border-white/5 pb-4">
        {formats.map((format) => {
          const Icon = format.icon;
          const active = activeFormat === format.id;
          return (
            <button
              key={format.id}
              onClick={() => setActiveFormat(format.id as FormatType)}
              className={`px-5 py-3 rounded-xl flex items-center gap-2 text-xs font-semibold uppercase tracking-wider transition-all border ${
                active
                  ? "bg-blue-600 border-blue-500 text-white shadow-lg"
                  : "bg-white/5 border-white/5 text-gray-400 hover:text-white hover:bg-white/10"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{format.label}</span>
            </button>
          );
        })}
      </div>

      {/* Results lists */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-6">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] rounded-xl bg-white/[0.01] border border-white/5 animate-pulse" />
          ))}
        </div>
      ) : list.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-6">
          {list.map((anime, idx) => (
            <div key={`${anime.mal_id}-${idx}`}>
              <AnimeCard anime={anime} />
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white/[0.01] border border-white/5 py-20 rounded-3xl text-center">
          <p className="text-gray-500 text-sm font-mono">No matching records found.</p>
        </div>
      )}

    </div>
  );
}
