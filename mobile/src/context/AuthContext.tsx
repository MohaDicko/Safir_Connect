import React, { createContext, useContext, useState } from "react";
import { DriverRole, DriverSession } from "../types";
import { API_BASE_URL } from "../services/offlineSync";

interface AuthContextValue {
  session: DriverSession | null;
  lang: "FR" | "EN";
  toggleLang: () => void;
  loginDemo: (role: DriverRole) => void;
  loginWithApi: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DEMO_SESSIONS: Record<DriverRole, DriverSession> = {
  FLEET_DRIVER: {
    userId: "drv-fleet-1",
    email: "amadou.traore@corridor-express.ml",
    fullName: "Amadou Traoré",
    role: "FLEET_DRIVER",
    carrierName: "Corridor Express Flotte",
  },
  OWNER_DRIVER: {
    userId: "drv-owner-1",
    email: "sidibe.transport@ml.safir",
    fullName: "Moussa Sidibé",
    role: "OWNER_DRIVER",
    carrierName: "Propriétaire-Chauffeur Sidibé",
  },
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<DriverSession | null>(null);
  const [lang, setLang] = useState<"FR" | "EN">("FR");

  const toggleLang = () => setLang((l) => (l === "FR" ? "EN" : "FR"));
  const loginDemo = (role: DriverRole) => setSession(DEMO_SESSIONS[role]);
  const logout = () => setSession(null);

  const loginWithApi = async (email: string, password: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/identity/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      if (!res.ok) {
        return { ok: false, error: lang === "FR" ? "Identifiants invalides." : "Invalid credentials." };
      }
      const data = await res.json();
      const role = (data.user?.role === "OWNER_DRIVER" ? "OWNER_DRIVER" : "FLEET_DRIVER") as DriverRole;
      setSession({
        userId: data.user?.id ?? "api-drv",
        email: data.user?.email ?? email,
        fullName: data.user?.fullName ?? "Chauffeur",
        role,
        carrierName: data.user?.tenantName ?? "Safir Transport",
        token: data.accessToken,
      });
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: lang === "FR" ? "Serveur injoignable — utilisez l'accès démo." : "Server unreachable — use demo access.",
      };
    }
  };

  return (
    <AuthContext.Provider value={{ session, lang, toggleLang, loginDemo, loginWithApi, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useDriverAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useDriverAuth must be used inside AuthProvider");
  return ctx;
}
