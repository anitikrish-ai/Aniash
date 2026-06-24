/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Calendar, Clock, Star, Play, RefreshCw } from "lucide-react";

type DayType = "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";

export default function Schedules() {
  const navigate = useNavigate();
  const [activeDay, setActiveDay] = useState<DayType>("monday");
  const [schedule, setSchedule] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch("/api/schedule")
      .then((res) => res.json())
      .then((data) => {
        setSchedule(data);
        // Default to current weekday
        const weekdays: DayType[] = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
        const todayName = weekdays[new Date().getDay()];
        setActiveDay(todayName);
        setLoading(false);
      })
      .catch((e) => {
        console.error(e);
        setLoading(false);
      });
  }, []);

  const daysList: { id: DayType; label: string }[] = [
    { id: "monday", label: "Mon" },
    { id: "tuesday", label: "Tue" },
    { id: "wednesday", label: "Wed" },
    { id: "thursday", label: "Thu" },
    { id: "friday", label: "Fri" },
    { id: "saturday", label: "Sat" },
    { id: "sunday", label: "Sun" }
  ];

  const currentDayItems = schedule ? schedule[activeDay] || [] : [];

  return (
    <div className="pt-24 pb-20 space-y-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 animate-fadeIn">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="font-display font-black text-2xl md:text-3xl text-white tracking-tight uppercase flex items-center gap-2">
          <Calendar className="w-6 h-6 text-blue-400" />
          Weekly Airing Schedules
        </h1>
        <p className="text-xs text-gray-400">
          Sync directly with Japanese television schedules to discover broadcast schedules for ongoing series.
        </p>
      </div>

      {/* Weekday Selector Row */}
      <div className="flex glass-card p-1.5 overflow-x-auto scrollbar-none gap-1">
        {daysList.map((day) => {
          const active = activeDay === day.id;
          const isToday = day.id === ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"][new Date().getDay()];
          
          return (
            <button
              key={day.id}
              onClick={() => setActiveDay(day.id)}
              className={`flex-1 py-3 px-4 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all text-center min-w-[75px] flex flex-col items-center gap-1 ${
                active
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-500/10"
                  : "text-gray-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <span>{day.label}</span>
              {isToday && (
                <span className={`w-1.5 h-1.5 rounded-full ${active ? "bg-white" : "bg-blue-500"} animate-ping`} />
              )}
            </button>
          );
        })}
      </div>

      {/* Airing Schedule Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-white/[0.01] border border-white/5 animate-pulse" />
          ))}
        </div>
      ) : currentDayItems.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {currentDayItems.map((item: any, idx: number) => {
            const poster = item.images?.jpg?.image_url || "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=500&q=80";
            const title = item.title;
            const studio = item.studios?.[0]?.name || "Production Studio";
            const time = item.broadcast?.time || "Broadcast Time TBD";
            const score = item.score ? `★ ${item.score.toFixed(1)}` : "Rating N/A";

            return (
              <div
                key={`sched-${item.mal_id || idx}-${idx}`}
                onClick={(e) => {
                  const target = e.target as HTMLElement;
                  if (target.closest("a") || target.closest("button")) return;
                  navigate(`/watch?id=${item.mal_id}`);
                }}
                className="group p-4 bg-white/[0.01] hover:bg-white/[0.03] border border-white/5 hover:border-blue-500/20 rounded-2xl transition-all duration-300 flex gap-4 shadow-md hover:shadow-lg cursor-pointer"
              >
                <div className="w-16 h-24 rounded-lg overflow-hidden shrink-0 relative bg-black border border-white/5">
                  <img
                    src={poster}
                    alt={title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    referrerPolicy="no-referrer"
                  />
                </div>
                
                <div className="flex-grow flex flex-col justify-between py-1 min-w-0">
                  <div className="space-y-1">
                    <h3 className="font-display font-bold text-xs text-white group-hover:text-blue-400 truncate transition-colors">
                      {title}
                    </h3>
                    <span className="text-[10px] text-gray-500 font-mono block">
                      {studio}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[10px] font-mono border-t border-white/5 pt-2">
                    <span className="text-gray-400 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-blue-400" />
                      <span>{time} JST</span>
                    </span>
                    <span className="text-yellow-400 font-bold">{score}</span>
                  </div>
                </div>

                <div className="self-center shrink-0">
                  <Link
                    to={`/watch?id=${item.mal_id}`}
                    className="w-8 h-8 rounded-full bg-blue-600/10 group-hover:bg-blue-600 hover:scale-105 hover:text-white flex items-center justify-center text-blue-400 transition-all border border-blue-500/10"
                    title="Watch Release"
                  >
                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white/[0.01] border border-white/5 py-20 rounded-3xl text-center">
          <p className="text-gray-500 text-sm font-mono">No broadcasts scheduled for this day.</p>
        </div>
      )}

    </div>
  );
}
