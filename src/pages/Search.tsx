/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { Search as SearchIcon, Filter, X, SlidersHorizontal, Grid, Star, RefreshCw } from "lucide-react";
import { Anime } from "../types";
import AnimeCard from "../components/AnimeCard";

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const qParam = searchParams.get("q") || "";
  const genreParam = searchParams.get("genres") || "";

  // Query state
  const [query, setQuery] = useState(qParam);
  const [selectedGenre, setSelectedGenre] = useState(genreParam);
  const [selectedYear, setSelectedYear] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [selectedType, setSelectedType] = useState("");
  const [selectedRating, setSelectedRating] = useState("");
  const [orderBy, setOrderBy] = useState("");

  // UI state
  const [showFilters, setShowFilters] = useState(false);
  const [results, setResults] = useState<Anime[]>([]);
  const [loading, setLoading] = useState(true);

  // Constants
  const genres = [
    { id: "1", name: "Action" },
    { id: "2", name: "Adventure" },
    { id: "4", name: "Comedy" },
    { id: "8", name: "Drama" },
    { id: "10", name: "Fantasy" },
    { id: "22", name: "Romance" },
    { id: "24", name: "Sci-Fi" },
    { id: "37", name: "Supernatural" },
    { id: "40", name: "Psychological" },
    { id: "41", name: "Thriller" }
  ];

  const years = ["2026", "2025", "2024", "2023", "2022", "2021", "2020", "2019", "2018", "2015", "2010"];
  const statuses = [
    { value: "airing", label: "Airing" },
    { value: "complete", label: "Finished Airing" },
    { value: "upcoming", label: "Upcoming" }
  ];
  const formats = [
    { value: "tv", label: "TV Series" },
    { value: "movie", label: "Movie" },
    { value: "ova", label: "OVA" },
    { value: "ona", label: "ONA" },
    { value: "special", label: "Special" }
  ];
  const ratings = [
    { value: "g", label: "G - All Ages" },
    { value: "pg", label: "PG - Children" },
    { value: "pg13", label: "PG-13 - Teens" },
    { value: "r17", label: "R - 17+ (Violence)" }
  ];

  // Perform search
  useEffect(() => {
    setLoading(true);
    let apiEndpoint = `/api/anime/search?q=${encodeURIComponent(query)}`;
    
    if (selectedGenre) apiEndpoint += `&genres=${selectedGenre}`;
    if (selectedYear) apiEndpoint += `&year=${selectedYear}`;
    if (selectedStatus) apiEndpoint += `&status=${selectedStatus}`;
    if (selectedType) apiEndpoint += `&type=${selectedType}`;
    if (selectedRating) apiEndpoint += `&rating=${selectedRating}`;
    if (orderBy) {
      apiEndpoint += `&order_by=${orderBy}&sort=desc`;
    }

    fetch(apiEndpoint)
      .then((res) => res.json())
      .then((data) => {
        setResults(data || []);
        setLoading(false);
      })
      .catch((e) => {
        console.error(e);
        setLoading(false);
      });
  }, [query, selectedGenre, selectedYear, selectedStatus, selectedType, selectedRating, orderBy]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSearchParams({ q: query, genres: selectedGenre });
  };

  const handleClearFilters = () => {
    setSelectedGenre("");
    setSelectedYear("");
    setSelectedStatus("");
    setSelectedType("");
    setSelectedRating("");
    setOrderBy("");
    setQuery("");
    setSearchParams({});
  };

  return (
    <div className="pt-24 pb-20 space-y-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 animate-fadeIn">
      {/* Search Header Form */}
      <div className="glass-card p-6 md:p-8 rounded-3xl space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-grow">
            <input
              type="text"
              placeholder="Search anime title, synopsis, character name..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full px-5 py-3.5 pl-12 rounded-xl text-sm bg-white/5 border border-white/5 focus:border-blue-500/30 focus:outline-none focus:ring-1 focus:ring-blue-500/50 text-gray-200 transition-all"
            />
            <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              className={`px-5 py-3.5 rounded-xl border flex items-center gap-2 text-xs font-semibold uppercase tracking-wider transition-colors ${
                showFilters || selectedGenre || selectedYear || selectedStatus || selectedType
                  ? "bg-blue-600/15 border-blue-500/40 text-blue-400 hover:bg-blue-600/25"
                  : "bg-white/5 border-white/5 text-gray-300 hover:bg-white/10"
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filters</span>
            </button>
            <button
              type="submit"
              className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white text-xs font-semibold uppercase tracking-wider shadow-lg shadow-blue-500/20 active:scale-98 transition-all"
            >
              Search
            </button>
          </div>
        </form>

        {/* Filter Drawer Component */}
        {showFilters && (
          <div className="pt-6 border-t border-white/5 grid grid-cols-2 md:grid-cols-5 gap-4 text-xs animate-slideDown">
            {/* Genre filter */}
            <div className="space-y-1.5">
              <span className="text-gray-500 block font-mono font-bold uppercase tracking-wider text-[10px]">Genre</span>
              <select
                value={selectedGenre}
                onChange={(e) => setSelectedGenre(e.target.value)}
                className="w-full bg-[#020205] border border-white/10 rounded-lg p-2.5 text-gray-300 focus:outline-none focus:border-blue-500/50"
              >
                <option value="">All Genres</option>
                {genres.map((g) => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
            </div>

            {/* Year filter */}
            <div className="space-y-1.5">
              <span className="text-gray-500 block font-mono font-bold uppercase tracking-wider text-[10px]">Release Year</span>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="w-full bg-[#020205] border border-white/10 rounded-lg p-2.5 text-gray-300 focus:outline-none focus:border-blue-500/50"
              >
                <option value="">All Years</option>
                {years.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>

            {/* Status filter */}
            <div className="space-y-1.5">
              <span className="text-gray-500 block font-mono font-bold uppercase tracking-wider text-[10px]">Airing Status</span>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full bg-[#020205] border border-white/10 rounded-lg p-2.5 text-gray-300 focus:outline-none focus:border-blue-500/50"
              >
                <option value="">All Statuses</option>
                {statuses.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>

            {/* Format Type */}
            <div className="space-y-1.5">
              <span className="text-gray-500 block font-mono font-bold uppercase tracking-wider text-[10px]">Format</span>
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="w-full bg-[#020205] border border-white/10 rounded-lg p-2.5 text-gray-300 focus:outline-none focus:border-blue-500/50"
              >
                <option value="">All Formats</option>
                {formats.map((f) => (
                  <option key={f.value} value={f.value}>{f.label}</option>
                ))}
              </select>
            </div>

            {/* Rating Filter */}
            <div className="space-y-1.5">
              <span className="text-gray-500 block font-mono font-bold uppercase tracking-wider text-[10px]">Sorting Order</span>
              <select
                value={orderBy}
                onChange={(e) => setOrderBy(e.target.value)}
                className="w-full bg-[#020205] border border-white/10 rounded-lg p-2.5 text-gray-300 focus:outline-none focus:border-blue-500/50"
              >
                <option value="">Relevance</option>
                <option value="score">Top Rated</option>
                <option value="popularity">Most Popular</option>
                <option value="id">Latest Added</option>
              </select>
            </div>

            {/* Clear All Button */}
            <div className="col-span-2 md:col-span-5 flex justify-end pt-2">
              <button
                type="button"
                onClick={handleClearFilters}
                className="px-4 py-2 text-xs font-semibold text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 rounded-lg transition-colors flex items-center gap-1.5"
              >
                <X className="w-3.5 h-3.5" />
                <span>Reset Filters</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Results Title Area */}
      <div className="flex items-center justify-between">
        <h3 className="font-display font-bold text-base text-gray-300 flex items-center gap-2">
          <Grid className="w-4 h-4 text-blue-400" />
          <span>Search Results ({results.length})</span>
        </h3>
      </div>

      {/* Loading Skeletons vs Results lists */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-6">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] rounded-xl bg-white/[0.01] border border-white/5 animate-pulse" />
          ))}
        </div>
      ) : results.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-6">
          {results.map((anime, idx) => (
            <div key={`${anime.mal_id}-${idx}`}>
              <AnimeCard anime={anime} />
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white/[0.01] border border-white/5 py-20 rounded-3xl text-center space-y-3">
          <div className="text-gray-500 text-sm font-mono">No matching records found.</div>
          <p className="text-xs text-gray-600 max-w-sm mx-auto leading-relaxed">
            Try looking up with different keywords or clearing active bento filters in the dashboard.
          </p>
        </div>
      )}

    </div>
  );
}
