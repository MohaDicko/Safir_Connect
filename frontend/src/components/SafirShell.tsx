"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import safirLogo from "../../logo safir.png";
import {
  Building2,
  LayoutDashboard,
  LogOut,
  Moon,
  PackageCheck,
  Search,
  ShieldCheck,
  Sun,
  Truck,
  UserCheck,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { translations } from "@/lib/i18n";
import { useStore } from "@/lib/store-context";
import { SafirRole } from "@/lib/types";

const ROLE_LABELS: Record<SafirRole, { fr: string; en: string; portalFr: string; portalEn: string; badgeClass: string }> = {
  DISTRIBUTOR: {
    fr: "Distributeur Agréé",
    en: "Authorized Distributor",
    portalFr: "Portail Distributeur",
    portalEn: "Distributor Portal",
    badgeClass: "bg-[#1260EC]/15 text-[#1260EC] border-[#1260EC]/30",
  },
  FACTORY_ADMIN: {
    fr: "Usine / Site Industriel",
    en: "Factory / Industrial Site",
    portalFr: "Portail Usine",
    portalEn: "Factory Portal",
    badgeClass: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-500/30",
  },
  SHIPPER: {
    fr: "Donneur d'Ordre (Chargeur)",
    en: "Shipper / Cargo Owner",
    portalFr: "Portail Donneur d'Ordre",
    portalEn: "Shipper Portal",
    badgeClass: "bg-[#F7931E]/15 text-[#F7931E] border-[#F7931E]/30",
  },
  CARRIER_FLEET_MANAGER: {
    fr: "Armateur / Chef de Parc",
    en: "Carrier / Fleet Manager",
    portalFr: "Portail Transporteur (Armateur)",
    portalEn: "Carrier Portal (Fleet)",
    badgeClass: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  },
  OWNER_DRIVER: {
    fr: "Propriétaire-Chauffeur",
    en: "Owner-Driver",
    portalFr: "Portail Propriétaire-Chauffeur",
    portalEn: "Owner-Driver Portal",
    badgeClass: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  },
  FLEET_DRIVER: {
    fr: "Chauffeur Flotte",
    en: "Fleet Driver",
    portalFr: "Portail Chauffeur",
    portalEn: "Driver Portal",
    badgeClass: "bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30",
  },
  DSI_ADMIN: {
    fr: "Tour de Contrôle DSI",
    en: "DSI Control Tower",
    portalFr: "Tour de Contrôle · Super Admin",
    portalEn: "Control Tower · Super Admin",
    badgeClass: "bg-[#0A1F44] text-white border-[#1260EC]/40",
  },
};

export function SafirShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, requireAuth, lang, darkMode, setRoleDemo, logout, toggleLang, toggleDarkMode } = useAuth();
  const { purchaseOrders, pickupOrders, transportRequests, transportOrders } = useStore();
  const t = translations[lang];

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (requireAuth && !isAuthenticated) {
      router.push("/login");
    }
  }, [requireAuth, isAuthenticated, router]);

  if (requireAuth && !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0A1F44] text-white text-sm font-semibold">
        Redirection vers Safir Connect Login...
      </div>
    );
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const items: { id: string; title: string; subtitle: string; href: string; tag: string }[] = [
      ...purchaseOrders.map((po) => ({
        id: po.id,
        title: po.orderNumber,
        subtitle: `${po.factoryName} · ${po.productName} (${po.quantityTons} t)`,
        href: "/commerce",
        tag: "BC",
      })),
      ...pickupOrders.map((be) => ({
        id: be.id,
        title: be.pickupNumber,
        subtitle: `${be.factoryCity} → ${be.distributorCity} · ${be.status}`,
        href: "/commerce",
        tag: "BE",
      })),
      ...transportRequests.map((tr) => ({
        id: tr.id,
        title: tr.requestNumber,
        subtitle: `${tr.originCity} → ${tr.destinationCity} (${tr.weightTons} t)`,
        href: "/transport",
        tag: "TR",
      })),
      ...transportOrders.map((bct) => ({
        id: bct.id,
        title: bct.transportOrderNumber,
        subtitle: `${bct.route} · ${bct.currentLocationLabel}`,
        href: "/transport",
        tag: "BCT",
      })),
    ];

    if (!q) return items.slice(0, 8);
    return items
      .filter((i) => i.title.toLowerCase().includes(q) || i.subtitle.toLowerCase().includes(q))
      .slice(0, 10);
  }, [searchQuery, purchaseOrders, pickupOrders, transportRequests, transportOrders]);

  const canSeeCommerce =
    user.role === "DISTRIBUTOR" || user.role === "FACTORY_ADMIN" || user.role === "DSI_ADMIN";
  const canSeeTransport = user.role !== "FACTORY_ADMIN";

  const navItems = [
    {
      href: "/",
      label: lang === "FR" ? "Tableau de bord" : "Dashboard",
      icon: LayoutDashboard,
      visible: true,
    },
    {
      href: "/commerce",
      label: "Safir Commerce",
      icon: Building2,
      visible: canSeeCommerce,
    },
    {
      href: "/transport",
      label: "Safir Transport",
      icon: Truck,
      visible: canSeeTransport,
    },
    {
      href: "/admin",
      label: lang === "FR" ? "Tour de Contrôle" : "Control Tower",
      icon: ShieldCheck,
      visible: user.role === "DSI_ADMIN",
    },
  ];

  return (
    <div className="min-h-screen flex bg-[var(--background)] text-[var(--foreground)]">
      {/* Sidebar Charte Tandem (#0A1F44) */}
      <aside className="w-64 shrink-0 bg-[#0A1F44] text-white flex flex-col justify-between border-r border-[#1e3a6d]">
        <div>
          <div className="px-5 py-4 border-b border-white/10 space-y-2">
            <div className="bg-white rounded-xl px-3 py-2 flex items-center justify-center shadow-sm">
              <Image
                src={safirLogo}
                alt="Safir Consulting"
                className="h-9 w-auto object-contain"
                priority
              />
            </div>
            <div className="flex items-center justify-between px-1">
              <span className="font-bold text-sm tracking-tight">
                Safir <span className="text-[#F7931E]">Connect</span>
              </span>
              <span className="text-[10px] text-slate-300">B2B · SAP-Ready</span>
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {navItems
              .filter((item) => item.visible)
              .map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition ${
                      active
                        ? "bg-[#1260EC] text-white shadow-sm"
                        : "text-slate-300 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
          </nav>
        </div>

        {/* Sélecteur de rôle Démo */}
        <div className="p-4 border-t border-white/10 space-y-2.5 bg-[#071735]">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F7931E]">
            <UserCheck className="h-3.5 w-3.5" />
            <span>{lang === "FR" ? "Profil Actif (Démo)" : "Active Role (Demo)"}</span>
          </div>
          <select
            value={user.role}
            onChange={(e) => {
              const nextRole = e.target.value as SafirRole;
              setRoleDemo(nextRole);
              if (nextRole === "DSI_ADMIN") router.push("/admin");
              else if (nextRole === "DISTRIBUTOR" || nextRole === "FACTORY_ADMIN") router.push("/commerce");
              else router.push("/transport");
            }}
            className="w-full rounded-md bg-[#0A1F44] border border-white/20 px-2.5 py-1.5 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#1260EC]"
          >
            {(Object.keys(ROLE_LABELS) as SafirRole[]).map((role) => (
              <option key={role} value={role}>
                {lang === "FR" ? ROLE_LABELS[role].fr : ROLE_LABELS[role].en}
              </option>
            ))}
          </select>
          <div className="text-[11px] text-slate-300 leading-tight">
            <div className="font-semibold text-white truncate">{user.fullName}</div>
            <div className="truncate">{user.tenantName}</div>
            <div className="text-[#F7931E] font-medium mt-0.5">
              {user.countryCode} · {user.currencyCode}
            </div>
          </div>
          <Link
            href="/login"
            onClick={() => logout()}
            className="mt-1 w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md border border-white/15 text-[11px] text-slate-200 hover:bg-white/10 transition"
          >
            <LogOut className="h-3 w-3" />
            <span>{lang === "FR" ? "Écran Login" : "Login Screen"}</span>
          </Link>
        </div>
      </aside>

      {/* Contenu principal */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-[var(--border)] bg-[var(--card)] px-6 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-300 bg-slate-100 dark:bg-[#0A1F44] px-3 py-1.5 rounded-lg border border-[var(--border)] w-80 max-w-full hover:border-[#1260EC] transition text-left"
          >
            <Search className="h-4 w-4 text-slate-400 shrink-0" />
            <span className="truncate">{t.searchPlaceholder}</span>
            <kbd className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-white dark:bg-[#122a57] border border-[var(--border)]">
              Ctrl+K
            </kbd>
          </button>

          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full border ${ROLE_LABELS[user.role].badgeClass}`}
            >
              <PackageCheck className="h-3.5 w-3.5" />
              {lang === "FR" ? ROLE_LABELS[user.role].portalFr : ROLE_LABELS[user.role].portalEn}
            </span>

            <button
              onClick={toggleLang}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--border)] hover:bg-slate-100 dark:hover:bg-white/10 transition"
            >
              {lang}
            </button>

            <button
              onClick={toggleDarkMode}
              aria-label="Toggle theme"
              className="p-2 rounded-lg border border-[var(--border)] hover:bg-slate-100 dark:hover:bg-white/10 transition"
            >
              {darkMode ? <Sun className="h-4 w-4 text-[#F7931E]" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 overflow-y-auto">{children}</main>
      </div>

      {/* Modal Recherche Rapide Ctrl+K */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-start justify-center pt-20 p-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--border)]">
              <Search className="h-4 w-4 text-[#1260EC]" />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchModalHint}
                className="flex-1 bg-transparent text-sm focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-1 rounded-md hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border)]">
              {searchResults.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">{t.noSearchResults}</div>
              ) : (
                searchResults.map((item) => (
                  <button
                    key={`${item.tag}-${item.id}`}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      router.push(item.href);
                    }}
                    className="w-full px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-white/5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-bold text-[#1260EC]">{item.title}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-300">{item.subtitle}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-[#0A1F44] text-white text-[10px] font-bold">
                      {item.tag}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
