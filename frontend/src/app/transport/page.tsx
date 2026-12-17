"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import {
  Award,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  LayoutGrid,
  MapPin,
  Plus,
  Receipt,
  Satellite,
  Send,
  Star,
  Table2,
  Truck,
  Waypoints,
  X,
} from "lucide-react";
import { SafirShell } from "@/components/SafirShell";
import { useAuth } from "@/lib/auth-context";
import {
  missionStatusLabels,
  productCategoryLabels,
  translations,
  vectorLabels,
} from "@/lib/i18n";
import { useStore } from "@/lib/store-context";
import { LogisticsVector, MissionStatus, ProductCategory, Quotation } from "@/lib/types";

type TransportTab =
  | "marketplace"
  | "missions"
  | "carrierOrders"
  | "carrierDeliveries"
  | "carrierInvoices"
  | "carrierPayments";

const CorridorMap = dynamic(() => import("@/components/CorridorMap"), {
  ssr: false,
});

export default function TransportPage() {
  const { user, lang } = useAuth();
  const t = translations[lang];
  const {
    transportRequests,
    quotations,
    transportOrders,
    transportInvoices,
    transportPayments,
    createDirectTransportRequest,
    submitQuotation,
    selectQuotation,
    updateMissionStatus,
  } = useStore();

  const isCarrier =
    user.role === "CARRIER_FLEET_MANAGER" || user.role === "OWNER_DRIVER";
  const isFleetDriver = user.role === "FLEET_DRIVER";

  const [activeTab, setActiveTab] = useState<TransportTab>(
    isFleetDriver ? "missions" : "marketplace"
  );
  const [selectedRequestId, setSelectedRequestId] = useState<string>(
    transportRequests[0]?.id ?? ""
  );
  const [showNewRequestForm, setShowNewRequestForm] = useState(false);

  // Formulaire création besoin direct (Commerçant Dakar, Minier, etc.)
  const [vector, setVector] = useState<LogisticsVector>("DryFreight");
  const [productCategory, setProductCategory] = useState<ProductCategory>("CEMENT");
  const [originCountry, setOriginCountry] = useState("SN");
  const [originCity, setOriginCity] = useState("Dakar");
  const [destCountry, setDestCountry] = useState("ML");
  const [destCity, setDestCity] = useState("Bamako");
  const [weightTons, setWeightTons] = useState(35);
  const [cargoDesc, setCargoDesc] = useState("Marchandises générales / Riz importé");
  const [currencyCode, setCurrencyCode] = useState("XOF");

  // Formulaire soumission quotation (Transporteur)
  const [quotePrice, setQuotePrice] = useState(1400000);
  const [quoteHours, setQuoteHours] = useState(48);
  const [quoteVehicle, setQuoteVehicle] = useState("Plateau 40T");
  const [quotePlateNumber, setQuotePlateNumber] = useState("ML-9921-MD");
  const [quoteHasGps, setQuoteHasGps] = useState(true);
  const [quoteProposedTons, setQuoteProposedTons] = useState(40);

  // Modal détail offre & mode d'affichage suivi missions
  const [selectedQuoteModal, setSelectedQuoteModal] = useState<Quotation | null>(null);
  const [missionViewMode, setMissionViewMode] = useState<"graph" | "table">("graph");

  // Formulaire mise à jour mission
  const [locationInput, setLocationInput] = useState("À Ségou (Corridor RN1)");

  if (user.role === "FACTORY_ADMIN") {
    return (
      <SafirShell>
        <div className="max-w-lg mx-auto mt-16 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8 text-center space-y-2">
          <h1 className="text-lg font-extrabold">
            {lang === "FR" ? "Accès non autorisé à Safir Transport" : "Access restricted to Safir Transport"}
          </h1>
          <p className="text-xs text-slate-500">
            {lang === "FR"
              ? "Le profil Usine opère uniquement sur Safir Commerce."
              : "Factory accounts operate exclusively on Safir Commerce."}
          </p>
        </div>
      </SafirShell>
    );
  }

  const isShipperOrDist = user.role === "SHIPPER" || user.role === "DISTRIBUTOR";

  const visibleRequests = isShipperOrDist
    ? transportRequests.filter((r) => r.shipperName === user.tenantName)
    : isCarrier
    ? transportRequests.filter((r) => r.status === "Published")
    : transportRequests;

  const visibleOrders = isShipperOrDist
    ? transportOrders.filter((o) => o.shipperName === user.tenantName)
    : isCarrier || isFleetDriver
    ? transportOrders.filter((o) => o.carrierName === user.tenantName)
    : transportOrders;

  const activeRequest =
    visibleRequests.find((r) => r.id === selectedRequestId) ?? visibleRequests[0];

  const requestQuotations = quotations
    .filter((q) => q.transportRequestId === activeRequest?.id)
    .filter((q) => (isCarrier ? q.carrierName === user.tenantName : true))
    .sort((a, b) => b.rankingScore - a.rankingScore);

  const handleCreateDirectRequest = (e: React.FormEvent) => {
    e.preventDefault();
    const id = createDirectTransportRequest({
      shipperName: user.tenantName,
      vector,
      productCategory,
      originCountryCode: originCountry,
      originCity,
      destinationCountryCode: destCountry,
      destinationCity: destCity,
      weightTons,
      cargoDescription: cargoDesc,
      currencyCode,
    });
    setSelectedRequestId(id);
    setShowNewRequestForm(false);
  };

  const handleSubmitQuote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRequest) return;
    submitQuotation({
      transportRequestId: activeRequest.id,
      carrierName: user.tenantName,
      vehicleLabel: `${quoteVehicle} (${quotePlateNumber})`,
      vehiclePlateNumber: quotePlateNumber,
      hasGpsTracker: quoteHasGps,
      proposedQuantityTons: quoteProposedTons,
      proposedPrice: quotePrice,
      estimatedTransitHours: quoteHours,
      carrierRating: 4.7,
    });
  };

  return (
    <SafirShell>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F7931E]">
              <Truck className="h-4 w-4" />
              <span>{t.transportSubtitle}</span>
            </div>
            <h1 className="text-2xl font-extrabold mt-1">Safir Transport</h1>
          </div>

          {!isCarrier && !isFleetDriver && (
            <button
              onClick={() => setShowNewRequestForm((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F7931E] text-white text-sm font-semibold hover:bg-[#e08212] transition shadow-sm"
            >
              <Plus className="h-4 w-4" />
              {t.publishFreightBtn}
            </button>
          )}
        </div>

        {/* Formulaire besoin direct */}
        {showNewRequestForm && (
          <form
            onSubmit={handleCreateDirectRequest}
            className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 grid grid-cols-1 md:grid-cols-4 gap-4 items-end shadow-sm"
          >
            <div>
              <label className="block text-xs font-semibold mb-1">{t.vectorLabel}</label>
              <select
                value={vector}
                onChange={(e) => setVector(e.target.value as LogisticsVector)}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
              >
                <option value="DryFreight">Fret Sec (Plateau / Benne)</option>
                <option value="FuelTanker">Citerne Hydrocarbures</option>
                <option value="Container">Conteneur (20&apos; / 40&apos;)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t.productCategoryLabel}</label>
              <select
                value={productCategory}
                onChange={(e) => setProductCategory(e.target.value as ProductCategory)}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
              >
                {(Object.keys(productCategoryLabels) as ProductCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {productCategoryLabels[cat][lang]}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-semibold mb-1">Pays</label>
                <input
                  value={originCountry}
                  onChange={(e) => setOriginCountry(e.target.value)}
                  maxLength={2}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-2 text-sm uppercase"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-semibold mb-1">Départ</label>
                <input
                  value={originCity}
                  onChange={(e) => setOriginCity(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-semibold mb-1">Pays</label>
                <input
                  value={destCountry}
                  onChange={(e) => setDestCountry(e.target.value)}
                  maxLength={2}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-2 text-sm uppercase"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-semibold mb-1">Destination</label>
                <input
                  value={destCity}
                  onChange={(e) => setDestCity(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold mb-1">Tonnage (t)</label>
                <input
                  type="number"
                  min={1}
                  value={weightTons}
                  onChange={(e) => setWeightTons(Number(e.target.value))}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Devise</label>
                <select
                  value={currencyCode}
                  onChange={(e) => setCurrencyCode(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-2 text-sm"
                >
                  <option value="XOF">XOF</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="CDF">CDF</option>
                </select>
              </div>
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold mb-1">Description Cargaison</label>
              <input
                value={cargoDesc}
                onChange={(e) => setCargoDesc(e.target.value)}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
                required
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#1260EC] text-white font-semibold text-sm hover:bg-[#0e4ec2] transition"
            >
              Publier sur la Bourse
            </button>
          </form>
        )}

        {/* Onglets */}
        <div className="flex flex-wrap gap-2 border-b border-[var(--border)] pb-3">
          {!isFleetDriver && (
            <button
              onClick={() => setActiveTab("marketplace")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition ${
                activeTab === "marketplace"
                  ? "bg-[#0A1F44] text-white"
                  : "bg-[var(--card)] border border-[var(--border)]"
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              {t.tabMarketplace} ({visibleRequests.length})
            </button>
          )}
          <button
            onClick={() => setActiveTab("missions")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition ${
              activeTab === "missions"
                ? "bg-[#0A1F44] text-white"
                : "bg-[var(--card)] border border-[var(--border)]"
            }`}
          >
            <Waypoints className="h-3.5 w-3.5" />
            {t.tabMissions} ({visibleOrders.length})
          </button>
          {(isCarrier || user.role === "DSI_ADMIN") && (
            <>
              <button
                onClick={() => setActiveTab("carrierOrders")}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition ${
                  activeTab === "carrierOrders"
                    ? "bg-[#0A1F44] text-white"
                    : "bg-[var(--card)] border border-[var(--border)]"
                }`}
              >
                <ClipboardList className="h-3.5 w-3.5" />
                {t.tabCarrierOrders} ({visibleOrders.length})
              </button>
              <button
                onClick={() => setActiveTab("carrierDeliveries")}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition ${
                  activeTab === "carrierDeliveries"
                    ? "bg-[#0A1F44] text-white"
                    : "bg-[var(--card)] border border-[var(--border)]"
                }`}
              >
                <Truck className="h-3.5 w-3.5" />
                {t.tabCarrierDeliveries} ({visibleOrders.filter((o) => o.missionStatus === "Delivered").length})
              </button>
              <button
                onClick={() => setActiveTab("carrierInvoices")}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition ${
                  activeTab === "carrierInvoices"
                    ? "bg-[#0A1F44] text-white"
                    : "bg-[var(--card)] border border-[var(--border)]"
                }`}
              >
                <Receipt className="h-3.5 w-3.5" />
                {t.tabCarrierInvoices} ({transportInvoices.length})
              </button>
              <button
                onClick={() => setActiveTab("carrierPayments")}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition ${
                  activeTab === "carrierPayments"
                    ? "bg-[#0A1F44] text-white"
                    : "bg-[var(--card)] border border-[var(--border)]"
                }`}
              >
                <CreditCard className="h-3.5 w-3.5" />
                {t.tabCarrierPayments} ({transportPayments.length})
              </button>
            </>
          )}
        </div>

        {/* Vue Bourse & Cockpit Quotations */}
        {activeTab === "marketplace" && !isFleetDriver && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Liste des besoins */}
            <div className="lg:col-span-5 space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                {t.publishedRequestsTitle}
              </h2>
              {visibleRequests.map((tr) => {
                const selected = tr.id === activeRequest?.id;
                return (
                  <button
                    key={tr.id}
                    onClick={() => setSelectedRequestId(tr.id)}
                    className={`w-full text-left p-4 rounded-xl border transition ${
                      selected
                        ? "border-[#1260EC] bg-blue-500/5 ring-2 ring-[#1260EC]/20"
                        : "border-[var(--border)] bg-[var(--card)] hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-[#1260EC]">{tr.requestNumber}</span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          tr.status === "Published"
                            ? "bg-amber-500/15 text-[#F7931E]"
                            : "bg-emerald-500/15 text-emerald-600"
                        }`}
                      >
                        {tr.status === "Published" ? t.openForOffers : t.awarded}
                      </span>
                    </div>
                    <div className="font-semibold text-sm mt-1.5">
                      {tr.originCity} ({tr.originCountryCode}) → {tr.destinationCity} (
                      {tr.destinationCountryCode})
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-300 mt-1">
                      {tr.shipperName} · <strong>{tr.weightTons} t</strong> · {vectorLabels[tr.vector][lang]} ·{" "}
                      <span className="font-semibold text-[#1260EC]">
                        {productCategoryLabels[tr.productCategory]?.[lang] ?? tr.productCategory}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-[var(--border)] text-[11px]">
                      <span className="text-slate-400">
                        {t.sourceLabel} :{" "}
                        {tr.sourceType === "SafirCommerce"
                          ? `Safir Commerce (${tr.sourceReferenceNumber})`
                          : t.directShipper}
                      </span>
                      <span className="font-bold text-[#0A1F44] dark:text-[#F7931E]">
                        {tr.quotationsCount} {t.quotationsCountLabel}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Cockpit Quotations (Classement & Sélection ou Soumission) */}
            <div className="lg:col-span-7 space-y-4">
              {activeRequest ? (
                <>
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="text-xs font-semibold text-slate-400">
                          Cockpit Quotations · {activeRequest.requestNumber}
                        </div>
                        <h3 className="text-lg font-extrabold mt-0.5">
                          {activeRequest.cargoDescription}
                        </h3>
                        <p className="text-xs text-slate-500 mt-1">
                          {t.rankingDesc}
                        </p>
                      </div>
                      <span className="px-3 py-1 rounded-lg bg-[#0A1F44] text-white text-xs font-bold">
                        {activeRequest.weightTons} t · {activeRequest.currencyCode}
                      </span>
                    </div>

                    {/* Formulaire soumission offre si Transporteur */}
                    {activeRequest.status === "Published" && isCarrier && (
                      <form
                        onSubmit={handleSubmitQuote}
                        className="p-4 rounded-lg bg-slate-50 dark:bg-[#0A1F44]/60 border border-[var(--border)] grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
                      >
                        <div>
                          <label className="block text-[11px] font-semibold mb-1">
                            {t.rateLabel} ({activeRequest.currencyCode})
                          </label>
                          <input
                            type="number"
                            value={quotePrice}
                            onChange={(e) => setQuotePrice(Number(e.target.value))}
                            className="w-full rounded-md border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold mb-1">{t.delayLabel}</label>
                          <input
                            type="number"
                            value={quoteHours}
                            onChange={(e) => setQuoteHours(Number(e.target.value))}
                            className="w-full rounded-md border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold mb-1">{t.proposedTonsLabel}</label>
                          <input
                            type="number"
                            min={1}
                            max={activeRequest.weightTons}
                            value={quoteProposedTons}
                            onChange={(e) => setQuoteProposedTons(Number(e.target.value))}
                            className="w-full rounded-md border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold mb-1">{t.vehicleLabel}</label>
                          <input
                            value={quoteVehicle}
                            onChange={(e) => setQuoteVehicle(e.target.value)}
                            className="w-full rounded-md border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold mb-1">{t.plateNumberLabel}</label>
                          <input
                            value={quotePlateNumber}
                            onChange={(e) => setQuotePlateNumber(e.target.value)}
                            className="w-full rounded-md border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-xs uppercase"
                          />
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                            <input
                              type="checkbox"
                              checked={quoteHasGps}
                              onChange={(e) => setQuoteHasGps(e.target.checked)}
                              className="rounded"
                            />
                            <Satellite className="h-3.5 w-3.5 text-[#1260EC]" />
                            {t.gpsTrackerLabel}
                          </label>
                          <button
                            type="submit"
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1260EC] text-white text-xs font-semibold hover:bg-[#0e4ec2] transition"
                          >
                            <Send className="h-3.5 w-3.5" />
                            {t.submitOfferBtn}
                          </button>
                        </div>
                      </form>
                    )}

                    {/* Bouton pratique Démo pour simuler une offre sans changer de rôle */}
                    {activeRequest.status === "Published" && !isCarrier && (
                      <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0A1F44]/60 border border-[var(--border)] text-xs">
                        <span className="text-slate-500 dark:text-slate-300">
                          {lang === "FR"
                            ? "Cockpit Donneur d'Ordre : comparez les offres classées et retenez un transporteur."
                            : "Shipper Cockpit: compare ranked offers and award a carrier."}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            submitQuotation({
                              transportRequestId: activeRequest.id,
                              carrierName: `Transporteur Sahel #${Math.floor(10 + Math.random() * 89)}`,
                              vehicleLabel: "Plateau 40T (ML-7720-MD)",
                              vehiclePlateNumber: "ML-7720-MD",
                              hasGpsTracker: true,
                              proposedQuantityTons: activeRequest.weightTons,
                              proposedPrice: Math.floor(1100000 + Math.random() * 450000),
                              estimatedTransitHours: Math.floor(36 + Math.random() * 24),
                              carrierRating: 4.6,
                            })
                          }
                          className="px-2.5 py-1 rounded-md border border-[#1260EC] text-[#1260EC] font-semibold hover:bg-[#1260EC] hover:text-white transition whitespace-nowrap"
                        >
                          {lang === "FR" ? "+ Recevoir une offre" : "+ Receive Quote"}
                        </button>
                      </div>
                    )}

                    {/* Classement des offres reçues */}
                    <div className="space-y-2.5">
                      {isCarrier && (
                        <div className="text-[11px] px-3 py-2 rounded-lg bg-blue-500/10 border border-blue-500/20 text-[#1260EC] font-medium">
                          {t.sealedBidNote}
                        </div>
                      )}
                      {requestQuotations.length === 0 ? (
                        <div className="text-sm text-slate-400 py-6 text-center">
                          Aucune quotation reçue pour le moment. Soumettez une offre ci-dessus pour
                          tester le classement !
                        </div>
                      ) : (
                        requestQuotations.map((q, idx) => (
                          <div
                            key={q.id}
                            onClick={() => setSelectedQuoteModal(q)}
                            className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer transition hover:border-[#1260EC] ${
                              q.status === "Selected"
                                ? "border-emerald-500 bg-emerald-500/5"
                                : "border-[var(--border)] bg-[var(--background)]"
                            }`}
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="h-6 w-6 rounded-full bg-[#0A1F44] text-white text-xs font-bold flex items-center justify-center">
                                  #{idx + 1}
                                </span>
                                <span className="font-bold text-sm">{q.carrierName}</span>
                                <span className="inline-flex items-center gap-0.5 text-xs text-[#F7931E] font-semibold">
                                  <Star className="h-3.5 w-3.5 fill-[#F7931E]" />
                                  {q.carrierRating}
                                </span>
                                <span className="text-[11px] px-2 py-0.5 rounded bg-blue-500/10 text-[#1260EC] font-semibold">
                                  Score {q.rankingScore}
                                </span>
                                <span
                                  className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded font-semibold ${
                                    q.hasGpsTracker
                                      ? "bg-emerald-500/10 text-emerald-600"
                                      : "bg-slate-200/60 text-slate-500 dark:bg-white/10"
                                  }`}
                                >
                                  <Satellite className="h-3 w-3" />
                                  GPS: {q.hasGpsTracker ? t.yesLabel : t.noLabel}
                                </span>
                                {q.proposedQuantityTons < activeRequest.weightTons && (
                                  <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/15 text-[#F7931E] font-semibold">
                                    {q.proposedQuantityTons}t / {activeRequest.weightTons}t
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-slate-500">
                                {q.vehicleLabel} · {q.vehiclePlateNumber} · {t.delayLabel}:{" "}
                                <strong>{q.estimatedTransitHours} h</strong> ·{" "}
                                <span className="text-[#1260EC] underline">
                                  {lang === "FR" ? "Voir détails" : "View details"}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-4">
                              <div className="text-right">
                                <div className="font-extrabold text-base">
                                  {q.proposedPrice.toLocaleString("fr-FR")} {q.currencyCode}
                                </div>
                              </div>
                              {activeRequest.status === "Published" && !isCarrier ? (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    selectQuotation(activeRequest.id, q.id);
                                    setActiveTab("missions");
                                  }}
                                  className="px-3.5 py-2 rounded-lg bg-[#F7931E] text-white text-xs font-semibold hover:bg-[#e08212] transition whitespace-nowrap"
                                >
                                  {t.selectOfferBtn}
                                </button>
                              ) : q.status === "Selected" ? (
                                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                                  <CheckCircle2 className="h-4 w-4" />
                                  {t.selectedOrderBadge}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        )}

        {/* Vue Suivi Missions */}
        {activeTab === "missions" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {isFleetDriver ? (
                <div className="text-xs bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 rounded-lg px-4 py-2.5">
                  {t.driverRbacNote}
                </div>
              ) : (
                <div />
              )}

              {/* Toggle Vue Tableau vs Vue Graphique Corridor */}
              <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--card)] p-1">
                <button
                  onClick={() => setMissionViewMode("graph")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    missionViewMode === "graph"
                      ? "bg-[#0A1F44] text-white"
                      : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  {t.viewModeGraph}
                </button>
                <button
                  onClick={() => setMissionViewMode("table")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    missionViewMode === "table"
                      ? "bg-[#0A1F44] text-white"
                      : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  <Table2 className="h-3.5 w-3.5" />
                  {t.viewModeTable}
                </button>
              </div>
            </div>

            {missionViewMode === "table" ? (
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 dark:bg-[#0A1F44] text-xs uppercase text-slate-500 dark:text-slate-300 border-b border-[var(--border)]">
                      <tr>
                        <th className="px-4 py-3">N° BCT</th>
                        <th className="px-4 py-3">{t.colRoute}</th>
                        <th className="px-4 py-3">{lang === "FR" ? "Transporteur" : "Carrier"}</th>
                        <th className="px-4 py-3">{t.locationMilestoneLabel}</th>
                        <th className="px-4 py-3">{t.colStatus}</th>
                        {!isFleetDriver && <th className="px-4 py-3">{t.agreedAmount}</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {visibleOrders.map((order) => (
                        <tr key={order.id} className="hover:bg-slate-50/70 dark:hover:bg-white/5">
                          <td className="px-4 py-3.5 font-bold text-[#1260EC]">{order.transportOrderNumber}</td>
                          <td className="px-4 py-3.5 font-medium">{order.route}</td>
                          <td className="px-4 py-3.5 text-slate-500">{order.carrierName}</td>
                          <td className="px-4 py-3.5 text-xs">{order.currentLocationLabel}</td>
                          <td className="px-4 py-3.5">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#F7931E]/15 text-[#F7931E]">
                              {missionStatusLabels[order.missionStatus][lang]}
                            </span>
                          </td>
                          {!isFleetDriver && (
                            <td className="px-4 py-3.5 font-bold">
                              {order.agreedPrice.toLocaleString("fr-FR")} {order.currencyCode}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
            <div className="space-y-4">
              <CorridorMap orders={visibleOrders} lang={lang} />
              <div className="grid grid-cols-1 gap-4">
              {visibleOrders.map((order) => {
                const steps: MissionStatus[] = [
                  "Assigned",
                  "EnRouteToOrigin",
                  "AtLoadingSite",
                  "Loaded",
                  "InTransit",
                  "Delivered",
                ];
                const currentIdx = steps.indexOf(order.missionStatus);
                return (
                <div
                  key={order.id}
                  className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-4 shadow-sm"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2.5">
                        <span className="font-extrabold text-base text-[#1260EC]">
                          {order.transportOrderNumber}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#F7931E]/15 text-[#F7931E]">
                          {missionStatusLabels[order.missionStatus][lang]}
                        </span>
                      </div>
                      <div className="text-sm font-semibold">
                        {order.route} · <span className="text-slate-500">{order.carrierName}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-300">
                        <MapPin className="h-3.5 w-3.5 text-[#1260EC]" />
                        <span>{t.locationMilestoneLabel} : {order.currentLocationLabel}</span>
                      </div>
                      {!isFleetDriver && (
                        <div className="text-xs font-bold text-emerald-600">
                          {t.agreedAmount} : {order.agreedPrice.toLocaleString("fr-FR")}{" "}
                          {order.currencyCode}
                        </div>
                      )}
                    </div>

                    {/* Contrôle rapide des jalons (réservé Transporteur / Chauffeur / DSI) */}
                    {(isCarrier || isFleetDriver || user.role === "DSI_ADMIN") && (
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          value={locationInput}
                          onChange={(e) => setLocationInput(e.target.value)}
                          placeholder={lang === "FR" ? "Localisation..." : "Location..."}
                          className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-xs w-48"
                        />
                        {(
                          [
                            "EnRouteToOrigin",
                            "AtLoadingSite",
                            "Loaded",
                            "InTransit",
                            "Delivered",
                          ] as MissionStatus[]
                        ).map((st) => (
                          <button
                            key={st}
                            onClick={() => updateMissionStatus(order.id, st, locationInput)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition ${
                              order.missionStatus === st
                                ? "bg-[#0A1F44] text-white border-[#0A1F44]"
                                : "border-[var(--border)] hover:bg-slate-100 dark:hover:bg-white/10"
                            }`}
                          >
                            {missionStatusLabels[st][lang]}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Vue Graphique Corridor (Timeline visuelle 6 étapes) */}
                  <div className="pt-3 border-t border-[var(--border)]">
                    <div className="grid grid-cols-6 gap-1.5">
                      {steps.map((st, sIdx) => {
                        const reached = sIdx <= currentIdx;
                        return (
                          <div key={st} className="space-y-1.5">
                            <div
                              className={`h-2 rounded-full transition-all ${
                                reached ? "bg-[#1260EC]" : "bg-slate-200 dark:bg-white/10"
                              }`}
                            />
                            <div
                              className={`text-[10px] font-semibold truncate ${
                                sIdx === currentIdx
                                  ? "text-[#F7931E]"
                                  : reached
                                    ? "text-slate-700 dark:text-slate-200"
                                    : "text-slate-400"
                              }`}
                            >
                              {missionStatusLabels[st][lang]}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
            </div>
            )}
          </div>
        )}

        {/* Onglets Transporteur V2 : Bons de Commande Transport, Livraisons, Factures, Paiements */}
        {(activeTab === "carrierOrders" || activeTab === "carrierDeliveries") && (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-[#0A1F44] text-xs uppercase text-slate-500 dark:text-slate-300 border-b border-[var(--border)]">
                  <tr>
                    <th className="px-5 py-3.5">N° BCT</th>
                    <th className="px-5 py-3.5">{lang === "FR" ? "Donneur d'Ordre" : "Shipper"}</th>
                    <th className="px-5 py-3.5">{t.colRoute}</th>
                    <th className="px-5 py-3.5">{t.locationMilestoneLabel}</th>
                    <th className="px-5 py-3.5">{t.agreedAmount}</th>
                    <th className="px-5 py-3.5">{t.colStatus}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {(activeTab === "carrierDeliveries"
                    ? visibleOrders.filter((o) => o.missionStatus === "Delivered")
                    : visibleOrders
                  ).map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50/70 dark:hover:bg-white/5">
                      <td className="px-5 py-4 font-bold text-[#1260EC]">{o.transportOrderNumber}</td>
                      <td className="px-5 py-4">{o.shipperName}</td>
                      <td className="px-5 py-4">{o.route}</td>
                      <td className="px-5 py-4 text-xs">{o.currentLocationLabel}</td>
                      <td className="px-5 py-4 font-bold">
                        {o.agreedPrice.toLocaleString("fr-FR")} {o.currencyCode}
                      </td>
                      <td className="px-5 py-4">
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#F7931E]/15 text-[#F7931E]">
                          {missionStatusLabels[o.missionStatus][lang]}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === "carrierInvoices" && (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-[#0A1F44] text-xs uppercase text-slate-500 dark:text-slate-300 border-b border-[var(--border)]">
                  <tr>
                    <th className="px-5 py-3.5">{t.colInvoiceNum}</th>
                    <th className="px-5 py-3.5">N° BCT</th>
                    <th className="px-5 py-3.5">{lang === "FR" ? "Donneur d'Ordre" : "Shipper"}</th>
                    <th className="px-5 py-3.5">{t.colAmount}</th>
                    <th className="px-5 py-3.5">{t.colStatus}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {transportInvoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50/70 dark:hover:bg-white/5">
                      <td className="px-5 py-4 font-bold text-[#1260EC]">{inv.invoiceNumber}</td>
                      <td className="px-5 py-4 font-medium">{inv.transportOrderNumber}</td>
                      <td className="px-5 py-4">{inv.shipperName}</td>
                      <td className="px-5 py-4 font-bold">
                        {inv.amount.toLocaleString("fr-FR")} {inv.currencyCode}
                      </td>
                      <td className="px-5 py-4">
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600">
                          {inv.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === "carrierPayments" && (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-[#0A1F44] text-xs uppercase text-slate-500 dark:text-slate-300 border-b border-[var(--border)]">
                  <tr>
                    <th className="px-5 py-3.5">Référence</th>
                    <th className="px-5 py-3.5">N° BCT</th>
                    <th className="px-5 py-3.5">{lang === "FR" ? "Type" : "Type"}</th>
                    <th className="px-5 py-3.5">{t.colAmount}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {transportPayments.map((tp) => (
                    <tr key={tp.id} className="hover:bg-slate-50/70 dark:hover:bg-white/5">
                      <td className="px-5 py-4 font-bold text-[#1260EC]">{tp.paymentNumber}</td>
                      <td className="px-5 py-4 font-medium">{tp.transportOrderNumber}</td>
                      <td className="px-5 py-4">
                        <span className="px-2.5 py-0.5 rounded bg-blue-500/10 text-[#1260EC] text-xs font-semibold">
                          {tp.paymentType === "ADVANCE_40"
                            ? lang === "FR"
                              ? "Avance (40%)"
                              : "Advance (40%)"
                            : tp.paymentType === "BALANCE_60"
                              ? lang === "FR"
                                ? "Solde (60%)"
                                : "Balance (60%)"
                              : lang === "FR"
                                ? "Paiement complet"
                                : "Full Payment"}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-bold text-emerald-600">
                        {tp.amount.toLocaleString("fr-FR")} {tp.currencyCode}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Modal Détails de l'Offre (Transport V2) */}
        {selectedQuoteModal && activeRequest && (
          <div
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setSelectedQuoteModal(null)}
          >
            <div
              className="w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-4 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <div>
                  <div className="text-xs font-semibold text-[#1260EC]">{t.quoteDetailsTitle}</div>
                  <h3 className="text-lg font-extrabold">{selectedQuoteModal.carrierName}</h3>
                </div>
                <button
                  onClick={() => setSelectedQuoteModal(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl border border-[var(--border)] p-3">
                  <div className="text-xs text-slate-400">{t.rateLabel}</div>
                  <div className="font-extrabold text-base mt-0.5">
                    {selectedQuoteModal.proposedPrice.toLocaleString("fr-FR")} {selectedQuoteModal.currencyCode}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border)] p-3">
                  <div className="text-xs text-slate-400">Score</div>
                  <div className="font-extrabold text-base text-[#1260EC] mt-0.5">
                    {selectedQuoteModal.rankingScore} / 100
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border)] p-3">
                  <div className="text-xs text-slate-400">{t.plateNumberLabel}</div>
                  <div className="font-bold mt-0.5">{selectedQuoteModal.vehiclePlateNumber}</div>
                </div>
                <div className="rounded-xl border border-[var(--border)] p-3">
                  <div className="text-xs text-slate-400">{t.gpsTrackerLabel}</div>
                  <div className="font-bold mt-0.5">
                    {selectedQuoteModal.hasGpsTracker ? t.yesLabel : t.noLabel}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border)] p-3">
                  <div className="text-xs text-slate-400">{t.proposedTonsLabel}</div>
                  <div className="font-bold mt-0.5">
                    {selectedQuoteModal.proposedQuantityTons} t / {activeRequest.weightTons} t
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border)] p-3">
                  <div className="text-xs text-slate-400">{t.delayLabel}</div>
                  <div className="font-bold mt-0.5">{selectedQuoteModal.estimatedTransitHours} h</div>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  onClick={() => setSelectedQuoteModal(null)}
                  className="px-4 py-2 rounded-xl border border-[var(--border)] text-sm font-semibold"
                >
                  {t.cancelBtn}
                </button>
                {activeRequest.status === "Published" && !isCarrier && (
                  <button
                    onClick={() => {
                      selectQuotation(activeRequest.id, selectedQuoteModal.id);
                      setSelectedQuoteModal(null);
                      setActiveTab("missions");
                    }}
                    className="px-5 py-2 rounded-xl bg-[#F7931E] text-white text-sm font-semibold hover:bg-[#e08212] transition"
                  >
                    {t.selectOfferBtn}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </SafirShell>
  );
}
