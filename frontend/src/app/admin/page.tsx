"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Plus,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  XCircle,
} from "lucide-react";
import { SafirShell } from "@/components/SafirShell";
import { useAuth } from "@/lib/auth-context";
import { roleDisplayNames } from "@/lib/i18n";
import { useStore } from "@/lib/store-context";
import { SafirRole } from "@/lib/types";

const DEFAULT_FACTORIES = [
  "Cimenterie du Sahel",
  "Grands Moulins du Mali",
  "Dépôt Pétrolier Bamako",
];

export default function AdminControlTowerPage() {
  const { user, lang } = useAuth();
  const { actors, createActor, updateActorStatus, toggleFactoryAuthorization } = useStore();

  const allFactories = Array.from(
    new Set([
      ...DEFAULT_FACTORIES,
      ...actors.filter((a) => a.role === "FACTORY_ADMIN").map((a) => a.organizationName),
    ])
  );

  const [showForm, setShowForm] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [role, setRole] = useState<SafirRole>("DISTRIBUTOR");
  const [countryCode, setCountryCode] = useState("ML");
  const [currencyCode, setCurrencyCode] = useState("XOF");
  const [initialPassword, setInitialPassword] = useState("Safir@2026");

  if (user.role !== "DSI_ADMIN") {
    return (
      <SafirShell>
        <div className="max-w-xl mx-auto mt-16 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8 text-center space-y-3">
          <ShieldAlert className="h-10 w-10 text-[#F7931E] mx-auto" />
          <h1 className="text-xl font-extrabold">
            {lang === "FR" ? "Accès réservé à Safir (DSI_ADMIN)" : "Access restricted to Safir (DSI_ADMIN)"}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-300">
            {lang === "FR"
              ? "Sélectionnez le profil « Tour de Contrôle DSI » dans le menu en bas à gauche pour gérer les comptes et habilitations."
              : "Select the 'DSI Control Tower' role in the bottom-left menu to manage accounts and authorizations."}
          </p>
        </div>
      </SafirShell>
    );
  }

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createActor({
      fullName,
      email,
      organizationName,
      role,
      countryCode,
      currencyCode,
      initialPassword,
    });
    setFullName("");
    setEmail("");
    setOrganizationName("");
    setInitialPassword("Safir@2026");
    setShowForm(false);
  };

  return (
    <SafirShell>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1260EC]">
              <ShieldCheck className="h-4 w-4" />
              <span>
                {lang === "FR"
                  ? "Safir · Moelle Épinière & Gouvernance"
                  : "Safir · Core Governance & Control Tower"}
              </span>
            </div>
            <h1 className="text-2xl font-extrabold mt-1">
              {lang === "FR" ? "Tour de Contrôle DSI" : "DSI Control Tower"}
            </h1>
          </div>

          <button
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1260EC] text-white text-sm font-semibold hover:bg-[#0e4ec2] transition shadow-sm"
          >
            <UserPlus className="h-4 w-4" />
            {lang === "FR" ? "Créer un profil / compte" : "Create Account / Profile"}
          </button>
        </div>

        {/* Formulaire création de compte par Safir (aéré) */}
        {showForm && (
          <form
            onSubmit={handleCreate}
            className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-5 shadow-sm"
          >
            <div className="border-b border-[var(--border)] pb-3 font-bold text-base">
              {lang === "FR" ? "Nouveau Profil / Compte Acteur" : "New Actor Account"}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold mb-2">
                  {lang === "FR" ? "Type de Profil" : "Profile Role"}
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as SafirRole)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm"
                >
                  <option value="FACTORY_ADMIN">{roleDisplayNames.FACTORY_ADMIN[lang]}</option>
                  <option value="DISTRIBUTOR">{roleDisplayNames.DISTRIBUTOR[lang]}</option>
                  <option value="SHIPPER">{roleDisplayNames.SHIPPER[lang]}</option>
                  <option value="CARRIER_FLEET_MANAGER">{roleDisplayNames.CARRIER_FLEET_MANAGER[lang]}</option>
                  <option value="OWNER_DRIVER">{roleDisplayNames.OWNER_DRIVER[lang]}</option>
                  <option value="DSI_ADMIN">{roleDisplayNames.DSI_ADMIN[lang]}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-2">
                  {lang === "FR" ? "Entreprise / Organisation" : "Organization"}
                </label>
                <input
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  placeholder="Ex: Cimenterie de Kayes"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-2">
                  {lang === "FR" ? "Nom du responsable" : "Contact Name"}
                </label>
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ex: Ibrahim Diabaté"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-2">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contact@entreprise.com"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-2">Pays</label>
                <select
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm"
                >
                  <option value="ML">Mali (ML)</option>
                  <option value="SN">Sénégal (SN)</option>
                  <option value="CI">Côte d&apos;Ivoire (CI)</option>
                  <option value="GN">Guinée (GN)</option>
                  <option value="TG">Togo (TG)</option>
                  <option value="BJ">Bénin (BJ)</option>
                  <option value="CD">RDC (CD)</option>
                  <option value="FR">France (FR)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-2">Devise</label>
                <select
                  value={currencyCode}
                  onChange={(e) => setCurrencyCode(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm"
                >
                  <option value="XOF">XOF (FCFA)</option>
                  <option value="GNF">GNF</option>
                  <option value="CDF">CDF</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold mb-2">
                  {lang === "FR"
                    ? "Mot de passe initial (1re connexion — changement obligatoire)"
                    : "Initial Password (1st login — must change on first sign-in)"}
                </label>
                <input
                  type="text"
                  value={initialPassword}
                  onChange={(e) => setInitialPassword(e.target.value)}
                  placeholder="Ex: Safir@2026"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm font-mono"
                  required
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2.5 rounded-xl border border-[var(--border)] text-sm font-semibold"
              >
                {lang === "FR" ? "Annuler" : "Cancel"}
              </button>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#F7931E] text-white font-semibold text-sm hover:bg-[#e08212] transition"
              >
                <Plus className="h-4 w-4" />
                {lang === "FR" ? "Créer & Activer" : "Create & Activate"}
              </button>
            </div>
          </form>
        )}

        {/* Tableau des comptes & validation KYC */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] overflow-hidden shadow-sm">
          <div className="px-5 py-3.5 border-b border-[var(--border)] font-bold text-sm">
            {lang === "FR"
              ? `Annuaire des Acteurs & Validation KYC (${actors.length})`
              : `Actors Directory & KYC Validation (${actors.length})`}
          </div>
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-[#0A1F44] text-xs uppercase text-slate-500 dark:text-slate-300 border-b border-[var(--border)]">
              <tr>
                <th className="px-4 py-3">{lang === "FR" ? "Organisation" : "Organization"}</th>
                <th className="px-4 py-3">{lang === "FR" ? "Responsable" : "Contact"}</th>
                <th className="px-4 py-3">{lang === "FR" ? "Rôle" : "Role"}</th>
                <th className="px-4 py-3">{lang === "FR" ? "Zone" : "Region"}</th>
                <th className="px-4 py-3">{lang === "FR" ? "Habilitations Usines" : "Factory Auth"}</th>
                <th className="px-4 py-3">{lang === "FR" ? "Statut" : "Status"}</th>
                <th className="px-4 py-3 text-right">{lang === "FR" ? "Actions DSI" : "DSI Actions"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {actors.map((actor) => (
                <tr key={actor.id} className="hover:bg-slate-50/70 dark:hover:bg-white/5">
                  <td className="px-4 py-3 font-bold">{actor.organizationName}</td>
                  <td className="px-4 py-3">
                    <div>{actor.fullName}</div>
                    <div className="text-[11px] text-slate-400">{actor.email}</div>
                    {actor.mustChangePassword && (
                      <div className="text-[10px] text-[#F7931E] font-semibold mt-0.5">
                        {lang === "FR" ? "1re connexion : MP à modifier" : "1st login: password change required"}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded bg-blue-500/10 text-[#1260EC] text-xs font-semibold">
                      {roleDisplayNames[actor.role][lang]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs font-medium">
                    {actor.countryCode} · {actor.currencyCode}
                  </td>
                  <td className="px-4 py-3">
                    {actor.role === "DISTRIBUTOR" ? (
                      <div className="flex flex-wrap gap-1">
                        {allFactories.map((f) => {
                          const enabled = actor.authorizedFactories?.includes(f);
                          return (
                            <button
                              key={f}
                              type="button"
                              onClick={() => toggleFactoryAuthorization(actor.id, f)}
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition ${
                                enabled
                                  ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-600"
                                  : "border-[var(--border)] text-slate-400"
                              }`}
                            >
                              {enabled ? "✓ " : "+ "}
                              {f}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {actor.status === "ACTIVE" ? (
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-600">
                        {lang === "FR" ? "Actif" : "Active"}
                      </span>
                    ) : actor.status === "PENDING_KYC" ? (
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-[#F7931E]">
                        {lang === "FR" ? "En attente KYC" : "Pending KYC"}
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-red-500/15 text-red-600">
                        {lang === "FR" ? "Suspendu" : "Suspended"}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right space-x-1.5">
                    {actor.status !== "ACTIVE" && (
                      <button
                        onClick={() => updateActorStatus(actor.id, "ACTIVE")}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        {lang === "FR" ? "Valider" : "Approve"}
                      </button>
                    )}
                    {actor.status === "ACTIVE" && (
                      <button
                        onClick={() => updateActorStatus(actor.id, "SUSPENDED")}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-red-500/30 text-red-600 text-xs font-semibold hover:bg-red-500/10"
                      >
                        <XCircle className="h-3 w-3" />
                        {lang === "FR" ? "Suspendre" : "Suspend"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </SafirShell>
  );
}
