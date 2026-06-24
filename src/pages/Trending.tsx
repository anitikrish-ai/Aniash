/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { Search, Zap, Star, Flame, Calendar, RefreshCw } from "lucide-react";
import { Anime } from "../types";
import AnimeCard from "../components/AnimeCard";

type TabType = "trending" | "most_watched" | "top_rated" | "upcoming";

export default function Trending() {
  const [activeTab, setActiveTab] = useState<TabType>("trending");
  const [list, setList] = useState<Anime[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    let apiEndpoint = "/api/trending";
    
    if (activeTab === "top_rated") {
      apiEndpoint = "/api/anime/search?order_by=score&sort=desc&limit=24";
    } else if (activeTab === "most_watched") {
      apiEndpoint = "/api/anime/search?order_by=members&sort=desc&limit=24";
    } else if (activeTab === "upcoming") {
      apiEndpoint = "/api/anime/search?status=upcoming&order_by=popularity&sort=asc&limit=24";
    }

    fetch(apiEndpoint)
      .then((res) => res.json())
      .then((data) => {
        setList(data || []);
        setLoading(false);
      })
      .catch((e) => {
        console.error(e);
        setLoading(false);
      });
  }, [activeTab]);

  const tabs = [
    { id: "trending", label: "Trending Now", icon: Flame },
    { id: "most_watched", label: "Most Watched", icon: Zap },
    { id: "top_rated", label: "Top Rated", icon: Star },
    { id: "upcoming", label: "Upcoming Releases", icon: Calendar }
  ];

  return (
    <div className="pt-24 pb-20 space-y-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="font-display font-black text-2xl md:text-3xl text-white tracking-tight uppercase">
          Rankings & Trends
        </h1>
        <p className="text-xs text-gray-400">
          The absolute top ongoing series, fan-favorite ratings, and highly anticipated lineups.
        </p>
      </div>

      {/* Tabs list bar */}
      <div className="flex flex-wrap items-center gap-3 border-b border-white/5 pb-4">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabType)}
              className={`px-5 py-3 rounded-xl flex items-center gap-2 text-xs font-semibold uppercase tracking-wider transition-all border ${
                active
                  ? "bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-500/15"
                  : "bg-white/5 border-white/5 text-gray-400 hover:text-white hover:bg-white/10"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Grid List */}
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
        <div className="py-20 text-center space-y-3">
          <p className="text-gray-500 text-sm font-mono">No ongoing rankings fetched.</p>
        </div>
      )}
    </div>
  );
}
