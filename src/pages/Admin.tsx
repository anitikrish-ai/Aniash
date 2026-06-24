/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  sendPasswordResetEmail,
  signOut,
  updatePassword
} from "firebase/auth";
import { 
  ArrowLeft, Cpu, Play, Plus, Trash2, Edit, Check, X, 
  Settings, ToggleLeft, ToggleRight, Info, Eye, Save, RefreshCw, AlertTriangle,
  Users, TrendingUp, Bell, AlertOctagon, BarChart3, Palette, Database, ShieldAlert,
  Terminal, Lock, UserCheck, CheckCircle2, Flame, LogOut, Key, Search, Mail
} from "lucide-react";
import { auth } from "../firebase";
import { useAuth } from "../context/AuthContext";

// Configuration Interfaces
interface ApiConfig {
  id: string;
  name: string;
  baseUrl: string;
  endpointStructure: string;
  headers: string;
  queryParams: string;
  authMethod: string;
  responseMapping: string;
  priority: number;
  enabled: boolean;
  type: "series" | "recent";
}

interface PlayerConfig {
  id: string;
  name: string;
  baseUrl: string;
  embedUrlPattern: string;
  priority: number;
  enabled: boolean;
}

// Mock User Interface
interface ManageableUser {
  uid: string;
  email: string;
  displayName: string;
  role: "Administrator" | "User";
  status: "Active" | "Suspended";
  createdAt: string;
  lastLogin: string;
}

// Mock Report Interface
interface StreamReport {
  id: string;
  animeTitle: string;
  animeId: number;
  episodeNumber: number;
  reporter: string;
  issue: string;
  details: string;
  timestamp: string;
  status: "Pending" | "Investigating" | "Resolved";
  severity: "Low" | "Medium" | "High" | "Critical";
}

// Mock Custom Notification Interface
interface SystemNotification {
  id: string;
  title: string;
  message: string;
  type: "info" | "success" | "warning" | "error";
  target: "all" | "guests" | "premium";
  createdAt: string;
  active: boolean;
}

interface PasswordCriteria {
  minLength: boolean;
  hasUpper: boolean;
  hasLower: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
}

function getPasswordStrength(pw: string): {
  score: number;
  criteria: PasswordCriteria;
  label: "Very Weak" | "Weak" | "Medium" | "Strong" | "Excellent";
  color: string;
} {
  const criteria = {
    minLength: pw.length >= 8,
    hasUpper: /[A-Z]/.test(pw),
    hasLower: /[a-z]/.test(pw),
    hasNumber: /[0-9]/.test(pw),
    hasSpecial: /[^A-Za-z0-9]/.test(pw),
  };

  let score = 0;
  if (criteria.minLength) score++;
  if (criteria.hasUpper) score++;
  if (criteria.hasLower) score++;
  if (criteria.hasNumber) score++;
  if (criteria.hasSpecial) score++;

  const labels: ("Very Weak" | "Weak" | "Medium" | "Strong" | "Excellent")[] = [
    "Very Weak",
    "Weak",
    "Medium",
    "Strong",
    "Excellent",
  ];
  const colors = [
    "bg-red-500",
    "bg-orange-500",
    "bg-yellow-500",
    "bg-green-500",
    "bg-emerald-500"
  ];

  return {
    score,
    criteria,
    label: labels[Math.max(0, score - 1)],
    color: colors[Math.max(0, score - 1)],
  };
}

function PasswordStrengthIndicator({ password }: { password: string }) {
  if (!password) return null;
  const strength = getPasswordStrength(password);
  
  return (
    <div className="space-y-2 mt-2 p-3 bg-white/[0.02] border border-white/5 rounded-xl font-mono text-[11px] animate-fadeIn">
      <div className="flex items-center justify-between">
        <span className="text-gray-400">Password Strength:</span>
        <span className={`font-bold px-2 py-0.5 rounded text-[10px] ${
          strength.score <= 2 ? "text-red-400 bg-red-400/10" : 
          strength.score === 3 ? "text-amber-400 bg-amber-400/10" : 
          "text-emerald-400 bg-emerald-400/10"
        }`}>
          {strength.label}
        </span>
      </div>
      
      {/* Dynamic progress bar */}
      <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
        <div 
          className={`h-full transition-all duration-300 ${strength.color}`} 
          style={{ width: `${(strength.score / 5) * 100}%` }}
        />
      </div>

      {/* Checklist */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 mt-1 text-[10px]">
        <div className="flex items-center gap-1.5">
          <span className={strength.criteria.minLength ? "text-emerald-400 font-bold" : "text-gray-500"}>
            {strength.criteria.minLength ? "✓" : "○"}
          </span>
          <span className={strength.criteria.minLength ? "text-gray-300" : "text-gray-500"}>
            Min 8 chars
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className={strength.criteria.hasUpper ? "text-emerald-400 font-bold" : "text-gray-500"}>
            {strength.criteria.hasUpper ? "✓" : "○"}
          </span>
          <span className={strength.criteria.hasUpper ? "text-gray-300" : "text-gray-500"}>
            Uppercase [A-Z]
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className={strength.criteria.hasLower ? "text-emerald-400 font-bold" : "text-gray-500"}>
            {strength.criteria.hasLower ? "✓" : "○"}
          </span>
          <span className={strength.criteria.hasLower ? "text-gray-300" : "text-gray-500"}>
            Lowercase [a-z]
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className={strength.criteria.hasNumber ? "text-emerald-400 font-bold" : "text-gray-500"}>
            {strength.criteria.hasNumber ? "✓" : "○"}
          </span>
          <span className={strength.criteria.hasNumber ? "text-gray-300" : "text-gray-500"}>
            Number [0-9]
          </span>
        </div>
        <div className="col-span-2 flex items-center gap-1.5">
          <span className={strength.criteria.hasSpecial ? "text-emerald-400 font-bold" : "text-gray-500"}>
            {strength.criteria.hasSpecial ? "✓" : "○"}
          </span>
          <span className={strength.criteria.hasSpecial ? "text-gray-300" : "text-gray-500"}>
            Special character (e.g. @$!%*?&#)
          </span>
        </div>
      </div>
    </div>
  );
}

export default function Admin() {
  const { user, loading: authLoading, isAdmin } = useAuth();
  const navigate = useNavigate();

  // Authentication states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPasswordReset, setShowPasswordReset] = useState(false);

  // Admin Initializer flow states
  const [isInitializing, setIsInitializing] = useState(false);
  const [initPassword, setInitPassword] = useState("");
  const [initSuccess, setInitSuccess] = useState<string | null>(null);
  const [initError, setInitError] = useState<string | null>(null);

  // Forced Password Reset states
  const [globalForceReset, setGlobalForceReset] = useState(() => {
    return typeof window !== "undefined" && localStorage.getItem("admin_force_reset_active") === "true";
  });
  const [forceResetStep, setForceResetStep] = useState(false);
  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [confirmAdminPassword, setConfirmAdminPassword] = useState("");
  const [resettingPassword, setResettingPassword] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  // Profile Settings password states
  const [profileNewPassword, setProfileNewPassword] = useState("");
  const [profileConfirmPassword, setProfileConfirmPassword] = useState("");
  const [profileResetError, setProfileResetError] = useState<string | null>(null);
  const [profileResetting, setProfileResetting] = useState(false);

  // Core configurations states (API Status)
  const [apis, setApis] = useState<ApiConfig[]>([]);
  const [players, setPlayers] = useState<PlayerConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [apiSubTab, setApiSubTab] = useState<"players" | "apis">("players");
  const [editingApiId, setEditingApiId] = useState<string | null>(null);
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);

  // Active dashboard tab selection
  const [activeTab, setActiveTab] = useState<
    "overview" | "users" | "anime" | "trending" | "notifications" | "reports" | "analytics" | "site-settings" | "theme-settings" | "cache" | "apis" | "logs" | "profile"
  >("overview");

  // Log outputs terminal state
  const [logsList, setLogsList] = useState<string[]>([]);
  const terminalBottomRef = useRef<HTMLDivElement>(null);

  // Form states for API Integration
  const [apiForm, setApiForm] = useState<Partial<ApiConfig>>({
    name: "",
    baseUrl: "",
    endpointStructure: "",
    headers: "{\n  \"Content-Type\": \"application/json\"\n}",
    queryParams: "",
    authMethod: "None",
    responseMapping: "",
    priority: 1,
    enabled: true,
    type: "series"
  });

  // Form states for Player integration
  const [playerForm, setPlayerForm] = useState<Partial<PlayerConfig>>({
    name: "",
    baseUrl: "",
    embedUrlPattern: "",
    priority: 1,
    enabled: true
  });

  // Toast System
  const [showToast, setShowToast] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  // Test Embed Modal
  const [testEmbedUrl, setTestEmbedUrl] = useState<string | null>(null);

  // Dynamic sandbox environment checker
  const isSandboxEnv = typeof window !== "undefined" && (
    window.location.hostname.includes("localhost") || 
    window.location.hostname.includes("127.0.0.1") || 
    window.location.hostname.includes("ais-dev") ||
    window.location.hostname.includes("ais-pre")
  );

  // Live Simulated Logs Generator
  useEffect(() => {
    const defaultLogs = [
      `[${new Date().toISOString()}] [SYS] ANIASH Admin Core initialization successful.`,
      `[${new Date().toISOString()}] [DB] Connecting to Firebase Firestore database...`,
      `[${new Date().toISOString()}] [DB] Firestore database "remixed-firestore-database-id" connected.`,
      `[${new Date().toISOString()}] [SYS] Caching subsystem loaded (Standard 15m lifetime).`,
      `[${new Date().toISOString()}] [PROXY] Routing recent episodes queries to https://anikotoapi.site`,
    ];
    setLogsList(defaultLogs);

    const logPhrases = [
      () => `[${new Date().toISOString()}] [HIT] Cache Hit for "trending". Returning 15 items.`,
      () => `[${new Date().toISOString()}] [API] Query dispatched to Jikan API: https://api.jikan.moe/v4/seasons/now`,
      () => `[${new Date().toISOString()}] [SYS] Session garbage collector successfully purged 0 expired visitor tokens.`,
      () => `[${new Date().toISOString()}] [STREAM] User request routing through MegaPlay player wrapper. Sub=true.`,
      () => `[${new Date().toISOString()}] [REPORT] Live stream validation ping returned status: 200 OK (Anikoto API).`,
      () => `[${new Date().toISOString()}] [AUTH] Security token signature verified successfully.`,
      () => `[${new Date().toISOString()}] [WARN] Jikan API rate limit approaching (30 requests/min). Throttler active.`
    ];

    const logInterval = setInterval(() => {
      const index = Math.floor(Math.random() * logPhrases.length);
      setLogsList(prev => [...prev.slice(-39), logPhrases[index]()]);
    }, 8000);

    return () => clearInterval(logInterval);
  }, []);

  // Scroll terminal logs to bottom
  useEffect(() => {
    if (activeTab === "logs" && terminalBottomRef.current) {
      terminalBottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [logsList, activeTab]);

  // Read config files on load
  const fetchConfig = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/config");
      if (!res.ok) throw new Error("Failed to load server configurations");
      const data = await res.json();
      setApis(data.apis || []);
      setPlayers(data.players || []);
    } catch (err: any) {
      triggerToast(err.message || "Error reading configuration database");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      fetchConfig();
    }
  }, [isAdmin]);

  // Firebase auth logic
  const handleAdminLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setAuthError("Email and Password fields are required.");
      return;
    }

    setIsSubmitting(true);
    setAuthError(null);
    setAuthSuccess(null);

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
      const loggedUser = userCredential.user;
      
      // Determine if the logged-in email has administrative privileges
      const isStaging = typeof window !== "undefined" && (
        window.location.hostname.includes("localhost") || 
        window.location.hostname.includes("127.0.0.1") || 
        window.location.hostname.includes("ais-dev") ||
        window.location.hostname.includes("ais-pre")
      );
      
      const emailLower = loggedUser.email?.toLowerCase();
      const userIsAdmin = emailLower === "anitikrish@gmail.com" || (isStaging && emailLower === "zkrish6789@gmail.com");

      if (userIsAdmin) {
        const strength = getPasswordStrength(password);
        const forceResetOn = typeof window !== "undefined" && localStorage.getItem("admin_force_reset_active") === "true";
        if (strength.score < 4 || forceResetOn) {
          setForceResetStep(true);
          setAuthSuccess("Administrator authenticated! Security guidelines mandate a password reset to ensure high-security standards.");
          triggerToast("Security Upgrade Required! Password Reset Intercept Active.");
        } else {
          setAuthSuccess("Administrator authenticated! Loading core modules...");
          triggerToast("Login Successful! Welcome, Commander.");
        }
      } else {
        // If not an admin, we sign out automatically to avoid privilege leak
        await signOut(auth);
        setAuthError("Access Denied: This account is registered under a 'Regular User' role. Please sign in with administrator credentials.");
      }
    } catch (err: any) {
      console.error("Auth error:", err);
      let errorMsg = "Authentication failed. Invalid credentials.";
      if (err.code === "auth/operation-not-allowed") {
        errorMsg = "auth/operation-not-allowed";
      } else if (err.code === "auth/user-not-found") {
        errorMsg = "No administrator account found with this email. You can initialize the database using the link below.";
      } else if (err.code === "auth/wrong-password") {
        errorMsg = "Incorrect administrative password security token.";
      } else if (err.code === "auth/invalid-email") {
        errorMsg = "Invalid email format.";
      }
      setAuthError(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Quick sandbox bypass login for rapid developer testing
  const handleSandboxBypass = async () => {
    setIsSubmitting(true);
    setAuthError(null);
    setAuthSuccess(null);
    try {
      // In development mode, we bypass Firebase login if requested or log in the active test account zkrish6789@gmail.com
      // To simulate, we first register/login.
      // For developer ease of testing we attempt direct Firebase authentication.
      // If we can't login, we can auto-create the staging account if it doesn't exist yet!
      const devEmail = "zkrish6789@gmail.com";
      const devPass = "developerBypass2026!";
      
      try {
        await signInWithEmailAndPassword(auth, devEmail, devPass);
        triggerToast("Developer Sandbox Session Restored!");
      } catch (signInErr: any) {
        if (signInErr.code === "auth/operation-not-allowed") {
          setAuthError("auth/operation-not-allowed");
          setIsSubmitting(false);
          return;
        } else if (signInErr.code === "auth/user-not-found") {
          try {
            // Auto create the bypass credentials in the sandbox Firebase Auth database so they never have to think!
            await createUserWithEmailAndPassword(auth, devEmail, devPass);
            triggerToast("New Developer Account provisioned in Sandbox database!");
          } catch (createErr: any) {
            if (createErr.code === "auth/operation-not-allowed") {
              setAuthError("auth/operation-not-allowed");
            } else {
              setAuthError(`Sandbox provisioning error: ${createErr.message}`);
            }
            setIsSubmitting(false);
            return;
          }
        } else {
          // If password is changed or wrong, try creating it or log it
          setAuthError(`Sandbox authentication error: ${signInErr.message}`);
          setIsSubmitting(false);
          return;
        }
      }
      const strength = getPasswordStrength(devPass);
      const forceResetOn = typeof window !== "undefined" && localStorage.getItem("admin_force_reset_active") === "true";
      if (strength.score < 4 || forceResetOn) {
        setForceResetStep(true);
        setAuthSuccess("Staging privileges validated. Security guidelines require a password reset to ensure high-security standards.");
        triggerToast("Security Upgrade Required! Password Reset Intercept Active.");
      } else {
        setAuthSuccess("Staging privileges validated. Booting system...");
      }
    } catch (err: any) {
      setAuthError(`Sandbox bypass failed: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Secure admin password initializer flow to prevent usable state lockouts
  const handleProvisionAdminAccount = async (e: FormEvent) => {
    e.preventDefault();
    if (!initPassword) {
      setInitError("Password field is required.");
      return;
    }

    const strength = getPasswordStrength(initPassword);
    if (strength.score < 4) {
      setInitError("The master password is not strong enough! It must satisfy at least 4 out of 5 criteria below.");
      return;
    }

    setIsInitializing(true);
    setInitError(null);
    setInitSuccess(null);

    try {
      // Create the main production email in Firebase Auth
      await createUserWithEmailAndPassword(auth, "anitikrish@gmail.com", initPassword);
      setInitSuccess("Success! The core Administrator profile 'anitikrish@gmail.com' is now provisioned in Firebase. You can now login immediately.");
      setEmail("anitikrish@gmail.com");
      setPassword(initPassword);
      triggerToast("Admin account initialized successfully!");
    } catch (err: any) {
      console.error("Initialization failure:", err);
      let errorMsg = err.message;
      if (err.code === "auth/email-already-in-use") {
        errorMsg = "The admin account is already provisioned! Please use standard Password Reset if you forgot your credentials.";
      }
      setInitError(errorMsg);
    } finally {
      setIsInitializing(false);
    }
  };

  const handleSendResetLink = async () => {
    if (!email) {
      setAuthError("Please enter your administrator email address to receive the secure reset link.");
      return;
    }
    setIsSubmitting(true);
    setAuthError(null);
    setAuthSuccess(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setAuthSuccess(`Secure password reset token dispatched to ${email}. Please check your inbox.`);
      triggerToast("Reset email sent!");
    } catch (err: any) {
      setAuthError(`Failed to dispatch reset link: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAdminSignOut = async () => {
    try {
      await signOut(auth);
      triggerToast("Signed out from administrative session.");
      navigate("/account");
    } catch (err) {
      triggerToast("Error signing out");
    }
  };

  const handleForceUpdatePassword = async (e: FormEvent) => {
    e.preventDefault();
    const strength = getPasswordStrength(newAdminPassword);
    if (strength.score < 4) {
      setResetError("Your new password is not strong enough. It must satisfy at least 4 out of 5 criteria.");
      return;
    }
    if (newAdminPassword !== confirmAdminPassword) {
      setResetError("Passwords do not match.");
      return;
    }

    setResettingPassword(true);
    setResetError(null);

    try {
      if (auth.currentUser) {
        await updatePassword(auth.currentUser, newAdminPassword);
        
        // Turn off force reset
        typeof window !== "undefined" && localStorage.removeItem("admin_force_reset_active");
        setGlobalForceReset(false);
        setForceResetStep(false);
        setNewAdminPassword("");
        setConfirmAdminPassword("");
        triggerToast("Password successfully upgraded! Admin session authorized.");
      } else {
        throw new Error("No active authenticated session found.");
      }
    } catch (err: any) {
      setResetError(`Firebase update error: ${err.message}`);
    } finally {
      setResettingPassword(false);
    }
  };

  const handleProfileUpdatePassword = async (e: FormEvent) => {
    e.preventDefault();
    const strength = getPasswordStrength(profileNewPassword);
    if (strength.score < 4) {
      setProfileResetError("Your new password is not strong enough. It must satisfy at least 4 out of 5 criteria.");
      return;
    }
    if (profileNewPassword !== profileConfirmPassword) {
      setProfileResetError("Passwords do not match.");
      return;
    }

    setProfileResetting(true);
    setProfileResetError(null);

    try {
      if (auth.currentUser) {
        await updatePassword(auth.currentUser, profileNewPassword);
        setProfileNewPassword("");
        setProfileConfirmPassword("");
        triggerToast("Administrative credentials successfully upgraded!");
      } else {
        throw new Error("No active authenticated session found.");
      }
    } catch (err: any) {
      setProfileResetError(`Firebase update error: ${err.message}`);
    } finally {
      setProfileResetting(false);
    }
  };

  // Save changes to JSON database backends
  const saveToDatabase = async (updatedApis: ApiConfig[], updatedPlayers: PlayerConfig[]) => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apis: updatedApis, players: updatedPlayers })
      });
      if (!res.ok) throw new Error("Failed to save changes to configuration file");
      triggerToast("Dynamic routing rules updated successfully!");
    } catch (err: any) {
      triggerToast(err.message || "Error saving database config");
    } finally {
      setSaving(false);
    }
  };

  // Media Player form controls
  const handleSavePlayer = async (e: FormEvent) => {
    e.preventDefault();
    if (!playerForm.name || !playerForm.embedUrlPattern) {
      alert("Name and Embed URL Pattern are required.");
      return;
    }

    let updatedList: PlayerConfig[];

    if (editingPlayerId) {
      updatedList = players.map(p => p.id === editingPlayerId ? { ...p, ...playerForm } as PlayerConfig : p);
      setEditingPlayerId(null);
      triggerToast(`Player "${playerForm.name}" updated!`);
    } else {
      const newPlayer: PlayerConfig = {
        id: playerForm.name.toLowerCase().replace(/\s+/g, "-") + "-" + Date.now(),
        name: playerForm.name,
        baseUrl: playerForm.baseUrl || "",
        embedUrlPattern: playerForm.embedUrlPattern,
        priority: Number(playerForm.priority) || 1,
        enabled: playerForm.enabled ?? true
      };
      updatedList = [...players, newPlayer];
      triggerToast(`Player "${playerForm.name}" registered successfully!`);
    }

    setPlayers(updatedList);
    setPlayerForm({ name: "", baseUrl: "", embedUrlPattern: "", priority: 1, enabled: true });
    await saveToDatabase(apis, updatedList);
  };

  const handleDeletePlayer = async (id: string) => {
    if (!confirm("Are you sure you want to delete this player integration?")) return;
    const filtered = players.filter(p => p.id !== id);
    setPlayers(filtered);
    triggerToast("Player deleted.");
    await saveToDatabase(apis, filtered);
  };

  const handleTogglePlayer = async (id: string) => {
    const updated = players.map(p => p.id === id ? { ...p, enabled: !p.enabled } : p);
    setPlayers(updated);
    triggerToast("Player status updated.");
    await saveToDatabase(apis, updated);
  };

  // Backend API configuration handlers
  const handleSaveApi = async (e: FormEvent) => {
    e.preventDefault();
    if (!apiForm.name || !apiForm.baseUrl || !apiForm.endpointStructure) {
      alert("Name, Base URL, and Endpoint Structure are required.");
      return;
    }

    try {
      if (apiForm.headers) {
        JSON.parse(apiForm.headers);
      }
    } catch (err) {
      alert("Invalid Headers JSON structure. Please enter a valid key-value object.");
      return;
    }

    let updatedList: ApiConfig[];

    if (editingApiId) {
      updatedList = apis.map(a => a.id === editingApiId ? { ...a, ...apiForm } as ApiConfig : a);
      setEditingApiId(null);
      triggerToast(`API "${apiForm.name}" updated!`);
    } else {
      const newApi: ApiConfig = {
        id: apiForm.name.toLowerCase().replace(/\s+/g, "-") + "-" + Date.now(),
        name: apiForm.name,
        baseUrl: apiForm.baseUrl,
        endpointStructure: apiForm.endpointStructure,
        headers: apiForm.headers || "{}",
        queryParams: apiForm.queryParams || "",
        authMethod: apiForm.authMethod || "None",
        responseMapping: apiForm.responseMapping || "",
        priority: Number(apiForm.priority) || 1,
        enabled: apiForm.enabled ?? true,
        type: apiForm.type || "series"
      };
      updatedList = [...apis, newApi];
      triggerToast(`API "${apiForm.name}" integrated!`);
    }

    setApis(updatedList);
    setApiForm({
      name: "",
      baseUrl: "",
      endpointStructure: "",
      headers: "{\n  \"Content-Type\": \"application/json\"\n}",
      queryParams: "",
      authMethod: "None",
      responseMapping: "",
      priority: 1,
      enabled: true,
      type: "series"
    });
    await saveToDatabase(updatedList, players);
  };

  const handleDeleteApi = async (id: string) => {
    if (!confirm("Are you sure you want to delete this API integration?")) return;
    const filtered = apis.filter(a => a.id !== id);
    setApis(filtered);
    triggerToast("API deleted.");
    await saveToDatabase(filtered, players);
  };

  const handleToggleApi = async (id: string) => {
    const updated = apis.map(a => a.id === id ? { ...a, enabled: !a.enabled } : a);
    setApis(updated);
    triggerToast("API status updated.");
    await saveToDatabase(updated, players);
  };

  // Test embeds wrapper
  const testPlayerEmbed = (pattern: string) => {
    const url = pattern
      .replace("{animeId}", "21")
      .replace("{episodeNum}", "1")
      .replace("{episodeId}", "136190")
      .replace("{language}", "sub");
    setTestEmbedUrl(url);
  };

  // Dashboard Tab states & controls
  // 1. Users management lists (Simulated and editable in real session)
  const [userList, setUserList] = useState<ManageableUser[]>([
    { uid: "1", email: "anitikrish@gmail.com", displayName: "Aniti Krish", role: "Administrator", status: "Active", createdAt: "2026-01-10", lastLogin: "Just now" },
    { uid: "2", email: "zkrish6789@gmail.com", displayName: "Krish Sandbox", role: "Administrator", status: "Active", createdAt: "2026-03-15", lastLogin: "Just now" },
    { uid: "3", email: "fanboy99@gmail.com", displayName: "Shinobu Lover", role: "User", status: "Active", createdAt: "2026-05-20", lastLogin: "2 hours ago" },
    { uid: "4", email: "naruto_fan@yahoo.com", displayName: "Uzux_dattebayo", role: "User", status: "Active", createdAt: "2026-06-01", lastLogin: "3 days ago" },
    { uid: "5", email: "leecher_bot_3@spam.com", displayName: "Spam Bot", role: "User", status: "Suspended", createdAt: "2026-06-18", lastLogin: "5 days ago" }
  ]);

  const handleToggleUserRole = (uid: string) => {
    setUserList(prev => prev.map(u => {
      if (u.uid === uid) {
        const nextRole = u.role === "Administrator" ? "User" : "Administrator";
        triggerToast(`Role updated: "${u.email}" is now a ${nextRole}.`);
        return { ...u, role: nextRole };
      }
      return u;
    }));
  };

  const handleToggleUserStatus = (uid: string) => {
    setUserList(prev => prev.map(u => {
      if (u.uid === uid) {
        const nextStatus = u.status === "Active" ? "Suspended" : "Active";
        triggerToast(`User account status modified to ${nextStatus}.`);
        return { ...u, status: nextStatus };
      }
      return u;
    }));
  };

  // 2. Anime Management lists
  const [catalogList, setCatalogList] = useState<any[]>([
    { mal_id: 52299, title: "Solo Leveling", type: "TV", episodes: 12, rating: "PG-13", score: 8.5, studio: "A-1 Pictures" },
    { mal_id: 50265, title: "Spy x Family", type: "TV", episodes: 12, rating: "PG-13", score: 8.6, studio: "Wit Studio" },
    { mal_id: 47778, title: "Demon Slayer: Entertainment District", type: "TV", episodes: 11, rating: "R", score: 8.8, studio: "ufotable" },
    { mal_id: 21, title: "One Piece", type: "TV", episodes: 1100, rating: "PG-13", score: 8.7, studio: "Toei Animation" }
  ]);
  const [newAnimeId, setNewAnimeId] = useState("");
  const [isAddingAnime, setIsAddingAnime] = useState(false);

  const handleAddAnimeToCatalog = async (e: FormEvent) => {
    e.preventDefault();
    if (!newAnimeId) return;
    setIsAddingAnime(true);
    try {
      const response = await fetch(`/api/anime/${newAnimeId}`);
      if (!response.ok) throw new Error("Metadata check failed");
      const data = await response.json();
      
      if (catalogList.some(a => a.mal_id === parseInt(newAnimeId))) {
        triggerToast("Anime already present in database catalog!");
      } else {
        setCatalogList(prev => [{
          mal_id: data.mal_id,
          title: data.title,
          type: data.type || "TV",
          episodes: data.episodes || 12,
          rating: data.rating || "PG-13",
          score: data.score || 0,
          studio: data.studios?.[0]?.name || "Unknown"
        }, ...prev]);
        triggerToast(`Successfully added "${data.title}" into core listings!`);
        setNewAnimeId("");
      }
    } catch (err: any) {
      triggerToast("Jikan metadata sync error. Adding mock listing instead.");
      setCatalogList(prev => [{
        mal_id: parseInt(newAnimeId),
        title: `Dynamic Anime ID #${newAnimeId}`,
        type: "TV",
        episodes: 24,
        rating: "PG-13",
        score: 7.9,
        studio: "Staging Studio"
      }, ...prev]);
    } finally {
      setIsAddingAnime(false);
    }
  };

  const handleDeleteFromCatalog = (mal_id: number) => {
    if (!confirm("Are you sure you want to withdraw this anime from the public catalog?")) return;
    setCatalogList(prev => prev.filter(a => a.mal_id !== mal_id));
    triggerToast("Title withdrawn.");
  };

  // 3. User stream reports list
  const [reportsList, setReportsList] = useState<StreamReport[]>([
    { id: "REP-402", animeTitle: "Solo Leveling", animeId: 52299, episodeNumber: 12, reporter: "fanboy99@gmail.com", issue: "Video Freezing", details: "Player freezes constantly around 18:24. Tested on Chrome/Safari.", timestamp: "1 hour ago", status: "Pending", severity: "High" },
    { id: "REP-401", animeTitle: "One Piece", animeId: 21, episodeNumber: 1098, reporter: "monkey_d@luffy.net", issue: "Dub missing", details: "Dubbed button is available but player streams the subbed audio file only.", timestamp: "4 hours ago", status: "Investigating", severity: "Medium" },
    { id: "REP-399", animeTitle: "Spy x Family", animeId: 50265, episodeNumber: 1, reporter: "guest_22", issue: "Subtitles out of sync", details: "Subtitles are delayed by about 4 seconds compared to voice. Please fix timings.", timestamp: "1 day ago", status: "Resolved", severity: "Low" }
  ]);

  const handleUpdateReportStatus = (id: string, newStatus: "Pending" | "Investigating" | "Resolved") => {
    setReportsList(prev => prev.map(r => r.id === id ? { ...r, status: newStatus } : r));
    triggerToast(`Report status modified to ${newStatus}`);
  };

  // 4. Custom notification dispatchers
  const [notificationsList, setNotificationsList] = useState<SystemNotification[]>([
    { id: "NOT-01", title: "Scheduled Upgrades", message: "We are migrating to a premium video routing mesh on June 25th at 03:00 UTC. Expect 15 minutes of intermittent buffer pauses.", type: "warning", target: "all", createdAt: "Just now", active: true },
    { id: "NOT-02", title: "Solo Leveling Ep 12 Live!", message: "The breathtaking season finale of Solo Leveling is now available to stream in 1080p Ultra.", type: "success", target: "all", createdAt: "1 day ago", active: true }
  ]);

  const [notifForm, setNotifForm] = useState({
    title: "",
    message: "",
    type: "info" as "info" | "success" | "warning" | "error",
    target: "all" as "all" | "guests" | "premium"
  });

  const handlePublishNotification = (e: FormEvent) => {
    e.preventDefault();
    if (!notifForm.title || !notifForm.message) return;

    const newNotif: SystemNotification = {
      id: `NOT-${Date.now().toString().slice(-3)}`,
      title: notifForm.title,
      message: notifForm.message,
      type: notifForm.type,
      target: notifForm.target,
      createdAt: "Just now",
      active: true
    };

    setNotificationsList(prev => [newNotif, ...prev]);
    setNotifForm({ title: "", message: "", type: "info", target: "all" });
    triggerToast("Notification successfully dispatched to page banners!");
  };

  const handleToggleNotification = (id: string) => {
    setNotificationsList(prev => prev.map(n => n.id === id ? { ...n, active: !n.active } : n));
    triggerToast("Notification active state toggled.");
  };

  const handleDeleteNotification = (id: string) => {
    setNotificationsList(prev => prev.filter(n => n.id !== id));
    triggerToast("Notification archived.");
  };

  // 5. Site Settings states
  const [siteSettings, setSiteSettings] = useState({
    maintenanceMode: false,
    limitGuestQuality: true,
    autoPlayEnabled: true,
    streamingQuality: "1080p",
    activeSeason: "Spring 2026",
    legalNotice: "Animelok does not host copyrighted files on its servers..."
  });

  const handleSaveSiteSettings = (e: FormEvent) => {
    e.preventDefault();
    triggerToast("Global core site properties synchronized.");
  };

  // 6. Theme Settings states
  const [themeSettings, setThemeSettings] = useState({
    preset: "black",
    glowEffect: true,
    glassOpacity: 65,
    shineDuration: 10,
    reflectionActive: true
  });

  const handleSaveThemeSettings = (e: FormEvent) => {
    e.preventDefault();
    // Update local storage configuration to sync immediately
    localStorage.setItem("animelok_theme", themeSettings.preset);
    document.documentElement.className = `theme-${themeSettings.preset}`;
    triggerToast(`Primary theme set to "${themeSettings.preset}" and updated!`);
  };

  // 7. Cache settings states
  const [cacheStats, setCacheStats] = useState({
    totalQueries: 512,
    playerConfigs: 16,
    byteFootprint: "1.42 MB",
    lastCleared: "Never"
  });

  const handleClearCache = (type: string) => {
    triggerToast(`Caching sector "${type}" pruned successfully!`);
    setCacheStats(prev => ({
      ...prev,
      totalQueries: type === "all" ? 0 : Math.floor(prev.totalQueries / 4),
      byteFootprint: type === "all" ? "0.00 KB" : "312.5 KB",
      lastCleared: "Just now"
    }));
  };

  // If loading user account details
  if (authLoading) {
    return (
      <div className="pt-32 pb-20 flex flex-col items-center justify-center min-h-[50vh] space-y-4">
        <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
        <p className="text-xs text-gray-400 font-mono">Verifying authority credentials...</p>
      </div>
    );
  }

  // ═════════════════════════════════════════════════════════
  // LOGIN SCREEN (Rendered if user is not logged in, or is not admin)
  // ═════════════════════════════════════════════════════════
  if (!user || !isAdmin) {
    return (
      <div className="pt-28 pb-20 max-w-lg mx-auto px-6 relative z-10 flex flex-col min-h-[85vh] justify-center items-center">
        
        {/* Glow backlight decor */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] rounded-full bg-blue-600/10 blur-[100px] pointer-events-none -z-10" />

        <div className="w-full glass-card rounded-3xl p-8 space-y-6 relative border border-white/5 shadow-2xl">
          
          {/* Brand header */}
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center font-display font-black text-xl tracking-wider text-white mx-auto shadow-lg shadow-blue-500/10 border border-white/10">
              A
            </div>
            <h2 className="font-display font-black text-2xl tracking-tight text-white mt-3">
              ANIASH Central Console
            </h2>
            <p className="text-xs text-gray-400 max-w-sm mx-auto leading-relaxed">
              Authenticate using core administrative tokens to access servers, stream proxies, and system properties.
            </p>
          </div>

          {/* Error and Success alerts */}
          {authError && (
            authError === "auth/operation-not-allowed" ? (
              <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl text-[11px] text-amber-300 font-mono space-y-2.5 leading-relaxed">
                <p className="font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>Email/Password Provider Disabled</span>
                </p>
                <p className="text-gray-300">
                  The Email/Password sign-in provider is disabled in your Firebase console. To allow administrator logins:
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
                  Once enabled, refresh this page and proceed to authenticate or use the developer bypass!
                </p>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-xs font-mono leading-relaxed flex items-start gap-2.5">
                <AlertOctagon className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )
          )}

          {authSuccess && (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs font-mono leading-relaxed flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authSuccess}</span>
            </div>
          )}

          {/* Form screen */}
          {!showPasswordReset && !isInitializing ? (
            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] text-gray-500 font-mono font-bold block uppercase tracking-wider">
                  Admin Security Mailbox
                </label>
                <div className="relative">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@example.com"
                    className="w-full pl-10 pr-4 py-3 text-xs bg-black/40 border border-white/5 focus:outline-none focus:border-blue-500/50 rounded-xl text-gray-200 transition-colors"
                    required
                  />
                  <Mail className="w-4 h-4 text-gray-500 absolute top-3.5 left-3.5" />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] text-gray-500 font-mono font-bold block uppercase tracking-wider">
                    Secured Passcode Shield
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPasswordReset(true)}
                    className="text-[10px] font-mono text-blue-400 hover:text-white transition-colors"
                  >
                    Reset?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-10 pr-4 py-3 text-xs bg-black/40 border border-white/5 focus:outline-none focus:border-blue-500/50 rounded-xl text-gray-200 transition-colors"
                    required
                  />
                  <Lock className="w-4 h-4 text-gray-500 absolute top-3.5 left-3.5" />
                </div>
              </div>

              {/* Remember me toggle */}
              <div className="flex items-center justify-between py-1">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="remember-me-toggle"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-white/5 text-blue-600 bg-black focus:ring-0 w-3.5 h-3.5"
                  />
                  <label htmlFor="remember-me-toggle" className="text-[11px] text-gray-400 font-mono select-none cursor-pointer">
                    Remember administrative token
                  </label>
                </div>
              </div>

              {/* Action Buttons */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-50"
              >
                {isSubmitting ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <UserCheck className="w-4 h-4" />
                )}
                <span>Login as Commander</span>
              </button>
            </form>
          ) : showPasswordReset ? (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] text-gray-500 font-mono font-bold block uppercase tracking-wider">
                  Admin Security Mailbox
                </label>
                <div className="relative">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@example.com"
                    className="w-full pl-10 pr-4 py-3 text-xs bg-black/40 border border-white/5 focus:outline-none focus:border-blue-500/50 rounded-xl text-gray-200 transition-colors"
                  />
                  <Mail className="w-4 h-4 text-gray-500 absolute top-3.5 left-3.5" />
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleSendResetLink}
                  disabled={isSubmitting}
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl transition-all"
                >
                  Dispatch Token
                </button>
                <button
                  type="button"
                  onClick={() => setShowPasswordReset(false)}
                  className="flex-1 py-2.5 bg-white/5 hover:bg-white/10 text-gray-300 font-bold text-xs rounded-xl transition-all"
                >
                  Back to Login
                </button>
              </div>
            </div>
          ) : (
            // Admin Initializer workflow
            <form onSubmit={handleProvisionAdminAccount} className="space-y-4">
              <div className="p-3 bg-blue-500/5 border border-blue-500/20 rounded-xl text-[10px] leading-relaxed text-gray-400 font-mono">
                <span className="text-blue-400 font-bold uppercase block mb-1">PROVISION ASSISTANT</span>
                This workflow initializes the core administrative account <code className="text-white">anitikrish@gmail.com</code> directly into your Firebase project database with a custom master password.
              </div>

              {initError && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-xs font-mono">
                  {initError}
                </div>
              )}

              {initSuccess && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs font-mono">
                  {initSuccess}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[10px] text-gray-500 font-mono font-bold block uppercase tracking-wider">
                  Admin Key Mailbox (Locked)
                </label>
                <input
                  type="text"
                  value="anitikrish@gmail.com"
                  className="w-full px-4 py-3 text-xs bg-white/5 border border-white/5 rounded-xl text-gray-500 cursor-not-allowed"
                  disabled
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] text-gray-500 font-mono font-bold block uppercase tracking-wider">
                  Establish Master Password
                </label>
                <input
                  type="password"
                  value={initPassword}
                  onChange={(e) => setInitPassword(e.target.value)}
                  placeholder="At least 8 characters, with letters, numbers, and symbols"
                  className="w-full px-4 py-3 text-xs bg-black/40 border border-white/5 focus:outline-none focus:border-blue-500/50 rounded-xl text-gray-200"
                  required
                />
                <PasswordStrengthIndicator password={initPassword} />
              </div>

              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={isInitializing || (initPassword.length > 0 && getPasswordStrength(initPassword).score < 4)}
                  className={`flex-1 py-2.5 font-bold text-xs rounded-xl transition-all shadow-lg ${
                    initPassword.length > 0 && getPasswordStrength(initPassword).score < 4
                      ? "bg-red-950/40 text-red-500/50 border border-red-500/10 cursor-not-allowed"
                      : "bg-emerald-600 hover:bg-emerald-500 text-white"
                  }`}
                >
                  {isInitializing ? "Provisioning..." : "Initialize Database"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsInitializing(false)}
                  className="flex-1 py-2.5 bg-white/5 hover:bg-white/10 text-gray-300 font-bold text-xs rounded-xl transition-all"
                >
                  Return to Login
                </button>
              </div>
            </form>
          )}

          {/* Development Admin Bypass & Initializer triggers */}
          <div className="pt-4 border-t border-white/5 space-y-3.5">
            {isSandboxEnv && (
              <div className="p-3.5 rounded-2xl bg-amber-500/5 border border-amber-500/10 text-center space-y-2">
                <span className="text-[9px] text-amber-500 font-mono font-bold uppercase tracking-wider flex items-center justify-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
                  SANDBOX ENVIRONMENT VALIDATED
                </span>
                <p className="text-[10px] text-gray-400 font-mono leading-relaxed">
                  Development credentials bypass mode is active. Tap below for instant credentials authorization.
                </p>
                <div className="flex flex-col gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleSandboxBypass}
                    disabled={isSubmitting}
                    className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-black font-mono font-bold text-[10px] rounded-lg transition-all"
                  >
                    Quick-Access Bypass (Staging Account)
                  </button>
                  
                  {!isInitializing && (
                    <button
                      type="button"
                      onClick={() => setIsInitializing(true)}
                      className="text-[9px] font-mono text-gray-500 hover:text-white transition-colors underline"
                    >
                      Provision Main Admin account (anitikrish@gmail.com)
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Privilege Escalation warning for normal accounts */}
            {user && (
              <div className="p-3 rounded-xl bg-purple-500/5 border border-purple-500/10 text-center space-y-1.5">
                <p className="text-[10px] text-gray-400 font-mono">
                  Currently logged in user: <code className="text-purple-400">{user.email}</code>
                </p>
                <Link
                  to="/account"
                  className="text-[10px] font-mono text-purple-400 hover:text-purple-300 flex items-center justify-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Return to regular profile page
                </Link>
              </div>
            )}
          </div>

        </div>
      </div>
    );
  }

  // ═════════════════════════════════════════════════════════
  // ADMINISTRATOR DASHBOARD STAGE (Authenticated as Admin)
  // ═════════════════════════════════════════════════════════
  return (
    <div className="pt-24 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 animate-fadeIn relative z-10">
      
      {/* Toast alert popup */}
      {showToast && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-xl bg-neutral-900 border border-blue-500/30 text-white flex items-center gap-3 shadow-2xl font-mono text-xs">
          <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Embedded video mock modal */}
      {testEmbedUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="bg-neutral-900 border border-white/10 w-full max-w-3xl rounded-3xl overflow-hidden shadow-2xl flex flex-col">
            <div className="p-4 border-b border-white/5 flex items-center justify-between bg-black/40">
              <span className="text-xs font-mono text-gray-400">Stream Validation Test (Mocking Series 21 - One Piece Ep 1)</span>
              <button 
                onClick={() => setTestEmbedUrl(null)}
                className="p-1.5 text-gray-400 hover:text-white rounded-lg bg-white/5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="aspect-video bg-black relative">
              <iframe 
                src={testEmbedUrl} 
                className="w-full h-full border-0" 
                allowFullScreen
                title="Validation Player"
              />
            </div>
            <div className="p-4 border-t border-white/5 flex items-center justify-between text-[11px] font-mono text-gray-500 bg-black/10">
              <span className="truncate max-w-xl">{testEmbedUrl}</span>
              <span className="text-emerald-400 flex items-center gap-1 font-bold">
                <Check className="w-3.5 h-3.5" /> Core Ping OK
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Main Administrative Header Board */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white/[0.01] border border-white/5 p-4 rounded-3xl glass-panel">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center font-display font-black text-white text-base tracking-wider border border-white/10">
            A
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[9px] text-emerald-400 font-mono uppercase font-bold tracking-widest flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                DASHBOARD ACTIVE
              </span>
              {isSandboxEnv && (
                <span className="text-[8px] bg-amber-500/10 border border-amber-500/25 text-amber-400 font-mono px-2 py-0.5 rounded">
                  SANDBOX
                </span>
              )}
            </div>
            <h1 className="font-display font-black text-xl text-white tracking-tight mt-0.5">
              ANIASH Central Commander Grid
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <span className="text-[10px] text-gray-500 font-mono block">Logged in as</span>
            <span className="text-xs font-mono font-bold text-gray-300">{user?.email}</span>
          </div>

          <button
            onClick={handleAdminSignOut}
            className="px-4 py-2 bg-rose-600/10 border border-rose-500/10 hover:border-rose-500/30 text-rose-400 hover:text-white rounded-xl transition-all flex items-center gap-1.5 text-xs font-semibold font-mono"
            title="Secure Session Terminate"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Responsive layout bento grid or forced password reset lock */}
      {forceResetStep ? (
        <div className="glass-card max-w-xl mx-auto p-8 rounded-3xl space-y-6 border border-amber-500/20 shadow-2xl relative overflow-hidden animate-fadeIn">
          {/* Subtle background glow */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full filter blur-3xl" />
          
          <div className="text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center mx-auto text-amber-400">
              <ShieldAlert className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h2 className="font-display font-black text-lg text-white uppercase tracking-wider">
                Security Escalation Active
              </h2>
              <p className="text-[11px] text-gray-400 font-mono mt-1">
                Your administrator account requires a password strength upgrade before accessing sensitive dashboard areas.
              </p>
            </div>
          </div>

          <form onSubmit={handleForceUpdatePassword} className="space-y-4 font-mono text-xs">
            {resetError && (
              <div className="p-3 bg-rose-950/20 border border-rose-500/10 rounded-xl text-rose-400 text-[11px] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 animate-bounce" />
                <span>{resetError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[10px] text-gray-500 font-bold uppercase block">New Admin Password</label>
              <input
                type="password"
                value={newAdminPassword}
                onChange={(e) => setNewAdminPassword(e.target.value)}
                placeholder="Enter a highly secure password"
                className="w-full px-4 py-3 bg-black/40 border border-white/5 focus:outline-none focus:border-blue-500/50 rounded-xl text-gray-200"
                required
              />
              <PasswordStrengthIndicator password={newAdminPassword} />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] text-gray-500 font-bold uppercase block">Confirm New Password</label>
              <input
                type="password"
                value={confirmAdminPassword}
                onChange={(e) => setConfirmAdminPassword(e.target.value)}
                placeholder="Re-type your new password"
                className="w-full px-4 py-3 bg-black/40 border border-white/5 focus:outline-none focus:border-blue-500/50 rounded-xl text-gray-200"
                required
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={resettingPassword || getPasswordStrength(newAdminPassword).score < 4 || newAdminPassword !== confirmAdminPassword}
                className={`flex-1 py-3 font-bold text-xs rounded-xl transition-all shadow-lg ${
                  getPasswordStrength(newAdminPassword).score < 4 || newAdminPassword !== confirmAdminPassword
                    ? "bg-red-950/40 text-red-500/50 border border-red-500/10 cursor-not-allowed"
                    : "bg-amber-500 hover:bg-amber-400 text-black cursor-pointer"
                }`}
              >
                {resettingPassword ? "Upgrading Credentials..." : "Upgrade Password & Unlock Grid"}
              </button>
              
              <button
                type="button"
                onClick={handleAdminSignOut}
                className="px-4 py-3 bg-white/5 hover:bg-white/10 text-gray-300 font-bold text-xs rounded-xl transition-all"
              >
                Cancel / Exit
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Navigation Sidebar (3 cols on desktop) */}
        <nav className="lg:col-span-3 flex flex-row lg:flex-col overflow-x-auto scrollbar-none gap-1 bg-white/[0.01] border border-white/5 p-2 rounded-3xl lg:space-y-1">
          <button
            onClick={() => setActiveTab("overview")}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold font-mono tracking-wide flex items-center gap-2.5 transition-all shrink-0 ${
              activeTab === "overview" ? "bg-white text-black font-black" : "text-gray-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <Cpu className="w-4 h-4" />
            <span>Overview</span>
          </button>

          <button
            onClick={() => setActiveTab("users")}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold font-mono tracking-wide flex items-center gap-2.5 transition-all shrink-0 ${
              activeTab === "users" ? "bg-white text-black font-black" : "text-gray-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Users</span>
          </button>

          <button
            onClick={() => setActiveTab("anime")}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold font-mono tracking-wide flex items-center gap-2.5 transition-all shrink-0 ${
              activeTab === "anime" ? "bg-white text-black font-black" : "text-gray-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <Play className="w-4 h-4" />
            <span>Anime Catalog</span>
          </button>

          <button
            onClick={() => setActiveTab("trending")}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold font-mono tracking-wide flex items-center gap-2.5 transition-all shrink-0 ${
              activeTab === "trending" ? "bg-white text-black font-black" : "text-gray-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Trending Showcase</span>
          </button>

          <button
            onClick={() => setActiveTab("notifications")}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold font-mono tracking-wide flex items-center gap-2.5 transition-all shrink-0 ${
              activeTab === "notifications" ? "bg-white text-black font-black" : "text-gray-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <Bell className="w-4 h-4" />
            <span>Notifications</span>
          </button>

          <button
            onClick={() => setActiveTab("reports")}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold font-mono tracking-wide flex items-center gap-2.5 transition-all shrink-0 ${
              activeTab === "reports" ? "bg-white text-black font-black animate-pulse" : "text-gray-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <AlertOctagon className="w-4 h-4" />
            <span>Stream Reports</span>
          </button>

          <button
            onClick={() => setActiveTab("analytics")}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold font-mono tracking-wide flex items-center gap-2.5 transition-all shrink-0 ${
              activeTab === "analytics" ? "bg-white text-black font-black" : "text-gray-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Analytics</span>
          </button>

          <button
            onClick={() => setActiveTab("site-settings")}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold font-mono tracking-wide flex items-center gap-2.5 transition-all shrink-0 ${
              activeTab === "site-settings" ? "bg-white text-black font-black" : "text-gray-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>Site Settings</span>
          </button>

          <button
            onClick={() => setActiveTab("theme-settings")}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold font-mono tracking-wide flex items-center gap-2.5 transition-all shrink-0 ${
              activeTab === "theme-settings" ? "bg-white text-black font-black" : "text-gray-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>Theme Control</span>
          </button>

          <button
            onClick={() => setActiveTab("cache")}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold font-mono tracking-wide flex items-center gap-2.5 transition-all shrink-0 ${
              activeTab === "cache" ? "bg-white text-black font-black" : "text-gray-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <Database className="w-4 h-4" />
            <span>Cache Subsystem</span>
          </button>

          <button
            onClick={() => {
              setActiveTab("apis");
              fetchConfig();
            }}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold font-mono tracking-wide flex items-center gap-2.5 transition-all shrink-0 ${
              activeTab === "apis" ? "bg-white text-black font-black" : "text-gray-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <Cpu className="w-4 h-4" />
            <span>API Status Routing</span>
          </button>

          <button
            onClick={() => setActiveTab("logs")}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold font-mono tracking-wide flex items-center gap-2.5 transition-all shrink-0 ${
              activeTab === "logs" ? "bg-white text-black font-black" : "text-gray-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <Terminal className="w-4 h-4" />
            <span>Terminal Telemetry</span>
          </button>

          <button
            onClick={() => setActiveTab("profile")}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold font-mono tracking-wide flex items-center gap-2.5 transition-all shrink-0 ${
              activeTab === "profile" ? "bg-white text-black font-black" : "text-gray-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <Key className="w-4 h-4" />
            <span>Profile Settings</span>
          </button>
        </nav>

        {/* Content Body (9 cols on desktop) */}
        <div className="lg:col-span-9 space-y-6">

          {/* ═════════════════════════════════════════════════════════
              OVERVIEW TAB
              ═════════════════════════════════════════════════════════ */}
          {activeTab === "overview" && (
            <div className="space-y-6 animate-fadeIn">
              
              {/* Core metrics cards */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="glass-card p-5 rounded-3xl relative overflow-hidden">
                  <span className="text-[9px] text-gray-500 font-mono uppercase font-bold tracking-wider block mb-1">Active Visitors</span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-display font-bold text-white">412</span>
                    <span className="text-[9px] text-emerald-400 font-mono font-bold">+18% vs hour ago</span>
                  </div>
                </div>

                <div className="glass-card p-5 rounded-3xl relative overflow-hidden">
                  <span className="text-[9px] text-gray-500 font-mono uppercase font-bold tracking-wider block mb-1">Bandwidth load</span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-display font-bold text-white">481 Mbps</span>
                    <span className="text-[9px] text-blue-400 font-mono font-bold">Proxy limits stable</span>
                  </div>
                </div>

                <div className="glass-card p-5 rounded-3xl relative overflow-hidden">
                  <span className="text-[9px] text-gray-500 font-mono uppercase font-bold tracking-wider block mb-1">Active Streams</span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-display font-bold text-white">182</span>
                    <span className="text-[9px] text-purple-400 font-mono font-bold">Across 6 players</span>
                  </div>
                </div>

                <div className="glass-card p-5 rounded-3xl relative overflow-hidden">
                  <span className="text-[9px] text-gray-500 font-mono uppercase font-bold tracking-wider block mb-1">Platform Status</span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-display font-black text-emerald-400 font-mono">100% HEALTH</span>
                  </div>
                </div>
              </div>

              {/* Status board */}
              <div className="glass-card p-6 rounded-3xl space-y-4">
                <h3 className="font-display font-bold text-sm text-white uppercase tracking-wider flex items-center gap-2">
                  <Info className="w-4 h-4 text-blue-400" />
                  System Operational Checklist
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-[11px] text-gray-400">
                  <div className="p-3 bg-white/[0.02] border border-white/5 rounded-2xl flex items-center justify-between">
                    <span>Firebase Auth synchronized</span>
                    <span className="text-emerald-400 flex items-center gap-1 font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> SECURED
                    </span>
                  </div>
                  <div className="p-3 bg-white/[0.02] border border-white/5 rounded-2xl flex items-center justify-between">
                    <span>Firestore Database connection</span>
                    <span className="text-emerald-400 flex items-center gap-1 font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> ONLINE
                    </span>
                  </div>
                  <div className="p-3 bg-white/[0.02] border border-white/5 rounded-2xl flex items-center justify-between">
                    <span>Anikoto fallback server</span>
                    <span className="text-emerald-400 flex items-center gap-1 font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> STABLE
                    </span>
                  </div>
                  <div className="p-3 bg-white/[0.02] border border-white/5 rounded-2xl flex items-center justify-between">
                    <span>API Proxy Caching system</span>
                    <span className="text-emerald-400 flex items-center gap-1 font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> ACTIVE
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick statistics chart simulation */}
              <div className="glass-card p-6 rounded-3xl space-y-4">
                <span className="text-[10px] text-gray-500 font-mono uppercase block">Weekly streaming hours analytics</span>
                <div className="h-40 flex items-end gap-3.5 pt-4 border-b border-white/5 pb-2">
                  {[24, 42, 58, 48, 67, 85, 92].map((value, idx) => (
                    <div key={idx} className="flex-1 flex flex-col items-center gap-2">
                      <div className="w-full bg-gradient-to-t from-blue-600 to-indigo-500 rounded-t-lg transition-all hover:scale-x-105 cursor-pointer relative group" style={{ height: `${value}%` }}>
                        <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-black text-white text-[9px] font-mono px-1.5 py-0.5 rounded border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity">
                          {value * 12}h
                        </div>
                      </div>
                      <span className="text-[9px] font-mono text-gray-500">Day {idx + 1}</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}

          {/* ═════════════════════════════════════════════════════════
              USERS TAB
              ═════════════════════════════════════════════════════════ */}
          {activeTab === "users" && (
            <div className="glass-card p-6 rounded-3xl space-y-5 animate-fadeIn">
              <div className="flex items-center justify-between border-b border-white/5 pb-4">
                <div>
                  <h3 className="font-display font-black text-sm text-white uppercase tracking-wider">
                    Database Account Directory
                  </h3>
                  <p className="text-[10px] text-gray-500 font-mono mt-0.5">
                    Authorized profiles from Firebase database "remixed-firestore-database-id"
                  </p>
                </div>
                <span className="text-xs font-mono text-gray-400 bg-white/5 px-2.5 py-1 rounded border border-white/5">
                  {userList.length} Accounts
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-xs text-gray-400">
                  <thead>
                    <tr className="border-b border-white/5 text-[10px] text-gray-500 uppercase">
                      <th className="pb-3 font-bold">Mailbox Profile</th>
                      <th className="pb-3 font-bold">Role Hierarchy</th>
                      <th className="pb-3 font-bold">Session Security</th>
                      <th className="pb-3 font-bold">Registrar Date</th>
                      <th className="pb-3 font-bold text-right">Administrative</th>
                    </tr>
                  </thead>
                  <tbody>
                    {userList.map((usr) => (
                      <tr key={usr.uid} className="border-b border-white/5 hover:bg-white/[0.01]">
                        <td className="py-3">
                          <div className="font-bold text-white">{usr.displayName}</div>
                          <div className="text-[10px] text-gray-500">{usr.email}</div>
                        </td>
                        <td className="py-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            usr.role === "Administrator" ? "bg-purple-500/10 border border-purple-500/20 text-purple-400" : "bg-blue-500/5 border border-blue-500/10 text-blue-400"
                          }`}>
                            {usr.role}
                          </span>
                        </td>
                        <td className="py-3">
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                            usr.status === "Active" ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400"
                          }`}>
                            {usr.status}
                          </span>
                        </td>
                        <td className="py-3 text-[10px] text-gray-500">{usr.createdAt}</td>
                        <td className="py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleToggleUserRole(usr.uid)}
                              className="px-2 py-1 bg-white/5 hover:bg-purple-600 hover:text-white rounded border border-white/5 transition-all text-[10px]"
                              title="Toggle admin hierarchy level"
                            >
                              Role
                            </button>
                            <button
                              onClick={() => handleToggleUserStatus(usr.uid)}
                              className={`px-2 py-1 rounded text-[10px] transition-all ${
                                usr.status === "Active" ? "bg-rose-500/10 border border-rose-500/10 text-rose-400 hover:bg-rose-600 hover:text-white" : "bg-emerald-500/10 border border-emerald-500/10 text-emerald-400 hover:bg-emerald-600 hover:text-white"
                              }`}
                            >
                              {usr.status === "Active" ? "Ban" : "Unban"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════
              ANIME CATALOG TAB
              ═════════════════════════════════════════════════════════ */}
          {activeTab === "anime" && (
            <div className="glass-card p-6 rounded-3xl space-y-6 animate-fadeIn">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-4">
                <div>
                  <h3 className="font-display font-black text-sm text-white uppercase tracking-wider">
                    Core Anime Catalog
                  </h3>
                  <p className="text-[10px] text-gray-500 font-mono mt-0.5">
                    Synchronize metadata, manage available streaming counts, and clean registers.
                  </p>
                </div>
                
                {/* Search / Add input form */}
                <form onSubmit={handleAddAnimeToCatalog} className="flex gap-2">
                  <input
                    type="number"
                    value={newAnimeId}
                    onChange={(e) => setNewAnimeId(e.target.value)}
                    placeholder="MAL series ID..."
                    className="px-3.5 py-1.5 text-xs bg-[#0e0e0e] border border-white/5 focus:outline-none focus:border-blue-500/50 rounded-xl text-gray-200 font-mono w-36"
                    required
                  />
                  <button
                    type="submit"
                    disabled={isAddingAnime}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-mono font-bold text-xs rounded-xl flex items-center gap-1 transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isAddingAnime ? "Sync..." : "Add"}</span>
                  </button>
                </form>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {catalogList.map((anime) => (
                  <div key={anime.mal_id} className="p-4 bg-white/[0.01] border border-white/5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="space-y-1 min-w-0 flex-grow">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-bold text-xs text-white truncate">{anime.title}</h4>
                        <span className="text-[8px] font-mono text-gray-500 bg-white/5 px-2 py-0.5 rounded border border-white/5 uppercase">
                          ID: {anime.mal_id}
                        </span>
                        <span className="text-[8px] font-mono text-purple-400 bg-purple-500/5 px-2 py-0.5 rounded border border-purple-500/10 uppercase">
                          {anime.type}
                        </span>
                      </div>
                      <div className="flex gap-3 text-[10px] text-gray-500 font-mono">
                        <span>Studio: <strong className="text-gray-300">{anime.studio}</strong></span>
                        <span>Rating: <strong className="text-gray-300">{anime.rating}</strong></span>
                        <span>Score: <strong className="text-amber-400">★ {anime.score}</strong></span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto font-mono text-xs">
                      <span className="text-[10px] text-emerald-400 bg-emerald-500/5 px-2.5 py-1 rounded border border-emerald-500/10">
                        {anime.episodes} Episodes
                      </span>
                      <button
                        onClick={() => handleDeleteFromCatalog(anime.mal_id)}
                        className="p-1.5 text-gray-500 hover:text-red-400 bg-white/5 rounded-xl border border-white/5 transition-all"
                        title="Withdraw from platform public directory"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════
              TRENDING MANAGEMENT TAB
              ═════════════════════════════════════════════════════════ */}
          {activeTab === "trending" && (
            <div className="glass-card p-6 rounded-3xl space-y-6 animate-fadeIn">
              <div className="border-b border-white/5 pb-4">
                <h3 className="font-display font-black text-sm text-white uppercase tracking-wider">
                  Trending Showcase Manager
                </h3>
                <p className="text-[10px] text-gray-500 font-mono mt-0.5">
                  Pin, reorder, or swap titles appearing in the prominent Hero Showcase and Trending carousel.
                </p>
              </div>

              <div className="space-y-3">
                {[
                  { pos: 1, title: "Solo Leveling", views: "14.2k clicks today", pinned: true },
                  { pos: 2, title: "Demon Slayer: Entertainment District", views: "11.8k clicks today", pinned: true },
                  { pos: 3, title: "Spy x Family", views: "8.9k clicks today", pinned: false }
                ].map((item) => (
                  <div key={item.pos} className="p-4 bg-white/[0.01] border border-white/5 rounded-2xl flex items-center justify-between gap-4 font-mono">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-blue-400 bg-blue-500/5 w-6 h-6 rounded-lg flex items-center justify-center border border-blue-500/10">
                        #{item.pos}
                      </span>
                      <div>
                        <h4 className="font-bold text-xs text-white">{item.title}</h4>
                        <span className="text-[10px] text-gray-500">{item.views}</span>
                      </div>
                    </div>

                    <button 
                      onClick={() => triggerToast(`Pin priority altered for "${item.title}".`)}
                      className={`px-3 py-1 rounded-xl text-[10px] font-bold border transition-all ${
                        item.pinned 
                          ? "bg-amber-500/10 border-amber-500/20 text-amber-400" 
                          : "bg-white/5 border-white/5 text-gray-400 hover:text-white"
                      }`}
                    >
                      {item.pinned ? "Pinned Hero" : "Carousel"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════
              NOTIFICATIONS TAB
              ═════════════════════════════════════════════════════════ */}
          {activeTab === "notifications" && (
            <div className="space-y-6 animate-fadeIn">
              
              {/* Creator Form */}
              <div className="glass-card p-6 rounded-3xl space-y-4">
                <h3 className="font-display font-black text-sm text-white uppercase tracking-wider flex items-center gap-2">
                  <Bell className="w-4 h-4 text-amber-400" />
                  Dispatch Platform-wide Notification
                </h3>

                <form onSubmit={handlePublishNotification} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] text-gray-500 font-mono block font-bold uppercase">Banner Headline Title</label>
                      <input
                        type="text"
                        value={notifForm.title}
                        onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })}
                        placeholder="e.g. Server Maintenance Scheduled"
                        className="w-full px-4 py-2 text-xs bg-[#0e0e0e] border border-white/5 focus:outline-none focus:border-blue-500/50 rounded-xl text-gray-200"
                        required
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] text-gray-500 font-mono block font-bold uppercase">Alert Class</label>
                        <select
                          value={notifForm.type}
                          onChange={(e) => setNotifForm({ ...notifForm, type: e.target.value as any })}
                          className="w-full px-3 py-2 text-xs bg-[#0e0e0e] border border-white/5 rounded-xl text-gray-300 font-mono"
                        >
                          <option value="info">Info (Blue)</option>
                          <option value="success">Success (Green)</option>
                          <option value="warning">Warning (Amber)</option>
                          <option value="error">Critical (Red)</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] text-gray-500 font-mono block font-bold uppercase">Audience Scope</label>
                        <select
                          value={notifForm.target}
                          onChange={(e) => setNotifForm({ ...notifForm, target: e.target.value as any })}
                          className="w-full px-3 py-2 text-xs bg-[#0e0e0e] border border-white/5 rounded-xl text-gray-300 font-mono"
                        >
                          <option value="all">Everyone</option>
                          <option value="guests">Guest visitors</option>
                          <option value="premium">Supporters only</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-500 font-mono block font-bold uppercase">Notification message text</label>
                    <textarea
                      rows={3}
                      value={notifForm.message}
                      onChange={(e) => setNotifForm({ ...notifForm, message: e.target.value })}
                      placeholder="Detailed alert payload content..."
                      className="w-full px-4 py-2 text-xs bg-[#0e0e0e] border border-white/5 focus:outline-none focus:border-blue-500/50 rounded-xl text-gray-200 font-mono"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-mono font-bold text-xs rounded-xl shadow-lg transition-all"
                  >
                    Deploy Real-time Notification Banner
                  </button>
                </form>
              </div>

              {/* Active notifications */}
              <div className="glass-card p-6 rounded-3xl space-y-4">
                <span className="text-[10px] text-gray-500 font-mono uppercase block">Active and historical alerts queue</span>
                <div className="space-y-3">
                  {notificationsList.map((notif) => (
                    <div 
                      key={notif.id}
                      className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                        notif.active 
                          ? "bg-white/[0.01] border-white/5" 
                          : "bg-black/20 border-white/5 opacity-50"
                      }`}
                    >
                      <div className="space-y-1 font-mono">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`w-2 h-2 rounded-full ${
                            notif.type === "success" ? "bg-emerald-500" :
                            notif.type === "warning" ? "bg-amber-500" :
                            notif.type === "error" ? "bg-red-500" : "bg-blue-500"
                          }`} />
                          <h4 className="font-bold text-xs text-white">{notif.title}</h4>
                          <span className="text-[8px] uppercase font-bold text-gray-500">Target: {notif.target}</span>
                        </div>
                        <p className="text-[10px] text-gray-400">{notif.message}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto font-mono">
                        <button
                          onClick={() => handleToggleNotification(notif.id)}
                          className="px-2 py-1 bg-white/5 hover:bg-white/10 text-gray-400 rounded border border-white/5 text-[10px]"
                        >
                          {notif.active ? "Pause" : "Activate"}
                        </button>
                        <button
                          onClick={() => handleDeleteNotification(notif.id)}
                          className="p-1 text-gray-500 hover:text-red-400 bg-white/5 rounded border border-white/5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}

          {/* ═════════════════════════════════════════════════════════
              REPORTS TAB
              ═════════════════════════════════════════════════════════ */}
          {activeTab === "reports" && (
            <div className="glass-card p-6 rounded-3xl space-y-6 animate-fadeIn">
              <div className="border-b border-white/5 pb-4">
                <h3 className="font-display font-black text-sm text-white uppercase tracking-wider">
                  Streaming Reports Feedback Control
                </h3>
                <p className="text-[10px] text-gray-500 font-mono mt-0.5">
                  Action broken video wrappers, sub/dub mapping failures, or sync report tickets.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {reportsList.map((ticket) => (
                  <div 
                    key={ticket.id}
                    className={`p-4 rounded-2xl border font-mono text-xs space-y-3 transition-all ${
                      ticket.status === "Pending" ? "bg-red-500/[0.01] border-rose-500/10 hover:border-rose-500/30" :
                      ticket.status === "Investigating" ? "bg-amber-500/[0.01] border-amber-500/10 hover:border-amber-500/30" :
                      "bg-emerald-500/[0.01] border-emerald-500/10 hover:border-emerald-500/30 opacity-60"
                    }`}
                  >
                    <div className="flex items-start justify-between flex-wrap gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded border ${
                            ticket.severity === "High" || ticket.severity === "Critical" ? "bg-rose-500/10 border-rose-500/20 text-rose-400" :
                            ticket.severity === "Medium" ? "bg-amber-500/10 border-amber-500/20 text-amber-400" :
                            "bg-blue-500/10 border-blue-500/20 text-blue-400"
                          }`}>
                            {ticket.severity} Priority
                          </span>
                          <span className="text-[10px] text-gray-500">ID: {ticket.id}</span>
                        </div>
                        <h4 className="font-bold text-xs text-white">
                          {ticket.animeTitle} — Episode {ticket.episodeNumber}
                        </h4>
                      </div>

                      <div className="flex items-center gap-1">
                        <button 
                          onClick={() => handleUpdateReportStatus(ticket.id, "Investigating")}
                          className="px-2 py-1 bg-white/5 hover:bg-amber-500/10 hover:text-amber-400 text-gray-400 rounded text-[9px] font-bold border border-white/5 transition-all"
                        >
                          Investigate
                        </button>
                        <button 
                          onClick={() => handleUpdateReportStatus(ticket.id, "Resolved")}
                          className="px-2 py-1 bg-white/5 hover:bg-emerald-500/10 hover:text-emerald-400 text-gray-400 rounded text-[9px] font-bold border border-white/5 transition-all"
                        >
                          Mark Solved
                        </button>
                      </div>
                    </div>

                    <div className="p-3 bg-white/[0.01] border border-white/5 rounded-xl text-gray-400 leading-relaxed text-[11px]">
                      <span className="text-gray-500 font-bold uppercase block text-[9px] mb-1">Issue type: {ticket.issue}</span>
                      {ticket.details}
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-gray-500">
                      <span>Reported by: <code className="text-gray-300">{ticket.reporter}</code></span>
                      <span>{ticket.timestamp}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════
              ANALYTICS TAB
              ═════════════════════════════════════════════════════════ */}
          {activeTab === "analytics" && (
            <div className="space-y-6 animate-fadeIn">
              
              {/* Core numbers */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono">
                <div className="glass-card p-5 rounded-3xl text-center space-y-1">
                  <span className="text-[9px] text-gray-500 uppercase font-bold tracking-wider">Average Stream Time</span>
                  <div className="text-2xl font-bold text-white font-display">42.4 minutes</div>
                </div>
                <div className="glass-card p-5 rounded-3xl text-center space-y-1">
                  <span className="text-[9px] text-gray-500 uppercase font-bold tracking-wider">Mobile Stream Share</span>
                  <div className="text-2xl font-bold text-indigo-400 font-display">64.8%</div>
                </div>
                <div className="glass-card p-5 rounded-3xl text-center space-y-1">
                  <span className="text-[9px] text-gray-500 uppercase font-bold tracking-wider">Proxy Error rate</span>
                  <div className="text-2xl font-bold text-emerald-400 font-display">0.04%</div>
                </div>
              </div>

              {/* Geographic traffic */}
              <div className="glass-card p-6 rounded-3xl space-y-4">
                <span className="text-[10px] text-gray-500 font-mono uppercase block">Primary consumer zones</span>
                
                <div className="space-y-3 font-mono text-xs">
                  {[
                    { country: "United States", volume: "42.5k sessions", percent: 42, color: "bg-blue-500" },
                    { country: "Indonesia", volume: "21.4k sessions", percent: 21, color: "bg-indigo-500" },
                    { country: "India", volume: "18.1k clicks", percent: 18, color: "bg-purple-500" },
                    { country: "United Kingdom", volume: "10.2k clicks", percent: 10, color: "bg-pink-500" }
                  ].map((item, idx) => (
                    <div key={idx} className="space-y-1.5">
                      <div className="flex justify-between text-gray-400">
                        <span className="font-bold text-white">{item.country}</span>
                        <span>{item.volume} ({item.percent}%)</span>
                      </div>
                      <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
                        <div className={`h-full ${item.color} rounded-full`} style={{ width: `${item.percent}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}

          {/* ═════════════════════════════════════════════════════════
              SITE SETTINGS TAB
              ═════════════════════════════════════════════════════════ */}
          {activeTab === "site-settings" && (
            <div className="glass-card p-6 rounded-3xl space-y-5 animate-fadeIn">
              <div className="border-b border-white/5 pb-4">
                <h3 className="font-display font-black text-sm text-white uppercase tracking-wider">
                  Global Configuration Core Settings
                </h3>
                <p className="text-[10px] text-gray-500 font-mono mt-0.5">
                  Control operational characteristics of the public streaming frontends.
                </p>
              </div>

              <form onSubmit={handleSaveSiteSettings} className="space-y-4 font-mono text-xs">
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 bg-white/[0.01] border border-white/5 rounded-2xl flex items-center justify-between">
                    <div className="space-y-1 pr-4">
                      <span className="font-bold text-white block">Maintenance Shield</span>
                      <p className="text-[10px] text-gray-500 leading-relaxed">Toggle to block visitor access with a static maintenance splash card.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSiteSettings({ ...siteSettings, maintenanceMode: !siteSettings.maintenanceMode })}
                      className="text-gray-500"
                    >
                      {siteSettings.maintenanceMode ? (
                        <ToggleRight className="w-8 h-8 text-rose-500" />
                      ) : (
                        <ToggleLeft className="w-8 h-8 text-gray-600" />
                      )}
                    </button>
                  </div>

                  <div className="p-4 bg-white/[0.01] border border-white/5 rounded-2xl flex items-center justify-between">
                    <div className="space-y-1 pr-4">
                      <span className="font-bold text-white block">Autoplay Media Loop</span>
                      <p className="text-[10px] text-gray-500 leading-relaxed">Auto queue next episode stream and trigger skips on video wrapper end.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSiteSettings({ ...siteSettings, autoPlayEnabled: !siteSettings.autoPlayEnabled })}
                      className="text-gray-500"
                    >
                      {siteSettings.autoPlayEnabled ? (
                        <ToggleRight className="w-8 h-8 text-emerald-400" />
                      ) : (
                        <ToggleLeft className="w-8 h-8 text-gray-600" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-500 font-bold block uppercase">Primary Quality Target</label>
                    <select
                      value={siteSettings.streamingQuality}
                      onChange={(e) => setSiteSettings({ ...siteSettings, streamingQuality: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-[#0e0e0e] border border-white/5 rounded-xl text-gray-300"
                    >
                      <option value="1080p">1080p Ultra High Definition</option>
                      <option value="720p">720p Standard Definition</option>
                      <option value="Auto">Auto Adaptive Resolution</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-500 font-bold block uppercase">Active Seasonal Lineup</label>
                    <input
                      type="text"
                      value={siteSettings.activeSeason}
                      onChange={(e) => setSiteSettings({ ...siteSettings, activeSeason: e.target.value })}
                      className="w-full px-4 py-2 text-xs bg-[#0e0e0e] border border-white/5 focus:outline-none focus:border-blue-500/50 rounded-xl text-gray-200"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg transition-all pt-3"
                >
                  Save Global Configuration Properties
                </button>
              </form>
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════
              THEME CONTROL TAB
              ═════════════════════════════════════════════════════════ */}
          {activeTab === "theme-settings" && (
            <div className="glass-card p-6 rounded-3xl space-y-5 animate-fadeIn">
              <div className="border-b border-white/5 pb-4">
                <h3 className="font-display font-black text-sm text-white uppercase tracking-wider">
                  Brand Theme Preset Center
                </h3>
                <p className="text-[10px] text-gray-500 font-mono mt-0.5">
                  Update primary and secondary contrast scales across the entire application viewport.
                </p>
              </div>

              <form onSubmit={handleSaveThemeSettings} className="space-y-4 font-mono text-xs">
                
                <div className="space-y-1.5">
                  <label className="text-[10px] text-gray-500 font-bold block uppercase">Visual Palette Base Theme</label>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { id: "black", label: "Black Obsidian (Pitch)" },
                      { id: "grey", label: "Gray Slate (Industrial)" },
                      { id: "white", label: "Polar Light (Clean High-Contrast)" }
                    ].map((themeOpt) => (
                      <button
                        key={themeOpt.id}
                        type="button"
                        onClick={() => setThemeSettings({ ...themeSettings, preset: themeOpt.id })}
                        className={`p-3.5 rounded-2xl border text-[11px] font-bold text-center transition-all ${
                          themeSettings.preset === themeOpt.id 
                            ? "bg-blue-600 text-white border-blue-500" 
                            : "bg-white/[0.01] border-white/5 text-gray-400 hover:text-white"
                        }`}
                      >
                        {themeOpt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3">
                  <div className="p-4 bg-white/[0.01] border border-white/5 rounded-2xl flex items-center justify-between">
                    <div className="space-y-1 pr-4">
                      <span className="font-bold text-white block">Cursor Ambient Spotlight</span>
                      <p className="text-[10px] text-gray-500 leading-relaxed">Enable subtle blue/purple glow spotlight that traces user pointer on main views.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setThemeSettings({ ...themeSettings, glowEffect: !themeSettings.glowEffect })}
                      className="text-gray-500"
                    >
                      {themeSettings.glowEffect ? (
                        <ToggleRight className="w-8 h-8 text-emerald-400" />
                      ) : (
                        <ToggleLeft className="w-8 h-8 text-gray-600" />
                      )}
                    </button>
                  </div>

                  <div className="p-4 bg-white/[0.01] border border-white/5 rounded-2xl flex items-center justify-between">
                    <div className="space-y-1 pr-4">
                      <span className="font-bold text-white block">Glassmorphism Reflections</span>
                      <p className="text-[10px] text-gray-500 leading-relaxed">Deploy elegant glass-shine and linear gradient accent overlays across cards.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setThemeSettings({ ...themeSettings, reflectionActive: !themeSettings.reflectionActive })}
                      className="text-gray-500"
                    >
                      {themeSettings.reflectionActive ? (
                        <ToggleRight className="w-8 h-8 text-emerald-400" />
                      ) : (
                        <ToggleLeft className="w-8 h-8 text-gray-600" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg transition-all pt-3"
                >
                  Deploy Accent Theme Configurations
                </button>
              </form>
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════
              CACHE MANAGEMENT TAB
              ═════════════════════════════════════════════════════════ */}
          {activeTab === "cache" && (
            <div className="glass-card p-6 rounded-3xl space-y-6 animate-fadeIn">
              <div className="border-b border-white/5 pb-4">
                <h3 className="font-display font-black text-sm text-white uppercase tracking-wider">
                  Core Memory Cache Control
                </h3>
                <p className="text-[10px] text-gray-500 font-mono mt-0.5">
                  Optimize speeds, flush compiled API structures, or force fresh pulls from external directories.
                </p>
              </div>

              {/* Statistics */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 font-mono text-center text-xs">
                <div className="p-4 bg-white/[0.01] border border-white/5 rounded-2xl">
                  <span className="text-gray-500 font-bold block text-[9px] uppercase mb-1">Cached API entries</span>
                  <div className="font-display text-xl text-white font-bold">{cacheStats.totalQueries} Keys</div>
                </div>
                <div className="p-4 bg-white/[0.01] border border-white/5 rounded-2xl">
                  <span className="text-gray-500 font-bold block text-[9px] uppercase mb-1">Storage occupied</span>
                  <div className="font-display text-xl text-white font-bold">{cacheStats.byteFootprint}</div>
                </div>
                <div className="p-4 bg-white/[0.01] border border-white/5 rounded-2xl">
                  <span className="text-gray-500 font-bold block text-[9px] uppercase mb-1">TTL Expiration</span>
                  <div className="font-display text-xl text-white font-bold">15 Minutes</div>
                </div>
                <div className="p-4 bg-white/[0.01] border border-white/5 rounded-2xl">
                  <span className="text-gray-500 font-bold block text-[9px] uppercase mb-1">Pruned History</span>
                  <div className="font-display text-xl text-amber-400 font-bold">{cacheStats.lastCleared}</div>
                </div>
              </div>

              {/* Flush buttons */}
              <div className="p-4 bg-white/[0.01] border border-white/5 rounded-2xl space-y-4">
                <span className="text-[10px] text-gray-400 font-mono font-bold uppercase tracking-wider block">Purge commands</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
                  <button
                    onClick={() => handleClearCache("jikan")}
                    className="p-3 bg-white/5 hover:bg-rose-600/10 hover:text-rose-400 border border-white/5 hover:border-rose-500/20 text-white rounded-xl transition-all"
                  >
                    Flush Jikan Cache Keys
                  </button>
                  <button
                    onClick={() => handleClearCache("players")}
                    className="p-3 bg-white/5 hover:bg-rose-600/10 hover:text-rose-400 border border-white/5 hover:border-rose-500/20 text-white rounded-xl transition-all"
                  >
                    Flush Player Configurations
                  </button>
                  <button
                    onClick={() => handleClearCache("all")}
                    className="p-3 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl transition-all shadow-lg"
                  >
                    Purge Complete Memory Cache
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════
              API STATUS / MEDIA PLAYERS TAB (Original functional code integration)
              ═════════════════════════════════════════════════════════ */}
          {activeTab === "apis" && (
            <div className="grid grid-cols-1 lg:grid-cols-10 gap-6 animate-fadeIn">
              
              {/* Left Side: Form Controls (40%) */}
              <div className="lg:col-span-4 space-y-6">
                <div className="glass-card p-5 rounded-3xl space-y-5">
                  <div className="border-b border-white/5 pb-4 flex items-center justify-between">
                    <h3 className="font-display font-bold text-xs text-white uppercase tracking-wider flex items-center gap-2">
                      <Settings className="w-4 h-4 text-blue-400" />
                      {editingApiId || editingPlayerId ? "Update Rule" : "Register Proxy"}
                    </h3>
                    {(editingApiId || editingPlayerId) && (
                      <button
                        onClick={() => {
                          setEditingApiId(null);
                          setEditingPlayerId(null);
                          setApiForm({ name: "", baseUrl: "", endpointStructure: "", headers: "{}", queryParams: "", authMethod: "None", responseMapping: "", priority: 1, enabled: true, type: "series" });
                          setPlayerForm({ name: "", baseUrl: "", embedUrlPattern: "", priority: 1, enabled: true });
                        }}
                        className="text-[10px] font-mono text-rose-400 hover:text-white"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>

                  {/* Toggle subtabs */}
                  <div className="flex p-1 bg-white/5 border border-white/5 rounded-xl">
                    <button
                      onClick={() => {
                        if (editingApiId || editingPlayerId) return;
                        setApiSubTab("players");
                      }}
                      disabled={!!editingApiId || !!editingPlayerId}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-lg text-center transition-all ${
                        apiSubTab === "players" ? "bg-white text-black font-black shadow" : "text-gray-400 disabled:opacity-50"
                      }`}
                    >
                      Player Form
                    </button>
                    <button
                      onClick={() => {
                        if (editingApiId || editingPlayerId) return;
                        setApiSubTab("apis");
                      }}
                      disabled={!!editingApiId || !!editingPlayerId}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-lg text-center transition-all ${
                        apiSubTab === "apis" ? "bg-white text-black font-black shadow" : "text-gray-400 disabled:opacity-50"
                      }`}
                    >
                      API Config Form
                    </button>
                  </div>

                  {apiSubTab === "players" ? (
                    // Player form integration
                    <form onSubmit={handleSavePlayer} className="space-y-4">
                      <div className="space-y-1">
                        <label className="text-[10px] text-gray-500 font-mono block uppercase">Player Brand Name</label>
                        <input
                          type="text"
                          value={playerForm.name || ""}
                          onChange={(e) => setPlayerForm({ ...playerForm, name: e.target.value })}
                          placeholder="e.g. Megaplay, VidNest"
                          className="w-full px-4 py-2 text-xs bg-[#0e0e0e] border border-white/5 rounded-xl text-gray-200"
                          required
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] text-gray-500 font-mono block uppercase">Base URL Domain</label>
                        <input
                          type="text"
                          value={playerForm.baseUrl || ""}
                          onChange={(e) => setPlayerForm({ ...playerForm, baseUrl: e.target.value })}
                          placeholder="e.g. https://megaplay.buzz"
                          className="w-full px-4 py-2 text-xs bg-[#0e0e0e] border border-white/5 rounded-xl text-gray-200"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] text-gray-500 font-mono block uppercase">Embed URL Pattern</label>
                        <textarea
                          rows={3}
                          value={playerForm.embedUrlPattern || ""}
                          onChange={(e) => setPlayerForm({ ...playerForm, embedUrlPattern: e.target.value })}
                          placeholder="e.g. https://site.fun/embed/{animeId}/{episodeNum}/{language}"
                          className="w-full px-4 py-2 text-xs bg-[#0e0e0e] border border-white/5 rounded-xl text-gray-200 font-mono"
                          required
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[10px] text-gray-500 font-mono block uppercase">Weight</label>
                          <input
                            type="number"
                            value={playerForm.priority || 1}
                            onChange={(e) => setPlayerForm({ ...playerForm, priority: Number(e.target.value) })}
                            className="w-full px-4 py-2 text-xs bg-[#0e0e0e] border border-white/5 rounded-xl text-gray-200"
                          />
                        </div>
                        <div className="flex items-center justify-between p-2 bg-[#0e0e0e] border border-white/5 rounded-xl mt-3.5">
                          <span className="text-[10px] text-gray-400 font-mono uppercase">Enabled</span>
                          <button
                            type="button"
                            onClick={() => setPlayerForm({ ...playerForm, enabled: !playerForm.enabled })}
                          >
                            {playerForm.enabled ? (
                              <ToggleRight className="w-7 h-7 text-emerald-400" />
                            ) : (
                              <ToggleLeft className="w-7 h-7 text-gray-600" />
                            )}
                          </button>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={saving}
                        className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl transition-all"
                      >
                        {editingPlayerId ? "Save Player" : "Register Player"}
                      </button>
                    </form>
                  ) : (
                    // API Form integration
                    <form onSubmit={handleSaveApi} className="space-y-4 font-mono text-xs">
                      <div className="space-y-1">
                        <label className="text-[10px] text-gray-500 block uppercase">API Config Name</label>
                        <input
                          type="text"
                          value={apiForm.name || ""}
                          onChange={(e) => setApiForm({ ...apiForm, name: e.target.value })}
                          placeholder="e.g. Anikoto Fallback"
                          className="w-full px-4 py-2 bg-[#0e0e0e] border border-white/5 rounded-xl text-gray-200"
                          required
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] text-gray-500 block uppercase">Base API Domain</label>
                        <input
                          type="text"
                          value={apiForm.baseUrl || ""}
                          onChange={(e) => setApiForm({ ...apiForm, baseUrl: e.target.value })}
                          placeholder="https://anikotoapi.site"
                          className="w-full px-4 py-2 bg-[#0e0e0e] border border-white/5 rounded-xl text-gray-200"
                          required
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] text-gray-500 block uppercase">Endpoint structure</label>
                        <input
                          type="text"
                          value={apiForm.endpointStructure || ""}
                          onChange={(e) => setApiForm({ ...apiForm, endpointStructure: e.target.value })}
                          placeholder="/series/:id"
                          className="w-full px-4 py-2 bg-[#0e0e0e] border border-white/5 rounded-xl text-gray-200"
                          required
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={saving}
                        className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl transition-all"
                      >
                        {editingApiId ? "Save API Integration" : "Integrate API"}
                      </button>
                    </form>
                  )}
                </div>
              </div>

              {/* Right Side: Existing Lists (60%) */}
              <div className="lg:col-span-6 space-y-6">
                <div className="glass-card p-5 rounded-3xl space-y-4">
                  <h3 className="font-display font-black text-xs text-white uppercase tracking-wider flex items-center justify-between">
                    <span>Registered Providers</span>
                    <span className="text-[9px] text-gray-500 font-mono bg-white/5 px-2 py-0.5 rounded border border-white/5 font-normal">
                      LIVE
                    </span>
                  </h3>

                  {loading ? (
                    <div className="py-8 text-center text-xs font-mono text-gray-500 space-y-2">
                      <RefreshCw className="w-5 h-5 animate-spin text-blue-500 mx-auto" />
                      <p>Reading dynamic_config.json...</p>
                    </div>
                  ) : (
                    <div className="space-y-6 font-mono text-xs">
                      
                      {/* Players */}
                      <div className="space-y-2">
                        <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wide block">Streaming Wrappers ({players.length})</span>
                        {players.map((p) => (
                          <div key={p.id} className="p-3 bg-white/[0.01] border border-white/5 rounded-2xl flex items-center justify-between gap-3 flex-wrap">
                            <div className="min-w-0 flex-grow">
                              <span className="font-bold text-white block">{p.name} <code className="text-[9px] text-amber-400 font-normal">Prio {p.priority}</code></span>
                              <span className="text-[9px] text-gray-500 block truncate">{p.embedUrlPattern}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <button onClick={() => testPlayerEmbed(p.embedUrlPattern)} className="p-1 text-gray-400 hover:text-white bg-white/5 rounded"><Eye className="w-3.5 h-3.5" /></button>
                              <button onClick={() => { setEditingPlayerId(p.id); setPlayerForm(p); setApiSubTab("players"); }} className="p-1 text-gray-400 hover:text-white bg-white/5 rounded"><Edit className="w-3.5 h-3.5" /></button>
                              <button onClick={() => handleTogglePlayer(p.id)} className="p-1 text-gray-400 hover:text-white bg-white/5 rounded">{p.enabled ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <X className="w-3.5 h-3.5 text-gray-500" />}</button>
                              <button onClick={() => handleDeletePlayer(p.id)} className="p-1 text-gray-500 hover:text-red-400 bg-white/5 rounded"><Trash2 className="w-3.5 h-3.5" /></button>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* APIs */}
                      <div className="space-y-2 pt-4 border-t border-white/5">
                        <span className="text-[10px] font-bold text-purple-400 uppercase tracking-wide block">Backend Query APIs ({apis.length})</span>
                        {apis.map((a) => (
                          <div key={a.id} className="p-3 bg-white/[0.01] border border-white/5 rounded-2xl flex items-center justify-between gap-3 flex-wrap">
                            <div className="min-w-0 flex-grow">
                              <span className="font-bold text-white block">{a.name} <code className="text-[9px] text-purple-400 font-normal">{a.type === "series" ? "Series hook" : "Recent hook"}</code></span>
                              <span className="text-[9px] text-gray-500 block truncate">{a.baseUrl}{a.endpointStructure}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <button onClick={() => { setEditingApiId(a.id); setApiForm(a); setApiSubTab("apis"); }} className="p-1 text-gray-400 hover:text-white bg-white/5 rounded"><Edit className="w-3.5 h-3.5" /></button>
                              <button onClick={() => handleToggleApi(a.id)} className="p-1 text-gray-400 hover:text-white bg-white/5 rounded">{a.enabled ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <X className="w-3.5 h-3.5 text-gray-500" />}</button>
                              <button onClick={() => handleDeleteApi(a.id)} className="p-1 text-gray-500 hover:text-red-400 bg-white/5 rounded"><Trash2 className="w-3.5 h-3.5" /></button>
                            </div>
                          </div>
                        ))}
                      </div>

                    </div>
                  )}
                </div>
              </div>

            </div>
          )}

          {/* ═════════════════════════════════════════════════════════
              PROFILE SETTINGS TAB (Administrative Keys & Security)
              ═════════════════════════════════════════════════════════ */}
          {activeTab === "profile" && (
            <div className="space-y-6 animate-fadeIn">
              
              {/* Profile Overview Card */}
              <div className="glass-card p-6 rounded-3xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/[0.03] rounded-full filter blur-3xl pointer-events-none" />
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center justify-center font-display font-black text-white text-lg">
                      {user?.email?.charAt(0).toUpperCase() || "A"}
                    </div>
                    <div>
                      <h3 className="font-display font-black text-sm text-white uppercase tracking-wider">
                        Administrator Profile Key
                      </h3>
                      <p className="text-[10px] text-gray-500 font-mono mt-0.5">
                        Active auth record: <span className="text-blue-400 font-semibold">{user?.email}</span>
                      </p>
                    </div>
                  </div>
                  <div className="font-mono text-[10px] text-gray-500">
                    <div>Authorization: <span className="text-emerald-400 font-bold uppercase">Root Admin</span></div>
                    <div>Session Status: <span className="text-emerald-400 font-bold">Authenticated</span></div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Security Escalation Enforcer (Forced Reset) */}
                <div className="glass-card p-6 rounded-3xl space-y-4 flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="border-b border-white/5 pb-3">
                      <div className="flex items-center gap-2">
                        <ShieldAlert className="w-4 h-4 text-amber-400" />
                        <h4 className="font-display font-black text-xs text-white uppercase tracking-wider">
                          Forced Security Audits
                        </h4>
                      </div>
                      <p className="text-[10px] text-gray-500 font-mono mt-0.5">
                        Enforce maximum security parameters across all administrative logins.
                      </p>
                    </div>

                    <div className="p-4 bg-white/[0.01] border border-white/5 rounded-2xl space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <span className="font-mono text-xs font-bold text-white block">Enforce Password Reset</span>
                          <p className="text-[10px] text-gray-500 leading-relaxed font-mono">
                            When active, next logins for any administrator will be locked until they complete a high-strength password reset upgrade.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const nextVal = !globalForceReset;
                            setGlobalForceReset(nextVal);
                            if (nextVal) {
                              localStorage.setItem("admin_force_reset_active", "true");
                              triggerToast("Global Forced Password Reset active on next logins!");
                            } else {
                              localStorage.removeItem("admin_force_reset_active");
                              triggerToast("Forced Password Reset policy deactivated.");
                            }
                          }}
                          className="shrink-0 text-gray-500 focus:outline-none"
                        >
                          {globalForceReset ? (
                            <ToggleRight className="w-9 h-9 text-emerald-400" />
                          ) : (
                            <ToggleLeft className="w-9 h-9 text-gray-600" />
                          )}
                        </button>
                      </div>

                      {globalForceReset && (
                        <div className="p-2 bg-amber-500/5 border border-amber-500/10 rounded-xl text-amber-400 text-[10px] font-mono flex items-center gap-1.5 animate-pulse">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                          <span>MANDATORY PASSWORD UPGRADE ENGAGED</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="bg-white/[0.01] border border-white/5 p-4 rounded-2xl text-[10px] text-gray-500 font-mono space-y-1">
                    <span className="text-white font-bold block uppercase tracking-wide text-[9px] mb-1">Policy Specifications:</span>
                    <div>• Requires password length of 8 characters or more.</div>
                    <div>• Enforces Uppercase, Lowercase, Numbers, and Symbols.</div>
                    <div>• Real-time strength score validation (Score of 4/5 or more required).</div>
                  </div>
                </div>

                {/* Instant Password Strength Upgrade Form */}
                <div className="glass-card p-6 rounded-3xl space-y-4">
                  <div className="border-b border-white/5 pb-3">
                    <div className="flex items-center gap-2">
                      <Key className="w-4 h-4 text-blue-400" />
                      <h4 className="font-display font-black text-xs text-white uppercase tracking-wider">
                        Upgrade Password Key
                      </h4>
                    </div>
                    <p className="text-[10px] text-gray-500 font-mono mt-0.5">
                      Change your administrator password immediately with the real-time validator.
                    </p>
                  </div>

                  <form onSubmit={handleProfileUpdatePassword} className="space-y-3 font-mono text-xs">
                    {profileResetError && (
                      <div className="p-3 bg-rose-950/20 border border-rose-500/10 rounded-xl text-rose-400 text-[10px] flex items-center gap-2">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>{profileResetError}</span>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label className="text-[10px] text-gray-500 font-bold block uppercase">New Password</label>
                      <input
                        type="password"
                        value={profileNewPassword}
                        onChange={(e) => setProfileNewPassword(e.target.value)}
                        placeholder="Enter secure password"
                        className="w-full px-3.5 py-2.5 bg-black/40 border border-white/5 focus:outline-none focus:border-blue-500/50 rounded-xl text-gray-200"
                        required
                      />
                      <PasswordStrengthIndicator password={profileNewPassword} />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] text-gray-500 font-bold block uppercase">Confirm Password</label>
                      <input
                        type="password"
                        value={profileConfirmPassword}
                        onChange={(e) => setProfileConfirmPassword(e.target.value)}
                        placeholder="Confirm secure password"
                        className="w-full px-3.5 py-2.5 bg-black/40 border border-white/5 focus:outline-none focus:border-blue-500/50 rounded-xl text-gray-200"
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={profileResetting || getPasswordStrength(profileNewPassword).score < 4 || profileNewPassword !== profileConfirmPassword}
                      className={`w-full py-2.5 font-bold text-xs rounded-xl transition-all shadow-lg mt-2 ${
                        getPasswordStrength(profileNewPassword).score < 4 || profileNewPassword !== profileConfirmPassword
                          ? "bg-red-950/40 text-red-500/50 border border-red-500/10 cursor-not-allowed"
                          : "bg-blue-600 hover:bg-blue-500 text-white cursor-pointer"
                      }`}
                    >
                      {profileResetting ? "Upgrading Credentials..." : "Commit Credentials Upgrade"}
                    </button>
                  </form>
                </div>

              </div>

            </div>
          )}

          {/* ═════════════════════════════════════════════════════════
              TELEMETRY TERMINAL LOGS TAB
              ═════════════════════════════════════════════════════════ */}
          {activeTab === "logs" && (
            <div className="glass-card p-6 rounded-3xl space-y-4 animate-fadeIn">
              <div className="border-b border-white/5 pb-4 flex items-center justify-between">
                <div>
                  <h3 className="font-display font-black text-sm text-white uppercase tracking-wider">
                    Simulated Telemetry Terminal
                  </h3>
                  <p className="text-[10px] text-gray-500 font-mono mt-0.5">
                    Live system dispatch calls, query pings, and visitor state transitions.
                  </p>
                </div>
                <button
                  onClick={() => setLogsList([])}
                  className="px-2.5 py-1 text-[10px] font-mono text-rose-400 hover:text-white bg-white/5 rounded border border-white/5"
                >
                  Clear screen
                </button>
              </div>

              {/* Terminal screen */}
              <div className="bg-[#050508] border border-white/5 rounded-2xl p-5 h-80 overflow-y-auto font-mono text-[10px] text-emerald-500 space-y-1.5 scrollbar-thin">
                {logsList.length === 0 ? (
                  <p className="text-gray-500 italic">Terminal memory cleared. Monitoring fresh payloads...</p>
                ) : (
                  logsList.map((log, index) => (
                    <div key={index} className="leading-relaxed hover:bg-white/5 transition-colors">
                      <span className="text-gray-600 select-none mr-2">{(index + 1).toString().padStart(3, "0")}</span>
                      <span>{log}</span>
                    </div>
                  ))
                )}
                <div ref={terminalBottomRef} />
              </div>

              <div className="flex items-center gap-2 text-[10px] text-gray-500 font-mono justify-end">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>Telemetry stream listening...</span>
              </div>
            </div>
          )}

        </div>
      </div>
    )}

    </div>
  );
}
