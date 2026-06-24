/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, FormEvent } from "react";
import { Link } from "react-router-dom";
import { 
  User, Heart, Clock, ShieldCheck, HelpCircle, FileText, 
  ChevronDown, Check, Trash2, Eye, Mail, Lock, RefreshCw, KeyRound, Cloud
} from "lucide-react";
import { Anime, WatchHistoryItem } from "../types";
import AnimeCard from "../components/AnimeCard";

// Firebase Integration
import { auth, syncWatchHistory, saveWatchHistoryList } from "../firebase";
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut 
} from "firebase/auth";
import { useAuth } from "../context/AuthContext";

export default function Account() {
  const { user, loading: authLoading, isAdmin } = useAuth();
  
  const [username, setUsername] = useState("Guest Slayer");
  const [favorites, setFavorites] = useState<Anime[]>([]);
  const [history, setHistory] = useState<WatchHistoryItem[]>([]);
  
  // Accordion policy state
  const [openPolicy, setOpenPolicy] = useState<string | null>(null);

  // Authentication states
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [authError, setAuthError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  // Sync favorites on mount
  useEffect(() => {
    try {
      const getFavDetails = async () => {
        const accStored = localStorage.getItem("animelok_account");
        if (accStored) {
          const acc = JSON.parse(accStored);
          const favIds: number[] = acc.favorites || [];
          
          if (favIds.length > 0) {
            const res = await fetch("/api/trending");
            const data = await res.json();
            const matched = data.filter((item: Anime) => favIds.includes(item.mal_id));
            setFavorites(matched);
          } else {
            setFavorites([]);
          }
        }
      };
      getFavDetails();

      // Read initial watch history
      const storedHistory = localStorage.getItem("animelok_history");
      if (storedHistory) {
        setHistory(JSON.parse(storedHistory));
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  // Update history state whenever local storage changes or when user changes
  useEffect(() => {
    const handleSyncState = () => {
      try {
        const storedHistory = localStorage.getItem("animelok_history");
        if (storedHistory) {
          setHistory(JSON.parse(storedHistory));
        }
        
        const storedAcc = localStorage.getItem("animelok_account");
        if (storedAcc) {
          const acc = JSON.parse(storedAcc);
          if (acc.username) setUsername(acc.username);
        }
      } catch (err) {}
    };

    handleSyncState();
    window.addEventListener("storage", handleSyncState);
    const interval = setInterval(handleSyncState, 3000); // Polling sync

    return () => {
      window.removeEventListener("storage", handleSyncState);
      clearInterval(interval);
    };
  }, [user]);

  // Set the default display name when logged in
  useEffect(() => {
    if (user) {
      try {
        const storedAcc = localStorage.getItem("animelok_account");
        let localName = user.email ? user.email.split("@")[0] : "User";
        let existingFavs: number[] = [];

        if (storedAcc) {
          const acc = JSON.parse(storedAcc);
          if (acc.username) localName = acc.username;
          if (acc.favorites) existingFavs = acc.favorites;
        }

        setUsername(localName);
        
        // Save back synchronized account state to localStorage
        localStorage.setItem("animelok_account", JSON.stringify({
          username: localName,
          email: user.email,
          favorites: existingFavs
        }));
      } catch (e) {
        console.error(e);
      }
    } else {
      setUsername("Guest Slayer");
    }
  }, [user]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError("");
    
    if (!email.trim() || !password.trim()) {
      setAuthError("Please fill in all credentials.");
      return;
    }

    if (password.length < 6) {
      setAuthError("Password must be at least 6 characters.");
      return;
    }

    setActionLoading(true);
    try {
      if (isSignUp) {
        // Register using Firebase Auth
        const credentials = await createUserWithEmailAndPassword(auth, email.trim(), password);
        
        // Save display name locally
        const finalName = displayName.trim() || email.split("@")[0];
        
        let existingFavs: number[] = [];
        try {
          const stored = localStorage.getItem("animelok_account");
          if (stored) {
            existingFavs = JSON.parse(stored).favorites || [];
          }
        } catch (err) {}

        const acc = {
          username: finalName,
          email: credentials.user.email,
          favorites: existingFavs
        };
        localStorage.setItem("animelok_account", JSON.stringify(acc));
        setUsername(finalName);

        // Sync and initialize watch history
        await syncWatchHistory(credentials.user.uid);
        alert("Account created successfully!");
      } else {
        // Login using Firebase Auth
        const credentials = await signInWithEmailAndPassword(auth, email.trim(), password);
        
        const isUserAdmin = credentials.user.email?.toLowerCase() === "anitikrish@gmail.com";
        const finalName = isUserAdmin ? "Anitikrish" : credentials.user.email?.split("@")[0] || "User";
        
        let existingFavs: number[] = [];
        try {
          const stored = localStorage.getItem("animelok_account");
          if (stored) {
            existingFavs = JSON.parse(stored).favorites || [];
          }
        } catch (err) {}

        const acc = {
          username: finalName,
          email: credentials.user.email,
          favorites: existingFavs
        };
        localStorage.setItem("animelok_account", JSON.stringify(acc));
        setUsername(finalName);

        // Sync their watch history from Firestore
        await syncWatchHistory(credentials.user.uid);
        alert(isUserAdmin ? "Welcome back, Administrator!" : "Logged in successfully!");
      }
      
      // Reset forms
      setEmail("");
      setPassword("");
      setDisplayName("");
      window.dispatchEvent(new Event("storage"));
    } catch (err: any) {
      console.error(err);
      let msg = "An authentication error occurred.";
      if (err.code === "auth/operation-not-allowed") {
        msg = "auth/operation-not-allowed";
      } else if (err.code === "auth/user-not-found" || err.code === "auth/wrong-password" || err.code === "auth/invalid-credential") {
        msg = "Invalid email or password credentials.";
      } else if (err.code === "auth/email-already-in-use") {
        msg = "This email is already registered.";
      } else if (err.code === "auth/weak-password") {
        msg = "The password is too weak.";
      } else if (err.code === "auth/invalid-email") {
        msg = "Please enter a valid email address.";
      }
      setAuthError(msg);
    } finally {
      setActionLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      
      // Clean up sensitive localStorage keys, preserving favorites
      const stored = localStorage.getItem("animelok_account");
      let existingFavs: number[] = [];
      if (stored) {
        existingFavs = JSON.parse(stored).favorites || [];
      }
      
      localStorage.setItem("animelok_account", JSON.stringify({
        username: "Guest Slayer",
        favorites: existingFavs
      }));
      
      setUsername("Guest Slayer");
      alert("Logged out successfully.");
      window.dispatchEvent(new Event("storage"));
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateName = (e: FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;
    try {
      const stored = localStorage.getItem("animelok_account");
      const acc = stored ? JSON.parse(stored) : { favorites: [] };
      acc.username = username.trim();
      localStorage.setItem("animelok_account", JSON.stringify(acc));
      alert("Display name updated successfully!");
      window.dispatchEvent(new Event("storage"));
    } catch (err) {
      console.error(err);
    }
  };

  const handleClearHistory = async () => {
    localStorage.removeItem("animelok_history");
    setHistory([]);
    if (user) {
      await saveWatchHistoryList(user.uid, []);
    }
    alert("Streaming watch history cleared!");
    window.dispatchEvent(new Event("storage"));
  };

  const policySections = [
    {
      id: "dmca",
      title: "DMCA Compliance Policy",
      icon: ShieldCheck,
      content: "Animelok does not host, upload, or index any digital video files. All streams on our index directory are embedded from publicly available, third-party filesharing servers. Under Title II of the Digital Millennium Copyright Act, we operate strictly as a directory service linking to external hosts. Please address all takedown queries directly to the server providers hosting the underlying video files."
    },
    {
      id: "privacy",
      title: "Privacy Policy",
      icon: HelpCircle,
      content: "Your privacy is fully protected under our design paradigm. In Guest Mode, all watchlists, continuous progress records, and system settings are stored locally inside your browser's LocalStorage memory. We do not track, share, or store any personal credentials on external analytical servers."
    },
    {
      id: "tos",
      title: "Terms of Service",
      icon: FileText,
      content: "By navigating and interacting with our directory indexing service, you acknowledge that all visual media content remains the exclusive copyright properties of their respective production studios, broadcast networks, and original creators. Animelok serves purely as an accessibility index interface."
    }
  ];

  if (authLoading) {
    return (
      <div className="pt-32 pb-20 flex flex-col items-center justify-center min-h-[50vh] space-y-4">
        <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
        <p className="text-xs text-gray-400 font-mono">Loading account dashboard...</p>
      </div>
    );
  }

  return (
    <div className="pt-24 pb-20 space-y-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      
      {/* Profile Header or Login Card Block */}
      {user ? (
        <div className="glass-card p-6 md:p-8 rounded-3xl flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden group">
          <div className="absolute top-1/2 left-0 -translate-y-1/2 w-48 h-48 bg-blue-500/5 rounded-full blur-[80px] pointer-events-none" />

          <div className="flex flex-col md:flex-row items-center gap-5 z-10 w-full md:w-auto">
            <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-blue-600 via-indigo-500 to-purple-600 flex items-center justify-center font-display font-black text-white text-xl uppercase shadow-xl shadow-blue-500/10">
              {username ? username[0] : "U"}
            </div>
            <div className="space-y-1 text-center md:text-left">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase tracking-wider ${
                  isAdmin ? "bg-red-500/10 text-red-400 border border-red-500/20" : "bg-purple-500/10 text-purple-400 border border-purple-500/20"
                }`}>
                  {isAdmin ? "Administrator Access Enabled" : "Premium Member Account"}
                </span>
              </div>
              <h2 className="font-display font-bold text-lg md:text-xl text-white tracking-tight">
                {username}
              </h2>
              <p className="text-[10px] text-gray-500 font-mono">
                Linked Email: {user.email} (Sessions Secured via Firebase Auth)
              </p>
            </div>
          </div>

          {/* Action Forms */}
          <div className="z-10 w-full md:w-auto flex flex-col sm:flex-row items-center gap-3">
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full">
              <Link
                to="/hosting-guide"
                className="w-full sm:w-auto px-5 py-2.5 bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 border border-blue-500/20 font-bold text-xs rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
              >
                <Cloud className="w-4 h-4 text-blue-400" />
                <span>Hosting &amp; Deployment Guide</span>
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-red-500/20 transition-all flex items-center justify-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Enter Admin Panel</span>
                </Link>
              )}
              <div className="flex gap-2 w-full sm:w-auto">
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="px-4 py-2 rounded-xl text-xs bg-white/5 border border-white/5 focus:outline-none focus:border-blue-500/50 text-gray-200 flex-grow"
                  placeholder="Edit Display Name..."
                />
                <button
                  onClick={handleUpdateName}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-xl transition-all shrink-0"
                >
                  Save
                </button>
              </div>
              <button
                onClick={handleLogout}
                className="w-full sm:w-auto px-4 py-2 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white font-semibold text-xs rounded-xl border border-white/5 transition-all text-center"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="max-w-md mx-auto glass-card rounded-3xl overflow-hidden relative border border-white/10 p-6 sm:p-8 space-y-6">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/10 rounded-full blur-[50px] pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-purple-600/10 rounded-full blur-[50px] pointer-events-none" />

          {/* Tab Selection */}
          <div className="flex border-b border-white/10">
            <button
              onClick={() => { setIsSignUp(false); setAuthError(""); }}
              className={`flex-1 pb-3 text-center text-xs font-semibold border-b-2 transition-colors ${
                !isSignUp 
                  ? "border-blue-500 text-blue-400" 
                  : "border-transparent text-gray-400 hover:text-white"
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setIsSignUp(true); setAuthError(""); }}
              className={`flex-1 pb-3 text-center text-xs font-semibold border-b-2 transition-colors ${
                isSignUp 
                  ? "border-blue-500 text-blue-400" 
                  : "border-transparent text-gray-400 hover:text-white"
              }`}
            >
              Create Account
            </button>
          </div>

          <div className="text-center space-y-1">
            <h2 className="font-display font-bold text-lg text-white">
              {isSignUp ? "Join Animelok" : "Welcome Back"}
            </h2>
            <p className="text-[10px] text-gray-400 font-mono">
              {isSignUp ? "Register to synchronize your watch history." : "Sign in to resume and access premium capabilities."}
            </p>
          </div>

          {authError && (
            authError === "auth/operation-not-allowed" ? (
              <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl text-[11px] text-amber-300 font-mono space-y-2.5">
                <p className="font-bold uppercase tracking-wider text-amber-400">⚠️ Email/Password Provider Disabled</p>
                <p className="leading-relaxed text-gray-300">
                  The Email/Password sign-in provider is not enabled in your Firebase project. To enable logins and account creation:
                </p>
                <ol className="list-decimal list-inside space-y-1.5 pl-1 text-[10px] text-gray-300">
                  <li>
                    Open your <a href={`https://console.firebase.google.com/project/${auth.app.options.projectId || "remixed-project-id"}/authentication/providers`} target="_blank" rel="noopener noreferrer" className="underline text-blue-400 hover:text-blue-300 font-bold">Firebase Auth Console</a>
                  </li>
                  <li>Click <strong>"Add new provider"</strong></li>
                  <li>Select <strong>"Email/Password"</strong></li>
                  <li>Toggle <strong>"Enable"</strong> and click <strong>"Save"</strong></li>
                </ol>
                <p className="text-[10px] text-gray-400 mt-1">
                  Once enabled, refresh this page and try again!
                </p>
              </div>
            ) : (
              <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-[10px] text-red-400 font-mono">
                {authError}
              </div>
            )
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {isSignUp && (
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono text-gray-400 uppercase font-semibold">Display Name</label>
                <div className="relative">
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full px-4 py-2.5 pl-10 bg-white/5 border border-white/5 focus:outline-none focus:border-blue-500/50 rounded-xl text-xs text-gray-200"
                    placeholder="E.g. Jaden"
                  />
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[10px] font-mono text-gray-400 uppercase font-semibold">Email Address</label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2.5 pl-10 bg-white/5 border border-white/5 focus:outline-none focus:border-blue-500/50 rounded-xl text-xs text-gray-200"
                  placeholder="name@example.com"
                  required
                />
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-mono text-gray-400 uppercase font-semibold">Password</label>
              <div className="relative">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-2.5 pl-10 bg-white/5 border border-white/5 focus:outline-none focus:border-blue-500/50 rounded-xl text-xs text-gray-200"
                  placeholder="••••••••"
                  required
                />
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              </div>
            </div>

            <button
              type="submit"
              disabled={actionLoading}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl transition-all shadow-lg shadow-blue-500/10 flex items-center justify-center gap-2"
            >
              {actionLoading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : isSignUp ? (
                <span>Register Account</span>
              ) : (
                <span>Sign In Securely</span>
              )}
            </button>
          </form>

          <div className="border-t border-white/5 pt-4 text-center">
            <span className="text-[9px] text-gray-500 font-mono flex items-center justify-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-blue-500" />
              <span>Identity protected by Firebase Authentication</span>
            </span>
          </div>
        </div>
      )}

      {/* Main Account Area: History vs Saved favorites */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-8">
        
        {/* Left Saved Favorites column (60%) */}
        <div className="lg:col-span-6 space-y-6">
          <h3 className="font-display font-bold text-lg text-white tracking-tight flex items-center gap-2">
            <Heart className="w-5 h-5 text-rose-500 fill-current" />
            My Curated Library ({favorites.length})
          </h3>

          {favorites.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
              {favorites.map((anime) => (
                <div key={anime.mal_id}>
                  <AnimeCard anime={anime} />
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white/[0.01] border border-white/5 p-12 rounded-3xl text-center space-y-2">
              <p className="text-xs text-gray-500 font-mono">Your library is currently empty.</p>
              <p className="text-[10px] text-gray-600">Click the bookmark heart icon on any anime card to save it here.</p>
            </div>
          )}
        </div>

        {/* Right Recent Watch History column (40%) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-lg text-white tracking-tight flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-400" />
              Watch History ({history.length})
            </h3>
            {history.length > 0 && (
              <button
                onClick={handleClearHistory}
                className="text-xs text-rose-400 hover:text-rose-300 transition-colors font-mono flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear History</span>
              </button>
            )}
          </div>

          {history.length > 0 ? (
            <div className="space-y-3 max-h-[480px] overflow-y-auto scrollbar-thin pr-2">
              {history.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 glass-card hover:bg-white/[0.05] border border-white/5 rounded-xl flex items-center gap-3.5 transition-all"
                >
                  <img
                    src={item.poster}
                    alt={item.title}
                    className="w-10 h-14 rounded object-cover shrink-0 bg-black"
                    referrerPolicy="no-referrer"
                  />
                  <div className="min-w-0 flex-grow py-0.5 flex flex-col justify-between">
                    <div>
                      <h4 className="font-semibold text-xs text-white truncate hover:text-blue-400 transition-colors">
                        <Link to={`/watch?id=${item.animeId}&ep=${item.episodeNumber}`}>
                          {item.title}
                        </Link>
                      </h4>
                      <span className="text-[10px] text-purple-400 font-mono block mt-1">
                        Episode {item.episodeNumber}
                      </span>
                    </div>
                    <span className="text-[9px] text-gray-500 font-mono mt-1">
                      {new Date(item.watchedAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white/[0.01] border border-white/5 p-12 rounded-3xl text-center">
              <p className="text-xs text-gray-500 font-mono">No watch logs saved.</p>
            </div>
          )}
        </div>

      </div>

      {/* Accordion Policy Section */}
      <div className="space-y-4 pt-10 border-t border-white/5">
        <h3 className="font-display font-bold text-lg text-white tracking-tight uppercase">
          Policies & Compliance
        </h3>
        <div className="space-y-3">
          {policySections.map((sec) => {
            const Icon = sec.icon;
            const isOpen = openPolicy === sec.id;
            
            return (
              <div
                key={sec.id}
                className="glass-card rounded-2xl overflow-hidden transition-all duration-300"
              >
                <button
                  onClick={() => setOpenPolicy(isOpen ? null : sec.id)}
                  className="w-full p-4 flex items-center justify-between text-left hover:bg-white/[0.02] transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-4 h-4 text-blue-400 shrink-0" />
                    <span className="font-display font-semibold text-xs md:text-sm text-gray-200">{sec.title}</span>
                  </div>
                  <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                </button>
                {isOpen && (
                  <div className="p-4 pt-0 border-t border-white/5 text-xs text-gray-400 leading-relaxed font-mono">
                    {sec.content}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}
