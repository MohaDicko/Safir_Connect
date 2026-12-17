"use client";

import React, { useState } from "react";
import {
  Building2,
  CheckCircle2,
  Plus,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import { SafirShell } from "@/components/SafirShell";
import { useAuth } from "@/lib/auth-context";
import { integrationModeLabels, roleDisplayNames, translations } from "@/lib/i18n";
import { useStore } from "@/lib/store-context";
import { CompanyPartner, SafirRole } from "@/lib/types";

const DEFAULT_FACTORIES = [
  "Cimenterie du Sahel",
  "Grands Moulins du Mali",
  "Dépôt Pétrolier Bamako",
];

export default function AdminControlTowerPage() {
  const { user, lang } = useAuth();
  const t = translations[lang];
  const {
    companies,
    actors,
    createCompany,
    updateFactoryIntegrationMode,
    createActor,
    updateActorStatus,
    toggleFactoryAuthorization,
  } = useStore();

  const allFactories = Array.from(
    new Set([
      ...DEFAULT_FACTORIES,
      ...companies.filter((c) => c.type === "FACTORY").map((c) => c.name),
      ...actors.filter((a) => a.role === "FACTORY_ADMIN").map((a) => a.organizationName),
    ])
  );

  const [activeTab, setActiveTab] = useState<"users" | "companies">("users");
  const [showForm, setShowForm] = useState(false);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(companies[0]?.id ?? "");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [organizationName, setOrganizationName] = useState(companies[0]?.name ?? "");
  const [role, setRole] = useState<SafirRole>("DISTRIBUTOR");
  const [countryCode, setCountryCode] = useState("ML");
  const [currencyCode, setCurrencyCode] = useState("XOF");
  const [initialPassword, setInitialPassword] = useState("Safir@2026");

  const [showCompanyForm, setShowCompanyForm] = useState(false);
  const [compName, setCompName] = useState("");
  const [compType, setCompType] = useState<CompanyPartner["type"]>("FACTORY");
  const [compCountry, setCompCountry] = useState("ML");
  const [compCurrency, setCompCurrency] = useState("XOF");
  const [compIntegration, setCompIntegration] =
    useState<NonNullable<CompanyPartner["integrationMode"]>>("PORTAL");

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

  const handleSelectCompany = (compId: string) => {
    setSelectedCompanyId(compId);
    const comp = companies.find((c) => c.id === compId);
    if (comp) {
      setOrganizationName(comp.name);
      setCountryCode(comp.countryCode);
      setCurrencyCode(comp.currencyCode);
      if (comp.type === "FACTORY") setRole("FACTORY_ADMIN");
      else if (comp.type === "DISTRIBUTOR") setRole("DISTRIBUTOR");
      else if (comp.type === "CARRIER") setRole("CARRIER_FLEET_MANAGER");
      else if (comp.type === "SHIPPER") setRole("SHIPPER");
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createActor({
      companyId: selectedCompanyId || undefined,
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
    setInitialPassword("Safir@2026");
    setShowForm(false);
  };

  const handleCreateCompany = (e: React.FormEvent) => {
    e.preventDefault();
    createCompany({
      name: compName,
      type: compType,
      countryCode: compCountry,
      currencyCode: compCurrency,
      integrationMode: compType === "FACTORY" ? compIntegration : undefined,
    });
    setCompName("");
    setShowCompanyForm(false);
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

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                setActiveTab("companies");
                setShowCompanyForm((v) => !v);
                setShowForm(false);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--card)] text-sm font-semibold hover:border-[#1260EC] transition shadow-sm"
            >
              <Building2 className="h-4 w-4 text-[#1260EC]" />
              {t.createCompanyBtn}
            </button>
            <button
              onClick={() => {
                setActiveTab("users");
                setShowForm((v) => !v);
                setShowCompanyForm(false);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1260EC] text-white text-sm font-semibold hover:bg-[#0e4ec2] transition shadow-sm"
            >
              <UserPlus className="h-4 w-4" />
              {lang === "FR" ? "Créer un utilisateur" : "Create User"}
            </button>
          </div>
        </div>

        {/* Onglets Entreprises vs Utilisateurs */}
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab("users")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition ${
              activeTab === "users"
                ? "bg-[#0A1F44] text-white"
                : "bg-[var(--card)] border border-[var(--border)] text-slate-600 dark:text-slate-300"
            }`}
          >
            <Users className="h-4 w-4" />
            {t.tabUsers}
            <span className="px-1.5 py-0.5 rounded-full text-[11px] bg-white/15">{actors.length}</span>
          </button>
          <button
            onClick={() => setActiveTab("companies")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition ${
              activeTab === "companies"
                ? "bg-[#0A1F44] text-white"
                : "bg-[var(--card)] border border-[var(--border)] text-slate-600 dark:text-slate-300"
            }`}
          >
            <Building2 className="h-4 w-4" />
            {t.tabCompanies}
            <span className="px-1.5 py-0.5 rounded-full text-[11px] bg-white/15">{companies.length}</span>
          </button>
        </div>

        {/* Formulaire création d'entreprise partenaire */}
        {showCompanyForm && (
          <form
            onSubmit={handleCreateCompany}
            className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-5 shadow-sm"
          >
            <div className="border-b border-[var(--border)] pb-3 font-bold text-base">
              {t.createCompanyBtn}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold mb-2">{t.companyLabel}</label>
                <input
                  value={compName}
                  onChange={(e) => setCompName(e.target.value)}
                  placeholder="Ex: Cimenterie de Kayes"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-2">{t.companyTypeLabel}</label>
                <select
                  value={compType}
                  onChange={(e) => setCompType(e.target.value as CompanyPartner["type"])}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm"
                >
                  <option value="FACTORY">{lang === "FR" ? "Usine / Site Industriel" : "Factory"}</option>
                  <option value="DISTRIBUTOR">{lang === "FR" ? "Distributeur Agréé" : "Distributor"}</option>
                  <option value="SHIPPER">{lang === "FR" ? "Donneur d'Ordre (Chargeur)" : "Shipper"}</option>
                  <option value="CARRIER">{lang === "FR" ? "Transporteur / Armateur" : "Carrier"}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-2">{t.countryLabel}</label>
                <select
                  value={compCountry}
                  onChange={(e) => setCompCountry(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm"
                >
                  <option value="ML">Mali (ML)</option>
                  <option value="SN">Sénégal (SN)</option>
                  <option value="CI">Côte d&apos;Ivoire (CI)</option>
                  <option value="GN">Guinée (GN)</option>
                  <option value="FR">France (FR)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-2">{t.currencyLabel}</label>
                <select
                  value={compCurrency}
                  onChange={(e) => setCompCurrency(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm"
                >
                  <option value="XOF">XOF (FCFA)</option>
                  <option value="GNF">GNF</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                </select>
              </div>
              {compType === "FACTORY" && (
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold mb-2">{t.integrationModeLabel}</label>
                  <select
                    value={compIntegration}
                    onChange={(e) =>
                      setCompIntegration(e.target.value as NonNullable<CompanyPartner["integrationMode"]>)
                    }
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm"
                  >
                    <option value="PORTAL">{integrationModeLabels.PORTAL[lang]}</option>
                    <option value="FILE_EXPORT">{integrationModeLabels.FILE_EXPORT[lang]}</option>
                    <option value="API_SAP_BTP">{integrationModeLabels.API_SAP_BTP[lang]}</option>
                  </select>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCompanyForm(false)}
                className="px-4 py-2.5 rounded-xl border border-[var(--border)] text-sm font-semibold"
              >
                {t.cancelBtn}
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F7931E] text-white font-semibold text-sm hover:bg-[#e08212] transition"
              >
                <Plus className="h-4 w-4" />
                {t.createCompanyBtn}
              </button>
            </div>
          </form>
        )}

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
                  {t.selectCompanyLabel}
                </label>
                <select
                  value={selectedCompanyId}
                  onChange={(e) => handleSelectCompany(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm"
                >
                  <option value="">
                    {lang === "FR" ? "— Saisie manuelle —" : "— Manual entry —"}
                  </option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.type})
                    </option>
                  ))}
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
        {activeTab === "users" && (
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
        )}

        {/* Tableau des Entreprises Partenaires */}
        {activeTab === "companies" && (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] overflow-hidden shadow-sm">
            <div className="px-5 py-3.5 border-b border-[var(--border)] font-bold text-sm">
              {t.tabCompanies} ({companies.length})
            </div>
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-[#0A1F44] text-xs uppercase text-slate-500 dark:text-slate-300 border-b border-[var(--border)]">
                <tr>
                  <th className="px-4 py-3">{t.companyLabel}</th>
                  <th className="px-4 py-3">{t.companyTypeLabel}</th>
                  <th className="px-4 py-3">{lang === "FR" ? "Zone" : "Region"}</th>
                  <th className="px-4 py-3">{lang === "FR" ? "Comptes liés" : "Linked Users"}</th>
                  <th className="px-4 py-3">{t.integrationModeLabel}</th>
                  <th className="px-4 py-3">{t.colStatus}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {companies.map((comp) => {
                  const linkedCount = actors.filter(
                    (a) => a.companyId === comp.id || a.organizationName === comp.name
                  ).length;
                  return (
                    <tr key={comp.id} className="hover:bg-slate-50/70 dark:hover:bg-white/5">
                      <td className="px-4 py-3 font-bold">{comp.name}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded bg-blue-500/10 text-[#1260EC] text-xs font-semibold">
                          {comp.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium">
                        {comp.countryCode} · {comp.currencyCode}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold">
                        {linkedCount} {lang === "FR" ? "utilisateur(s)" : "user(s)"}
                      </td>
                      <td className="px-4 py-3">
                        {comp.type === "FACTORY" ? (
                          <select
                            value={comp.integrationMode ?? "PORTAL"}
                            onChange={(e) =>
                              updateFactoryIntegrationMode(
                                comp.id,
                                e.target.value as NonNullable<CompanyPartner["integrationMode"]>
                              )
                            }
                            className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-1 text-xs font-medium"
                          >
                            <option value="PORTAL">{integrationModeLabels.PORTAL[lang]}</option>
                            <option value="FILE_EXPORT">{integrationModeLabels.FILE_EXPORT[lang]}</option>
                            <option value="API_SAP_BTP">{integrationModeLabels.API_SAP_BTP[lang]}</option>
                          </select>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                            comp.status === "ACTIVE"
                              ? "bg-emerald-500/15 text-emerald-600"
                              : "bg-amber-500/15 text-[#F7931E]"
                          }`}
                        >
                          {comp.status === "ACTIVE"
                            ? lang === "FR"
                              ? "Actif"
                              : "Active"
                            : lang === "FR"
                              ? "En attente KYC"
                              : "Pending KYC"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </SafirShell>
  );
}
