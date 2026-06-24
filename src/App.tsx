/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

// Pages
import Home from "./pages/Home";
import Watch from "./pages/Watch";
import Trending from "./pages/Trending";
import Latest from "./pages/Latest";
import Search from "./pages/Search";
import Schedules from "./pages/Schedules";
import Random from "./pages/Random";
import AnimeList from "./pages/AnimeList";
import Account from "./pages/Account";
import Admin from "./pages/Admin";
import HostingGuide from "./pages/HostingGuide";

// Scroll Restoration helper
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}

function AppLayout() {
  useEffect(() => {
    // Initial theme setup to prevent layout flash
    const savedTheme = localStorage.getItem("animelok_theme") || "black";
    document.documentElement.className = `theme-${savedTheme}`;
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-theme-main text-theme-primary font-sans relative selection:bg-blue-600 selection:text-white transition-colors duration-400">
      {/* Glow ambient design backdrops */}
      <div className="fixed top-0 left-1/4 w-[600px] h-[600px] bg-blue-600/5 rounded-full blur-[150px] pointer-events-none z-0" />
      <div className="fixed bottom-0 right-1/4 w-[600px] h-[600px] bg-purple-600/5 rounded-full blur-[150px] pointer-events-none z-0" />

      {/* Global Navbar */}
      <Navbar />

      {/* Dynamic Content Main stage */}
      <main className="flex-grow z-10">
        <Routes>
          <Route path="/" element={<Navigate to="/home" replace />} />
          <Route path="/home" element={<Home />} />
          <Route path="/watch" element={<Watch />} />
          <Route path="/watch/:animeId/:episodeId?" element={<Watch />} />
          <Route path="/trending" element={<Trending />} />
          <Route path="/latest" element={<Latest />} />
          <Route path="/search" element={<Search />} />
          <Route path="/schedules" element={<Schedules />} />
          <Route path="/random" element={<Random />} />
          <Route path="/anime-list" element={<AnimeList />} />
          <Route path="/account" element={<Account />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/hosting-guide" element={<HostingGuide />} />
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
      </main>

      {/* Global compliance footer */}
      <Footer />
    </div>
  );
}

import { AuthProvider } from "./context/AuthContext";

export default function App() {
  return (
    <BrowserRouter basename="/app">
      <AuthProvider>
        <ScrollToTop />
        <AppLayout />
      </AuthProvider>
    </BrowserRouter>
  );
}
