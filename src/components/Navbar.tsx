/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Search, Heart, User, Sparkles, Menu, X, Bell, Compass, Calendar, Zap, Shield } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, isAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [favoritesCount, setFavoritesCount] = useState(0);

  // Monitor scroll state for styling
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Update favorites count on mount and storage events
  useEffect(() => {
    const updateFavs = () => {
      try {
        const stored = localStorage.getItem("animelok_account");
        if (stored) {
          const acc = JSON.parse(stored);
          setFavoritesCount(acc.favorites?.length || 0);
        } else {
          setFavoritesCount(0);
        }
      } catch (e) {
        console.error("Error loading account for navbar count", e);
      }
    };
    updateFavs();
    window.addEventListener("storage", updateFavs);
    // Poll occasionally to keep dynamic state in-sync
    const interval = setInterval(updateFavs, 3000);
    return () => {
      window.removeEventListener("storage", updateFavs);
      clearInterval(interval);
    };
  }, []);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/app/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setIsMobileMenuOpen(false);
    }
  };

  const getAccountInfo = () => {
    if (!user) return { name: "Guest", initial: "G" };
    try {
      const stored = localStorage.getItem("animelok_account");
      if (stored) {
        const acc = JSON.parse(stored);
        if (acc.username) {
          return { name: acc.username, initial: acc.username[0].toUpperCase() };
        }
      }
    } catch (e) {}
    const name = user.email ? user.email.split("@")[0] : "User";
    return { name, initial: name[0].toUpperCase() };
  };

  const { name: accountName, initial: accountInitial } = getAccountInfo();

  const menuLinks = [
    { path: "/home", label: "Home", icon: Compass },
    { path: "/trending", label: "Trending", icon: Zap },
    { path: "/anime-list", label: "Anime List", icon: Sparkles },
    { path: "/latest", label: "Latest", icon: Bell },
    { path: "/schedules", label: "Schedules", icon: Calendar },
    { path: "/random", label: "Surprise Me", icon: Sparkles },
  ];

  if (isAdmin) {
    menuLinks.push({ path: "/admin", label: "Admin Panel", icon: Shield });
  }

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav
      id="app-navbar"
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? "glass-panel py-3 shadow-xl shadow-black/30"
          : "bg-transparent py-5"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link to="/home" className="flex items-center gap-2 group shrink-0">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-blue-600 to-purple-600 flex items-center justify-center font-display font-extrabold text-white text-lg shadow-lg shadow-blue-500/15 group-hover:scale-105 transition-transform duration-300">
            A
          </div>
          <span className="font-display font-bold text-lg tracking-tight text-white group-hover:text-blue-400 transition-colors duration-300">
            Animelok
          </span>
        </Link>

        {/* Desktop Links */}
        <div className="hidden lg:flex items-center gap-1 xl:gap-2">
          {menuLinks.map((link) => {
            const IconComponent = link.icon;
            const active = isActive(link.path);
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`relative px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 flex items-center gap-1.5 hover:text-white ${
                  active
                    ? "text-blue-400 bg-blue-500/5 border border-blue-500/10 shadow-lg shadow-blue-500/5"
                    : "text-gray-400 hover:bg-white/5"
                }`}
              >
                <IconComponent className="w-4 h-4" />
                <span>{link.label}</span>
                {active && (
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-[2px] rounded-full bg-blue-400" />
                )}
              </Link>
            );
          })}
        </div>

        {/* Desktop Quick Search & Actions */}
        <div className="hidden md:flex items-center gap-4 shrink-0">
          <form onSubmit={handleSearchSubmit} className="relative">
            <input
              type="text"
              placeholder="Quick search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-48 lg:w-64 px-4 py-1.5 pl-10 rounded-full text-xs font-medium text-gray-200 bg-white/5 hover:bg-white/10 focus:bg-white/10 focus:outline-none focus:ring-1 focus:ring-blue-500/50 border border-white/5 focus:border-blue-500/30 transition-all duration-300"
            />
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
          </form>

          {/* Favorites List Icon Link */}
          <Link
            to="/account"
            className="relative p-2 text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg border border-white/5 transition-colors duration-200"
            title="My Library"
          >
            <Heart className="w-4 h-4 text-rose-400" />
            {favoritesCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-rose-600 text-[10px] font-bold rounded-full flex items-center justify-center text-white ring-2 ring-[#020205]">
                {favoritesCount}
              </span>
            )}
          </Link>

          {/* Account Icon Link */}
          <Link
            to="/account"
            className="flex items-center gap-2 p-1.5 pr-3 rounded-full text-xs font-medium bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/10 transition-all duration-200"
          >
            <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-500 flex items-center justify-center text-[10px] font-bold text-white uppercase">
              {accountInitial}
            </div>
            <span className="text-gray-300 max-w-[120px] truncate">{accountName}</span>
          </Link>
        </div>

        {/* Mobile Navbar Buttons */}
        <div className="flex lg:hidden items-center gap-2">
          <Link
            to="/search"
            className="p-2 text-gray-400 hover:text-white bg-white/5 rounded-lg border border-white/5"
          >
            <Search className="w-4 h-4" />
          </Link>
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-2 text-gray-400 hover:text-white bg-white/5 rounded-lg border border-white/5"
            id="mobile-nav-toggle"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {isMobileMenuOpen && (
        <div className="fixed inset-x-0 top-[60px] p-4 glass-panel z-40 lg:hidden shadow-2xl flex flex-col gap-3 animate-fadeIn">
          {menuLinks.map((link) => {
            const IconComponent = link.icon;
            const active = isActive(link.path);
            return (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setIsMobileMenuOpen(false)}
                className={`px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 flex items-center gap-3 ${
                  active
                    ? "text-blue-400 bg-blue-500/10 border border-blue-500/15"
                    : "text-gray-300 hover:bg-white/5"
                }`}
              >
                <IconComponent className="w-4 h-4" />
                <span>{link.label}</span>
              </Link>
            );
          })}

          <div className="border-t border-white/5 my-2 pt-3 flex items-center justify-between px-2">
            <Link
              to="/account"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2 text-gray-300 hover:text-white"
            >
              <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-500 flex items-center justify-center text-xs text-white font-bold">
                {accountInitial}
              </div>
              <span className="text-xs truncate max-w-[150px]">{accountName}</span>
            </Link>
            <Link
              to="/account"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-1.5 text-xs text-rose-400 font-medium"
            >
              <Heart className="w-3.5 h-3.5 text-rose-500" />
              <span>Library ({favoritesCount})</span>
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}
