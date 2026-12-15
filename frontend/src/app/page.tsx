"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  ClipboardList,
  FileText,
  Package,
  ShieldCheck,
  Truck,
  Waypoints,
} from "lucide-react";
import { SafirShell } from "@/components/SafirShell";
import { useAuth } from "@/lib/auth-context";
import { useStore } from "@/lib/store-context";

export default function HomePage() {
  const { user, lang } = useAuth();
  const { purchaseOrders, pickupOrders, transportRequests, transportOrders, actors } = useStore();

  const openPickups = pickupOrders.filter((p) => p.status === "OPEN").length;
  const openRequests = transportRequests.filter((r) => r.status === "Published").length;

  const isDsi = user.role === "DSI_ADMIN";
  const isDistributor = user.role === "DISTRIBUTOR";
  const isFactory = user.role === "FACTORY_ADMIN";
  const isShipper = user.role === "SHIPPER";
  const isCarrier = user.role === "CARRIER_FLEET_MANAGER" || user.role === "OWNER_DRIVER";
  const isDriver = user.role === "FLEET_DRIVER";

  const myTransportRequests = isShipper
    ? transportRequests.filter((r) => r.shipperName === user.tenantName)
    : transportRequests;
  const myTransportOrders = isShipper
    ? transportOrders.filter((o) => o.shipperName === user.tenantName)
    : isCarrier || isDriver
    ? transportOrders.filter((o) => o.carrierName === user.tenantName)
    : transportOrders;

  return (
    <SafirShell>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Bandeau d'accueil personnalisé selon le rôle */}
        <div className="rounded-2xl bg-gradient-to-r from-[#0A1F44] via-[#102e63] to-[#1260EC] text-white p-7 shadow-lg flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider bg-white/15 px-3 py-1 rounded-full text-[#F7931E]">
              {user.tenantName} · {user.countryCode} ({user.currencyCode})
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              {lang === "FR" ? `Bienvenue, ${user.fullName}` : `Welcome, ${user.fullName}`}
            </h1>
            <p className="text-sm text-slate-200 max-w-2xl">
              {isDsi &&
                (lang === "FR"
                  ? "Supervisez l'ensemble des usines, distributeurs, chargeurs et transporteurs en temps réel."
                  : "Supervise all factories, distributors, shippers and carriers in real time.")}
              {isDistributor &&
                (lang === "FR"
                  ? "Passez vos bons de commande auprès des usines habilitées, suivez vos bons d'enlèvement et demandez un camion en un clic."
                  : "Place purchase orders with authorized factories, track pickup orders and request trucks in one click.")}
              {isFactory &&
                (lang === "FR"
                  ? "Recevez les commandes des distributeurs, émettez vos bons d'enlèvement et validez les passages guérites."
                  : "Receive distributor orders, issue pickup orders and validate factory gate entries/exits.")}
              {isShipper &&
                (lang === "FR"
                  ? "Publiez vos besoins de fret, comparez les offres des transporteurs et suivez vos marchandises jusqu'à destination."
                  : "Publish your freight requests, compare carrier quotes and track your cargo to destination.")}
              {isCarrier &&
                (lang === "FR"
                  ? "Consultez les appels d'offres ouverts sur la bourse de fret, soumettez vos tarifs et pilotez vos missions."
                  : "Browse open freight requests, submit your quotations and manage your active missions.")}
              {isDriver &&
                (lang === "FR"
                  ? "Consultez vos feuilles de route affectées et mettez à jour votre progression sur le corridor."
                  : "View your assigned trip sheets and update your corridor progress.")}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            {(isDistributor || isFactory || isDsi) && (
              <Link
                href="/commerce"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#0A1F44] font-semibold text-sm hover:bg-slate-100 transition"
              >
                <Building2 className="h-4 w-4 text-[#1260EC]" />
                Safir Commerce
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
            {!isFactory && (
              <Link
                href="/transport"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F7931E] text-white font-semibold text-sm hover:bg-[#e08212] transition"
              >
                <Truck className="h-4 w-4" />
                {isShipper
                  ? lang === "FR"
                    ? "Mes Besoins & Quotations"
                    : "My Requests & Quotes"
                  : isDriver
                  ? lang === "FR"
                    ? "Mes Feuilles de Route"
                    : "My Trip Sheets"
                  : "Safir Transport"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
            {isDsi && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 border border-white/25 text-white font-semibold text-sm hover:bg-white/25 transition"
              >
                <ShieldCheck className="h-4 w-4 text-[#F7931E]" />
                {lang === "FR" ? "Tour de Contrôle" : "Control Tower"}
              </Link>
            )}
          </div>
        </div>

        {/* KPIs strictement cloisonnés par profil */}
        {isDsi && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard title="Bons de Commande (BC)" value={purchaseOrders.length} subtitle="Global Commerce" icon={FileText} accent="text-[#1260EC]" />
            <KpiCard title="Bons d'Enlèvement Ouverts" value={openPickups} subtitle="Global Usines" icon={Building2} accent="text-[#F7931E]" />
            <KpiCard title="Appels d'Offres Fret" value={openRequests} subtitle="Bourse Transport" icon={Truck} accent="text-[#1260EC]" />
            <KpiCard title="Acteurs Enregistrés" value={actors.length} subtitle="KYC & Habilitations" icon={ShieldCheck} accent="text-emerald-500" />
          </div>
        )}

        {(isDistributor || isFactory) && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <KpiCard
              title={isFactory ? "Commandes Reçues" : "Mes Commandes (BC)"}
              value={purchaseOrders.length}
              subtitle="Safir Commerce"
              icon={ClipboardList}
              accent="text-[#1260EC]"
            />
            <KpiCard
              title={lang === "FR" ? "Bons d'Enlèvement Ouverts" : "Open Pickup Orders"}
              value={openPickups}
              subtitle={isFactory ? "À charger sur site" : "Prêts pour transport"}
              icon={Package}
              accent="text-[#F7931E]"
            />
            <KpiCard
              title={lang === "FR" ? "Total Bons d'Enlèvement" : "Total Pickup Orders"}
              value={pickupOrders.length}
              subtitle={lang === "FR" ? "Suivi guérite & sorties" : "Gate & exit tracking"}
              icon={FileText}
              accent="text-emerald-500"
            />
          </div>
        )}

        {isShipper && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <KpiCard
              title={lang === "FR" ? "Mes Besoins de Fret Publiés" : "My Published Freight Requests"}
              value={myTransportRequests.length}
              subtitle={lang === "FR" ? "En attente ou attribués" : "Open or awarded"}
              icon={Truck}
              accent="text-[#F7931E]"
            />
            <KpiCard
              title={lang === "FR" ? "Mes Expéditions en Cours" : "My Active Shipments"}
              value={myTransportOrders.length}
              subtitle={lang === "FR" ? "Suivi temps réel" : "Live tracking"}
              icon={Waypoints}
              accent="text-emerald-500"
            />
          </div>
        )}

        {(isCarrier || isDriver) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {!isDriver && (
              <KpiCard
                title={lang === "FR" ? "Besoins Ouverts sur la Bourse" : "Open Requests on Marketplace"}
                value={openRequests}
                subtitle={lang === "FR" ? "Opportunités à coter" : "Available to quote"}
                icon={Truck}
                accent="text-[#F7931E]"
              />
            )}
            <KpiCard
              title={lang === "FR" ? "Mes Missions Affectées" : "My Assigned Missions"}
              value={myTransportOrders.length}
              subtitle={lang === "FR" ? "En cours d'exécution" : "In execution"}
              icon={Waypoints}
              accent="text-emerald-500"
            />
          </div>
        )}

        {/* Section Architecture & Gouvernance réservée EXCLUSIVEMENT à DSI_ADMIN */}
        {isDsi && (
          <div className="rounded-xl border-2 border-[#1260EC]/30 bg-[var(--card)] p-6 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#1260EC]">
                  Safir · {lang === "FR" ? "Tour de Contrôle Super Admin" : "Super Admin Control Tower"}
                </div>
                <h2 className="text-lg font-extrabold mt-0.5">
                  {lang === "FR" ? "Supervision Globale des Acteurs & Flux" : "Global Actors & Flow Supervision"}
                </h2>
              </div>
              <Link
                href="/admin"
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-[#1260EC] text-white hover:bg-[#0e4ec2] transition"
              >
                {lang === "FR" ? "Gérer les comptes & habilitations →" : "Manage Accounts & Auth →"}
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-3.5 rounded-lg border border-[var(--border)] bg-[var(--background)]">
                <div className="font-bold text-sm mb-1">1. Safir Commerce</div>
                <div className="text-slate-500">Usines ↔ Distributeurs habilités (BC, BE, BL, Factures)</div>
              </div>
              <div className="p-3.5 rounded-lg border border-[var(--border)] bg-[var(--background)]">
                <div className="font-bold text-sm mb-1">2. Passerelle EDA</div>
                <div className="text-slate-500">Transfert automatique BE Ouvert → Besoin Transport</div>
              </div>
              <div className="p-3.5 rounded-lg border border-[var(--border)] bg-[var(--background)]">
                <div className="font-bold text-sm mb-1">3. Safir Transport</div>
                <div className="text-slate-500">Bourse de Fret, Enchères scellées, Classement & Suivi</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </SafirShell>
  );
}

function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent,
}: {
  title: string;
  value: number;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 flex items-start justify-between shadow-sm">
      <div>
        <div className="text-xs font-medium text-slate-500 dark:text-slate-300">{title}</div>
        <div className="text-3xl font-extrabold mt-1">{value}</div>
        <div className="text-[11px] text-slate-400 mt-1">{subtitle}</div>
      </div>
      <div className={`p-2.5 rounded-lg bg-slate-100 dark:bg-[#0A1F44] ${accent}`}>
        <Icon className="h-5 w-5" />
      </div>
    </div>
  );
}
