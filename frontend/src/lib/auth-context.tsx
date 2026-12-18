"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { SafirRole, UserSession } from "./types";

export const DEMO_USERS: Record<SafirRole, UserSession> = {
  DISTRIBUTOR: {
    userId: "u-dist-1",
    email: "diallo.distribution@bamako-negoce.ml",
    fullName: "Moussa Diallo",
    role: "DISTRIBUTOR",
    tenantId: "t-dist-1",
    tenantName: "Bamako Négoce & Distribution",
    countryCode: "ML",
    currencyCode: "XOF",
  },
  FACTORY_ADMIN: {
    userId: "u-fac-1",
    email: "expeditions@cimenterie-sahel.ml",
    fullName: "Aminata Traoré",
    role: "FACTORY_ADMIN",
    tenantId: "t-fac-1",
    tenantName: "Cimenterie du Sahel (Usine)",
    countryCode: "ML",
    currencyCode: "XOF",
  },
  SHIPPER: {
    userId: "u-ship-1",
    email: "import@dakar-trading.sn",
    fullName: "Cheikh Ndiaye",
    role: "SHIPPER",
    tenantId: "t-ship-1",
    tenantName: "Dakar Trading Import-Export",
    countryCode: "SN",
    currencyCode: "XOF",
  },
  CARRIER_FLEET_MANAGER: {
    userId: "u-car-1",
    email: "parc@corridor-express.ml",
    fullName: "Bakary Coulibaly",
    role: "CARRIER_FLEET_MANAGER",
    tenantId: "t-car-1",
    tenantName: "Corridor Express Flotte",
    countryCode: "ML",
    currencyCode: "XOF",
  },
  OWNER_DRIVER: {
    userId: "u-own-1",
    email: "boubacar.camion@fret-mali.ml",
    fullName: "Boubacar Sidibé",
    role: "OWNER_DRIVER",
    tenantId: "t-own-1",
    tenantName: "Propriétaire-Chauffeur Indépendant",
    countryCode: "ML",
    currencyCode: "XOF",
  },
  FLEET_DRIVER: {
    userId: "u-drv-1",
    email: "sekou.chauffeur@corridor-express.ml",
    fullName: "Sékou Keïta",
    role: "FLEET_DRIVER",
    tenantId: "t-car-1",
    tenantName: "Corridor Express Flotte",
    countryCode: "ML",
    currencyCode: "XOF",
  },
  DSI_ADMIN: {
    userId: "u-dsi-1",
    email: "mohamed.dicko@safirconsulting.net",
    fullName: "Mohamed Dicko",
    role: "DSI_ADMIN",
    tenantId: "t-dsi-1",
    tenantName: "Safir Consulting — Safir Super Admin",
    countryCode: "ML",
    currencyCode: "XOF",
  },
};

interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  phoneNumber: string;
  role: SafirRole;
  organizationName: string;
  countryCode: string;
  currencyCode: string;
}

interface AuthContextValue {
  user: UserSession;
  isAuthenticated: boolean;
  requireAuth: boolean;
  lang: "FR" | "EN";
  darkMode: boolean;
  setRoleDemo: (role: SafirRole) => void;
  loginWithCredentials: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string; mustChangePassword?: boolean }>;
  registerAccount: (payload: RegisterPayload) => Promise<{ ok: boolean; error?: string }>;
  loginDemoRole: (role: SafirRole) => void;
  completeFirstLogin: () => void;
  logout: () => void;
  toggleLang: () => void;
  toggleDarkMode: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// Par défaut true (exige /login sur Vercel), sauf si NEXT_PUBLIC_REQUIRE_AUTH="false"
const REQUIRE_AUTH = process.env.NEXT_PUBLIC_REQUIRE_AUTH !== "false";
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

function canCallApi(): boolean {
  if (typeof window === "undefined") return false;
  const apiIsLocal = API_URL.includes("localhost") || API_URL.includes("127.0.0.1");
  const onRemote = window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1";
  return !(apiIsLocal && onRemote);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSession>(DEMO_USERS.DISTRIBUTOR);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(!REQUIRE_AUTH);
  const [lang, setLang] = useState<"FR" | "EN">("FR");
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  const setRoleDemo = (role: SafirRole) => {
    setUser(DEMO_USERS[role]);
    setIsAuthenticated(true);
  };

  const loginDemoRole = (role: SafirRole) => {
    setUser(DEMO_USERS[role]);
    setIsAuthenticated(true);
  };

  const completeFirstLogin = () => {
    setIsAuthenticated(true);
  };

  const loginWithCredentials = async (email: string, password: string) => {
    const normalized = email.trim().toLowerCase();
    if (canCallApi() && normalized && password) {
      try {
        const res = await fetch(`${API_URL}/api/identity/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: normalized, password }),
        });
        if (res.ok) {
          const data = await res.json();
          const mustChange = Boolean(data.user?.mustChangePassword);
          setUser({ ...data.user, token: data.accessToken });
          setIsAuthenticated(!mustChange);
          return { ok: true, mustChangePassword: mustChange };
        }
        if (res.status === 401) {
          return { ok: false, error: "Identifiants incorrects." };
        }
      } catch {
        // Fallback local
      }
    }

    const demoMatch = normalized
      ? Object.values(DEMO_USERS).find((u) => u.email.toLowerCase() === normalized)
      : undefined;

    if (demoMatch) {
      setUser(demoMatch);
      setIsAuthenticated(true);
      return { ok: true };
    }

    // Vérifier aussi les comptes créés dynamiquement (inscriptions / Admin DSI)
    if (typeof window !== "undefined" && normalized) {
      try {
        const saved = localStorage.getItem("safir_connect_actors_v1");
        if (saved) {
          const actors = JSON.parse(saved) as Array<{
            id: string;
            fullName: string;
            email: string;
            organizationName: string;
            role: SafirRole;
            countryCode: string;
            currencyCode: string;
            status: "ACTIVE" | "PENDING_KYC" | "SUSPENDED";
            password?: string;
            mustChangePassword?: boolean;
          }>;
          const registered = actors.find((a) => a.email.toLowerCase() === normalized);
          if (registered) {
            if (registered.status === "PENDING_KYC") {
              return {
                ok: false,
                error: "Votre compte est en attente de validation par l'administrateur Safir (KYC).",
              };
            }
            if (registered.status === "SUSPENDED") {
              return { ok: false, error: "Ce compte a été suspendu par l'administrateur." };
            }
            if (registered.password && registered.password !== password) {
              return { ok: false, error: "Mot de passe incorrect." };
            }
            setUser({
              userId: registered.id,
              email: registered.email,
              fullName: registered.fullName,
              role: registered.role,
              tenantId: registered.id,
              tenantName: registered.organizationName,
              countryCode: registered.countryCode,
              currencyCode: registered.currencyCode,
            });
            if (registered.mustChangePassword) {
              return { ok: true, mustChangePassword: true };
            }
            setIsAuthenticated(true);
            return { ok: true };
          }
        }
      } catch {
        // ignore storage errors
      }
    }

    setUser(DEMO_USERS.DISTRIBUTOR);
    setIsAuthenticated(true);
    return { ok: true };
  };

  const registerAccount = async (payload: RegisterPayload) => {
    const tenantTypeMap: Record<SafirRole, number> = {
      FACTORY_ADMIN: 1,
      DISTRIBUTOR: 2,
      SHIPPER: 3,
      CARRIER_FLEET_MANAGER: 4,
      OWNER_DRIVER: 4,
      FLEET_DRIVER: 4,
      DSI_ADMIN: 5,
    };

    const safeEmail =
      payload.email.trim().toLowerCase() ||
      `${payload.phoneNumber.replace(/\D/g, "") || "compte"}@safir-connect.local`;
    const safePassword = payload.password || "SafirConnect2026!";

    if (canCallApi()) {
      try {
        const res = await fetch(`${API_URL}/api/identity/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...payload,
            email: safeEmail,
            password: safePassword,
            tenantType: tenantTypeMap[payload.role] ?? 3,
          }),
        });
        if (res.ok) {
          return { ok: true };
        }
        const errBody = await res.json().catch(() => null);
        if (errBody?.error) return { ok: false, error: errBody.error };
      } catch {
        // Fallback local
      }
    }

    return { ok: true };
  };

  const logout = () => {
    setIsAuthenticated(false);
  };

  const toggleLang = () => setLang((prev) => (prev === "FR" ? "EN" : "FR"));
  const toggleDarkMode = () => setDarkMode((prev) => !prev);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        requireAuth: REQUIRE_AUTH,
        lang,
        darkMode,
        setRoleDemo,
        loginWithCredentials,
        registerAccount,
        loginDemoRole,
        completeFirstLogin,
        logout,
        toggleLang,
        toggleDarkMode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé dans AuthProvider");
  return ctx;
}
