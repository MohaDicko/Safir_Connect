"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import safirLogo from "../../../logo safir.png";
import { ArrowRight, Building, CheckCircle2, Globe, Lock, Mail, Moon, Phone, ShieldCheck, Sun, User } from "lucide-react";
import { DEMO_USERS, useAuth } from "@/lib/auth-context";
import { roleDisplayNames, translations } from "@/lib/i18n";
import { useStore } from "@/lib/store-context";
import { SafirRole } from "@/lib/types";

const COUNTRIES: { code: string; name: string; defaultCurrency: string }[] = [
  { code: "ML", name: "Mali", defaultCurrency: "XOF" },
  { code: "SN", name: "Sénégal", defaultCurrency: "XOF" },
  { code: "CI", name: "Côte d'Ivoire", defaultCurrency: "XOF" },
  { code: "BF", name: "Burkina Faso", defaultCurrency: "XOF" },
  { code: "NE", name: "Niger", defaultCurrency: "XOF" },
  { code: "TG", name: "Togo", defaultCurrency: "XOF" },
  { code: "BJ", name: "Bénin", defaultCurrency: "XOF" },
  { code: "GN", name: "Guinée", defaultCurrency: "GNF" },
  { code: "CD", name: "RD Congo", defaultCurrency: "CDF" },
  { code: "CM", name: "Cameroun", defaultCurrency: "XAF" },
  { code: "MA", name: "Maroc", defaultCurrency: "MAD" },
  { code: "NG", name: "Nigeria", defaultCurrency: "NGN" },
  { code: "GH", name: "Ghana", defaultCurrency: "GHS" },
  { code: "KE", name: "Kenya", defaultCurrency: "KES" },
  { code: "ZA", name: "Afrique du Sud", defaultCurrency: "ZAR" },
  { code: "FR", name: "France", defaultCurrency: "EUR" },
  { code: "AE", name: "Émirats Arabes Unis", defaultCurrency: "AED" },
  { code: "US", name: "États-Unis", defaultCurrency: "USD" },
];

const QUICK_ROLES: { role: SafirRole; badgeFr: string; badgeEn: string }[] = [
  { role: "DISTRIBUTOR", badgeFr: "Commerce", badgeEn: "Commerce" },
  { role: "FACTORY_ADMIN", badgeFr: "Commerce", badgeEn: "Commerce" },
  { role: "SHIPPER", badgeFr: "Transport", badgeEn: "Transport" },
  { role: "CARRIER_FLEET_MANAGER", badgeFr: "Transport", badgeEn: "Transport" },
  { role: "DSI_ADMIN", badgeFr: "Admin", badgeEn: "Admin" },
];

export default function LoginPage() {
  const router = useRouter();
  const { user, loginWithCredentials, registerAccount, loginDemoRole, completeFirstLogin, lang, darkMode, toggleLang, toggleDarkMode } = useAuth();
  const { registerPendingActor, updateActorPassword } = useStore();
  const t = translations[lang];

  const [mode, setMode] = useState<"login" | "register">("login");
  const [registrationSuccess, setRegistrationSuccess] = useState<string | null>(null);
  const [mustChangePwdFor, setMustChangePwdFor] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Login state
  const [email, setEmail] = useState("diallo.distribution@bamako-negoce.ml");
  const [password, setPassword] = useState("demo1234");

  // Register state
  const [fullName, setFullName] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [role, setRole] = useState<SafirRole>("SHIPPER");
  const [countryCode, setCountryCode] = useState("SN");
  const [customCountry, setCustomCountry] = useState("");
  const [isOtherCountry, setIsOtherCountry] = useState(false);
  const [currencyCode, setCurrencyCode] = useState("XOF");

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const getHomeRouteForRole = (r: SafirRole) => {
    if (r === "DSI_ADMIN") return "/admin";
    if (r === "DISTRIBUTOR" || r === "FACTORY_ADMIN") return "/commerce";
    return "/transport";
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const result = await loginWithCredentials(email, password);
    setLoading(false);

    if (result.ok) {
      if (result.mustChangePassword) {
        setMustChangePwdFor(email.trim().toLowerCase());
        return;
      }
      router.push("/");
    } else {
      setError(result.error ?? "Échec de connexion.");
    }
  };

  const handleFirstPasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!newPassword.trim()) {
      setError(lang === "FR" ? "Veuillez saisir un nouveau mot de passe." : "Please enter a new password.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(lang === "FR" ? "Les mots de passe ne correspondent pas." : "Passwords do not match.");
      return;
    }
    if (mustChangePwdFor) {
      updateActorPassword(mustChangePwdFor, newPassword);
    }
    completeFirstLogin();
    setMustChangePwdFor(null);
    router.push(getHomeRouteForRole(user.role));
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const effectiveCountry = isOtherCountry
      ? (customCountry.trim().slice(0, 2) || "ML").toUpperCase()
      : countryCode;

    const result = await registerAccount({
      email,
      password,
      fullName,
      phoneNumber,
      role,
      organizationName,
      countryCode: effectiveCountry,
      currencyCode,
    });
    setLoading(false);

    if (result.ok) {
      registerPendingActor({
        fullName,
        email,
        organizationName,
        role,
        countryCode: effectiveCountry,
        currencyCode,
        password,
      });
      setRegistrationSuccess(fullName.trim() || organizationName.trim());
      setFullName("");
      setOrganizationName("");
      setPhoneNumber("");
      setEmail("");
      setPassword("");
    } else {
      setError(result.error ?? "Impossible de créer le compte.");
    }
  };

  const handleQuickDemo = (demoRole: SafirRole) => {
    loginDemoRole(demoRole);
    router.push(getHomeRouteForRole(demoRole));
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-[var(--background)] text-[var(--foreground)]">
      {/* Colonne gauche — Branding Tandem (#0A1F44) */}
      <div className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-[#0A1F44] via-[#0d2859] to-[#1260EC] text-white p-12">
        <div className="flex items-center gap-4">
          <div className="bg-white rounded-xl px-4 py-2.5 shadow-md">
            <Image
              src={safirLogo}
              alt="Safir Consulting"
              className="h-10 w-auto object-contain"
              priority
            />
          </div>
          <div className="font-bold text-xl tracking-tight">
            Safir <span className="text-[#F7931E]">Connect</span>
          </div>
        </div>

        <div className="space-y-5 max-w-md">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-white/10 text-[#F7931E]">
            <Globe className="h-3.5 w-3.5" />
            Safir Consulting · Plateforme B2B
          </div>
          <h1 className="text-4xl font-extrabold leading-tight">
            Commander. Charger. Livrer.
          </h1>
          <p className="text-sm text-slate-200 leading-relaxed">
            Plateforme B2B unifiée reliant sites industriels, distributeurs, chargeurs et
            transporteurs en Afrique de l&apos;Ouest et à l&apos;international, nativement
            intégrable à votre système d&apos;information SAP.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-300">
          <ShieldCheck className="h-4 w-4 text-[#F7931E]" />
          <span>OAuth 2.0 / OIDC · Prêt pour SAP Cloud Identity Services (IAS)</span>
        </div>
      </div>

      {/* Colonne droite — Connexion / Création de compte */}
      <div className="flex items-center justify-center p-6 sm:p-10 relative">
        <div className="absolute top-4 right-4 flex items-center gap-2">
          <button
            type="button"
            onClick={toggleLang}
            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--border)] bg-[var(--card)] hover:bg-slate-100 dark:hover:bg-white/10 transition"
          >
            {lang}
          </button>
          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label="Toggle theme"
            className="p-2 rounded-lg border border-[var(--border)] bg-[var(--card)] hover:bg-slate-100 dark:hover:bg-white/10 transition"
          >
            {darkMode ? <Sun className="h-4 w-4 text-[#F7931E]" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        <div className="w-full max-w-md space-y-5">
          {/* Switch Connexion / Créer un compte */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-200/70 dark:bg-[#0A1F44] border border-[var(--border)]">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`py-2 rounded-lg text-xs font-bold transition ${
                mode === "login"
                  ? "bg-[var(--card)] text-[#1260EC] shadow-sm"
                  : "text-slate-500 dark:text-slate-300"
              }`}
            >
              {t.loginTab}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setEmail("");
                setPassword("");
                setError(null);
              }}
              className={`py-2 rounded-lg text-xs font-bold transition ${
                mode === "register"
                  ? "bg-[var(--card)] text-[#F7931E] shadow-sm"
                  : "text-slate-500 dark:text-slate-300"
              }`}
            >
              {t.registerTab}
            </button>
          </div>

          {mustChangePwdFor ? (
            <form
              onSubmit={handleFirstPasswordChange}
              className="rounded-2xl border border-[#F7931E]/40 bg-[var(--card)] p-6 space-y-4 shadow-sm"
            >
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#F7931E]">
                  {lang === "FR" ? "Sécurité · 1re connexion" : "Security · First Sign-In"}
                </div>
                <h2 className="text-xl font-extrabold mt-1">
                  {lang === "FR" ? "Changement de mot de passe obligatoire" : "Password Change Required"}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-300 mt-1">
                  {lang === "FR"
                    ? "Votre compte a été créé par l'administrateur Safir. Définissez votre mot de passe personnel pour continuer."
                    : "Your account was created by Safir Admin. Please set your personal password to continue."}
                </p>
              </div>

              {error && (
                <div className="text-xs font-medium text-red-600 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  {lang === "FR" ? "Nouveau mot de passe" : "New Password"}
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  {lang === "FR" ? "Confirmer le mot de passe" : "Confirm Password"}
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F7931E] text-white font-semibold text-sm hover:bg-[#e08212] transition"
              >
                <span>{lang === "FR" ? "Valider et accéder à mon espace" : "Save & Enter Portal"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          ) : mode === "login" ? (
            <form
              onSubmit={handleLogin}
              className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-4 shadow-sm"
            >
              <div>
                <h2 className="text-xl font-extrabold">{t.loginTitle}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-300 mt-0.5">
                  {t.loginSubtitle}
                </p>
              </div>

              {error && (
                <div className="text-xs font-medium text-red-600 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  {t.emailLabel}
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="mohamed.dicko@safirconsulting.net"
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1260EC]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  {t.passwordLabel}
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1260EC]"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1260EC] text-white font-semibold text-sm hover:bg-[#0e4ec2] transition disabled:opacity-50"
              >
                <span>{loading ? t.loggingIn : t.loginBtn}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                disabled
                className="w-full px-4 py-2 rounded-xl border border-[var(--border)] text-xs font-semibold text-slate-400 cursor-not-allowed"
              >
                {t.ssoLabel}
              </button>
            </form>
          ) : registrationSuccess ? (
            <div className="rounded-2xl border border-emerald-500/30 bg-[var(--card)] p-6 space-y-4 shadow-sm text-center">
              <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto" />
              <div className="space-y-1.5">
                <h2 className="text-lg font-extrabold">
                  {lang === "FR" ? "Demande d'inscription enregistrée" : "Registration Request Submitted"}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {lang === "FR"
                    ? `Merci ${registrationSuccess}. Votre demande est en attente de validation par l'administrateur Safir (DSI). Vous pourrez vous connecter dès son approbation.`
                    : `Thank you ${registrationSuccess}. Your account request is pending approval by the Safir administrator (DSI). You will be able to sign in once approved.`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRegistrationSuccess(null);
                  setMode("login");
                }}
                className="w-full px-4 py-2.5 rounded-xl bg-[#1260EC] text-white font-semibold text-sm hover:bg-[#0e4ec2] transition"
              >
                {lang === "FR" ? "Retour à la connexion" : "Back to Sign In"}
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleRegister}
              className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-3.5 shadow-sm"
            >
              <div>
                <h2 className="text-xl font-extrabold">{t.registerTitle}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-300 mt-0.5">
                  {t.registerSubtitle}
                </p>
              </div>

              {error && (
                <div className="text-xs font-medium text-red-600 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold mb-1">{t.roleLabel}</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as SafirRole)}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
                >
                  <option value="SHIPPER">{roleDisplayNames.SHIPPER[lang]}</option>
                  <option value="CARRIER_FLEET_MANAGER">{roleDisplayNames.CARRIER_FLEET_MANAGER[lang]}</option>
                  <option value="OWNER_DRIVER">{roleDisplayNames.OWNER_DRIVER[lang]}</option>
                  <option value="DISTRIBUTOR">{roleDisplayNames.DISTRIBUTOR[lang]}</option>
                  <option value="FACTORY_ADMIN">{roleDisplayNames.FACTORY_ADMIN[lang]}</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Nom complet</label>
                  <div className="relative">
                    <User className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    <input
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ex: Cheikh Ndiaye"
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] pl-8 pr-2.5 py-2 text-xs"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Téléphone</label>
                  <div className="relative">
                    <Phone className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    <input
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="+221 77..."
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] pl-8 pr-2.5 py-2 text-xs"
                      required
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Nom de l&apos;entreprise</label>
                <div className="relative">
                  <Building className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    placeholder="Ex: Dakar Trading Import-Export"
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] pl-8 pr-2.5 py-2 text-xs"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">{t.countryLabel}</label>
                  <select
                    value={isOtherCountry ? "OTHER" : countryCode}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "OTHER") {
                        setIsOtherCountry(true);
                      } else {
                        setIsOtherCountry(false);
                        setCountryCode(val);
                        const found = COUNTRIES.find((c) => c.code === val);
                        if (found) setCurrencyCode(found.defaultCurrency);
                      }
                    }}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-2 text-xs"
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                    <option value="OTHER">Autre pays (saisie libre)...</option>
                  </select>
                  {isOtherCountry && (
                    <input
                      value={customCountry}
                      onChange={(e) => setCustomCountry(e.target.value)}
                      placeholder="Code pays (ex: DE, CN)"
                      maxLength={2}
                      className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-1.5 text-xs uppercase"
                      required
                    />
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">{t.currencyLabel}</label>
                  <select
                    value={currencyCode}
                    onChange={(e) => setCurrencyCode(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-2 text-xs"
                  >
                    <option value="XOF">XOF (FCFA UEMOA)</option>
                    <option value="XAF">XAF (FCFA CEMAC)</option>
                    <option value="GNF">GNF (Franc Guinéen)</option>
                    <option value="CDF">CDF (Franc Congolais)</option>
                    <option value="MAD">MAD (Dirham)</option>
                    <option value="NGN">NGN (Naira)</option>
                    <option value="GHS">GHS (Cedi)</option>
                    <option value="KES">KES (Shilling)</option>
                    <option value="ZAR">ZAR (Rand)</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="AED">AED</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">{t.emailLabel}</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="mohamed.dicko@safirconsulting.net"
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">{t.passwordLabel}</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F7931E] text-white font-semibold text-sm hover:bg-[#e08212] transition disabled:opacity-50"
              >
                <span>{loading ? t.creatingAccount : t.createAccountBtn}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}

          {/* Accès rapide Démo */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-[#F7931E]">
              {t.quickDemoTitle}
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {QUICK_ROLES.map((item) => (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => handleQuickDemo(item.role)}
                  className="flex items-center justify-between px-3 py-2 rounded-lg border border-[var(--border)] hover:border-[#1260EC] hover:bg-blue-500/5 text-left text-xs transition"
                >
                  <div>
                    <div className="font-semibold">{roleDisplayNames[item.role][lang]}</div>
                    <div className="text-[11px] text-slate-400">{DEMO_USERS[item.role].email}</div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-[#0A1F44] text-[10px] font-bold">
                    {lang === "FR" ? item.badgeFr : item.badgeEn}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
