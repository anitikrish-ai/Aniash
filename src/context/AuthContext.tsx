import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { User, onAuthStateChanged } from "firebase/auth";
import { auth, syncWatchHistory } from "../firebase";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  isAdmin: false,
});

export const useAuth = () => useContext(AuthContext);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        // Automatically sync history when a user logs in / state restores
        await syncWatchHistory(currentUser.uid);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Admin criteria: production is "anitikrish@gmail.com". 
  // In sandbox / development preview environments, we also authorize the active tester "zkrish6789@gmail.com" for continuous integration.
  const isStagingEnv = typeof window !== "undefined" && (
    window.location.hostname.includes("localhost") || 
    window.location.hostname.includes("127.0.0.1") || 
    window.location.hostname.includes("ais-dev") ||
    window.location.hostname.includes("ais-pre")
  );

  const isAdmin = user !== null && (
    user.email?.toLowerCase() === "anitikrish@gmail.com" ||
    (isStagingEnv && user.email?.toLowerCase() === "zkrish6789@gmail.com")
  );

  return (
    <AuthContext.Provider value={{ user, loading, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
}
