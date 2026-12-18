"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BadgePercent,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Download,
  Factory,
  FileSpreadsheet,
  Package,
  Pencil,
  Plus,
  Receipt,
  Truck,
  X,
} from "lucide-react";
import { SafirShell } from "@/components/SafirShell";
import { useAuth } from "@/lib/auth-context";
import { invoiceStatusLabels, poStatusLabels, translations } from "@/lib/i18n";
import { useStore } from "@/lib/store-context";
import { CommercePayment, PickupOrderStatus } from "@/lib/types";

type TabKey = "orders" | "pickups" | "deliveries" | "invoices" | "payments" | "rebates" | "reporting";

export default function CommercePage() {
  const router = useRouter();
  const { user, lang } = useAuth();
  const t = translations[lang];
  const {
    actors,
    purchaseOrders,
    productsCatalog,
    pickupOrders,
    deliveryNotes,
    invoices,
    commercePayments,
    commerceRebates,
    createPurchaseOrder,
    updatePurchaseOrder,
    createCommercePayment,
    acknowledgeCommercePayment,
    createCommerceRebate,
    factoryEmitPickupOrder,
    factoryAdvancePickupStatus,
    requestTransportFromPickup,
  } = useStore();

  const currentDistActor =
    actors.find((a) => a.email.toLowerCase() === user.email.toLowerCase()) ??
    actors.find((a) => a.role === "DISTRIBUTOR");
  const authorizedFactories = currentDistActor?.authorizedFactories ?? [
    "Cimenterie du Sahel",
    "Grands Moulins du Mali",
    "Dépôt Pétrolier Bamako",
  ];

  const [activeTab, setActiveTab] = useState<TabKey>("orders");
  const [factoryName, setFactoryName] = useState(authorizedFactories[0] ?? "Cimenterie du Sahel");
  const factoryProducts = productsCatalog.filter((p) => p.factoryName === factoryName);
  const selectableProducts = factoryProducts.length > 0 ? factoryProducts : productsCatalog;
  const [productName, setProductName] = useState(
    selectableProducts[0]?.name ?? "Ciment CEM II 42.5 (Vrac/Sacs)"
  );
  const [customProductName, setCustomProductName] = useState("");
  const [quantityTons, setQuantityTons] = useState(40);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [editingPoId, setEditingPoId] = useState<string | null>(null);
  const [editQty, setEditQty] = useState(40);

  // Phase 2: Paiements & Ristournes
  const [payFactory, setPayFactory] = useState(authorizedFactories[0] ?? "Cimenterie du Sahel");
  const [payAmount, setPayAmount] = useState(1500000);
  const [payMethod, setPayMethod] = useState<CommercePayment["paymentMethod"]>("BANK_TRANSFER");
  const [payPoRef, setPayPoRef] = useState("");

  const [rebDist, setRebDist] = useState("Bamako Négoce & Distribution");
  const [rebPeriod, setRebPeriod] = useState("Décembre 2026");
  const [rebReason, setRebReason] = useState("Ristourne volume mensuel");
  const [rebAmount, setRebAmount] = useState(350000);

  const isFactoryView = user.role === "FACTORY_ADMIN";
  const hasCommerceAccess =
    user.role === "DISTRIBUTOR" || user.role === "FACTORY_ADMIN" || user.role === "DSI_ADMIN";

  if (!hasCommerceAccess) {
    return (
      <SafirShell>
        <div className="max-w-lg mx-auto mt-16 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8 text-center space-y-2">
          <h1 className="text-lg font-extrabold">
            {lang === "FR" ? "Accès non autorisé à Safir Commerce" : "Access restricted to Safir Commerce"}
          </h1>
          <p className="text-sm text-slate-500">
            {lang === "FR"
              ? "Votre profil est rattaché à Safir Transport."
              : "Your role belongs to Safir Transport."}
          </p>
        </div>
      </SafirShell>
    );
  }

  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const isCustom = productName === "__CUSTOM__";
    const resolvedName = (isCustom ? customProductName : productName).trim();
    if (!resolvedName) return;
    const matched = productsCatalog.find(
      (p) => p.factoryName === factoryName && p.name === resolvedName
    );
    createPurchaseOrder(factoryName, resolvedName, quantityTons, matched?.unitPrice ?? 80000);
    if (isCustom) {
      setProductName(resolvedName);
      setCustomProductName("");
    }
    setShowCreateForm(false);
  };

  const handleFindTruck = (pickupId: string) => {
    requestTransportFromPickup(pickupId);
    router.push("/transport");
  };

  const handleExportOrdersCsv = () => {
    const header = ["N° Commande", "Usine", "Distributeur", "Produit", "Tonnage (t)", "Montant", "Devise", "Statut"];
    const rows = purchaseOrders.map((po) => [
      po.orderNumber,
      po.factoryName,
      po.distributorName,
      po.productName,
      String(po.quantityTons),
      String(po.totalAmount),
      po.currencyCode,
      po.status,
    ]);
    const csv = "\uFEFF" + [header, ...rows].map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(";")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `safir-commerce-bc-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <SafirShell>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1260EC]">
              <Factory className="h-4 w-4" />
              <span>{isFactoryView ? t.commerceFactorySubtitle : t.commerceDistSubtitle}</span>
            </div>
            <h1 className="text-2xl font-extrabold mt-1">Safir Commerce</h1>
          </div>

          {!isFactoryView && (
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  setActiveTab("pickups");
                  setShowCreateForm(false);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--card)] text-sm font-semibold hover:border-[#1260EC] transition shadow-sm"
              >
                <Package className="h-4 w-4 text-[#F7931E]" />
                {t.tabPickups} ({pickupOrders.length})
              </button>
              <button
                onClick={() => {
                  setActiveTab("orders");
                  setShowCreateForm((v) => !v);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1260EC] text-white text-sm font-semibold hover:bg-[#0e4ec2] transition shadow-sm"
              >
                <Plus className="h-4 w-4" />
                {t.newPoBtn}
              </button>
            </div>
          )}
        </div>

        {/* Formulaire création BC aéré (Distributeur) */}
        {showCreateForm && !isFactoryView && (
          <form
            onSubmit={handleCreateOrder}
            className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-5 shadow-sm"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h2 className="text-base font-bold">{t.newPoBtn}</h2>
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label className="block text-xs font-semibold mb-2">{t.factoryLabel}</label>
                <select
                  value={factoryName}
                  onChange={(e) => {
                    const nextFactory = e.target.value;
                    setFactoryName(nextFactory);
                    const nextList = productsCatalog.filter((p) => p.factoryName === nextFactory);
                    if (nextList.length > 0) {
                      setProductName(nextList[0].name);
                      setCustomProductName("");
                    } else {
                      setProductName("__CUSTOM__");
                    }
                  }}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm"
                >
                  {authorizedFactories.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-2">{t.productLabel}</label>
                <select
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm"
                >
                  {selectableProducts.map((p) => (
                    <option key={`${p.factoryName}-${p.name}`} value={p.name}>
                      {p.name} ({p.unitPrice.toLocaleString("fr-FR")} XOF/t)
                    </option>
                  ))}
                  <option value="__CUSTOM__">
                    {lang === "FR"
                      ? "+ Autre produit (saisir manuellement)"
                      : "+ Other product (enter manually)"}
                  </option>
                </select>
                {productName === "__CUSTOM__" && (
                  <input
                    value={customProductName}
                    onChange={(e) => setCustomProductName(e.target.value)}
                    placeholder={
                      lang === "FR"
                        ? "Saisir le nom du nouveau produit..."
                        : "Enter new product name..."
                    }
                    className="mt-2 w-full rounded-xl border border-[#1260EC] bg-[var(--background)] px-3.5 py-2.5 text-sm"
                    required
                  />
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold mb-2">{t.qtyTonsLabel}</label>
                <input
                  type="number"
                  min={1}
                  value={quantityTons}
                  onChange={(e) => setQuantityTons(Number(e.target.value))}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm"
                  required
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="px-4 py-2.5 rounded-xl border border-[var(--border)] text-sm font-semibold hover:bg-slate-50 dark:hover:bg-white/5"
              >
                {t.cancelBtn}
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#F7931E] text-white font-semibold text-sm hover:bg-[#e08212] transition"
              >
                {t.sendPoBtn}
              </button>
            </div>
          </form>
        )}

        {/* Onglets */}
        <div className="flex flex-wrap gap-2.5 border-b border-[var(--border)] pb-3.5">
          <TabButton
            active={activeTab === "orders"}
            onClick={() => setActiveTab("orders")}
            icon={ClipboardList}
            label={isFactoryView ? t.tabOrdersFactory : t.tabOrdersDist}
            count={purchaseOrders.length}
          />
          <TabButton
            active={activeTab === "pickups"}
            onClick={() => setActiveTab("pickups")}
            icon={Package}
            label={t.tabPickups}
            count={pickupOrders.length}
          />
          <TabButton
            active={activeTab === "deliveries"}
            onClick={() => setActiveTab("deliveries")}
            icon={FileSpreadsheet}
            label={isFactoryView ? t.tabDeliveriesFactory : t.tabDeliveriesDist}
            count={deliveryNotes.length}
          />
          <TabButton
            active={activeTab === "invoices"}
            onClick={() => setActiveTab("invoices")}
            icon={Receipt}
            label={isFactoryView ? t.tabInvoicesFactory : t.tabInvoicesDist}
            count={invoices.length}
          />
          <TabButton
            active={activeTab === "payments"}
            onClick={() => setActiveTab("payments")}
            icon={CreditCard}
            label={t.tabPayments}
            count={commercePayments.length}
          />
          <TabButton
            active={activeTab === "rebates"}
            onClick={() => setActiveTab("rebates")}
            icon={BadgePercent}
            label={t.tabRebates}
            count={commerceRebates.length}
          />
          {(isFactoryView || user.role === "DSI_ADMIN") && (
            <TabButton
              active={activeTab === "reporting"}
              onClick={() => setActiveTab("reporting")}
              icon={BarChart3}
              label={t.tabFactoryReporting}
              count={purchaseOrders.length}
            />
          )}
        </div>

        {/* Contenu onglets — Tableaux spacieux */}
        {activeTab === "orders" && (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-[#0A1F44] text-xs uppercase text-slate-500 dark:text-slate-300 border-b border-[var(--border)]">
                  <tr>
                    <th className="px-5 py-3.5">{t.colOrderNum}</th>
                    <th className="px-5 py-3.5">{t.colFactory}</th>
                    <th className="px-5 py-3.5">{t.colProduct}</th>
                    <th className="px-5 py-3.5">{t.colTonnage}</th>
                    <th className="px-5 py-3.5">{t.colAmount}</th>
                    <th className="px-5 py-3.5">{t.colStatus}</th>
                    <th className="px-5 py-3.5 text-right">
                      {isFactoryView ? t.colFactoryAction : t.colAction}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {purchaseOrders.map((po) => (
                    <tr key={po.id} className="hover:bg-slate-50/70 dark:hover:bg-white/5">
                      <td className="px-5 py-4 font-semibold text-[#1260EC] whitespace-nowrap">
                        {po.orderNumber}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">{po.factoryName}</td>
                      <td className="px-5 py-4">{po.productName}</td>
                      <td className="px-5 py-4 font-medium whitespace-nowrap">
                        {editingPoId === po.id ? (
                          <input
                            type="number"
                            min={1}
                            value={editQty}
                            onChange={(e) => setEditQty(Number(e.target.value))}
                            className="w-24 rounded-lg border border-[#1260EC] bg-[var(--background)] px-2.5 py-1.5 text-sm"
                          />
                        ) : (
                          `${po.quantityTons} t`
                        )}
                      </td>
                      <td className="px-5 py-4 font-semibold whitespace-nowrap">
                        {po.totalAmount.toLocaleString("fr-FR")} {po.currencyCode}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-[#1260EC]">
                          {poStatusLabels[po.status]?.[lang] ?? po.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        {isFactoryView ? (
                          <button
                            onClick={() => {
                              factoryEmitPickupOrder(po.id, Math.min(40, po.quantityTons));
                              setActiveTab("pickups");
                            }}
                            className="px-3.5 py-2 rounded-lg bg-[#0A1F44] text-white text-xs font-semibold hover:bg-[#1260EC] transition"
                          >
                            {t.emitPickupBtn}
                          </button>
                        ) : po.status === "SUBMITTED" ? (
                          editingPoId === po.id ? (
                            <div className="inline-flex gap-2">
                              <button
                                onClick={() => {
                                  updatePurchaseOrder(po.id, editQty);
                                  setEditingPoId(null);
                                }}
                                className="px-3 py-1.5 rounded-lg bg-[#1260EC] text-white text-xs font-semibold"
                              >
                                {t.saveChangesBtn}
                              </button>
                              <button
                                onClick={() => setEditingPoId(null)}
                                className="px-3 py-1.5 rounded-lg border border-[var(--border)] text-xs"
                              >
                                {t.cancelBtn}
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => {
                                setEditingPoId(po.id);
                                setEditQty(po.quantityTons);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] text-xs font-semibold hover:border-[#1260EC] transition"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              {t.editBtn}
                            </button>
                          )
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === "pickups" && (
          <div className="space-y-4">
            <div className="text-xs text-slate-500 dark:text-slate-300 bg-blue-500/5 border border-blue-500/20 rounded-xl px-4 py-3">
              {t.pickupRuleNote}
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 dark:bg-[#0A1F44] text-xs uppercase text-slate-500 dark:text-slate-300 border-b border-[var(--border)]">
                    <tr>
                      <th className="px-5 py-3.5">{t.colPickupNum}</th>
                      <th className="px-5 py-3.5">{t.colPoRef}</th>
                      <th className="px-5 py-3.5">{t.colRoute}</th>
                      <th className="px-5 py-3.5">{t.colTonnage}</th>
                      <th className="px-5 py-3.5">{t.colFactoryStatus}</th>
                      <th className="px-5 py-3.5 text-right">{t.colAction}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {pickupOrders.map((be) => (
                      <tr key={be.id} className="hover:bg-slate-50/70 dark:hover:bg-white/5">
                        <td className="px-5 py-4 font-bold whitespace-nowrap">{be.pickupNumber}</td>
                        <td className="px-5 py-4 text-slate-500 whitespace-nowrap">{be.purchaseOrderNumber}</td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          {be.factoryName} ({be.factoryCity}) → {be.distributorCity}
                        </td>
                        <td className="px-5 py-4 font-medium whitespace-nowrap">{be.quantityTons} t</td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <PickupStatusBadge status={be.status} t={t} />
                        </td>
                        <td className="px-5 py-4 text-right whitespace-nowrap">
                          {isFactoryView ? (
                            be.status !== "LOADED_EXITED" ? (
                              <button
                                onClick={() => factoryAdvancePickupStatus(be.id)}
                                className="px-3.5 py-2 rounded-lg bg-[#1260EC] text-white text-xs font-semibold hover:bg-[#0e4ec2] transition"
                              >
                                {be.status === "OPEN" ? t.markGateBtn : t.markExitBtn}
                              </button>
                            ) : (
                              <span className="text-xs text-emerald-600 font-semibold">{t.closedBl}</span>
                            )
                          ) : be.status === "OPEN" && !be.transportRequested ? (
                            <button
                              onClick={() => handleFindTruck(be.id)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F7931E] text-white text-xs font-semibold hover:bg-[#e08212] transition"
                            >
                              <Truck className="h-3.5 w-3.5" />
                              {t.findTruckBtn}
                            </button>
                          ) : be.transportRequested ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1260EC]">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {t.transferredTransport}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === "deliveries" && (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-[#0A1F44] text-xs uppercase text-slate-500 dark:text-slate-300 border-b border-[var(--border)]">
                  <tr>
                    <th className="px-5 py-3.5">{t.colDeliveryNum}</th>
                    <th className="px-5 py-3.5">{t.colPickupNum}</th>
                    <th className="px-5 py-3.5">{t.colPoRef}</th>
                    <th className="px-5 py-3.5">{t.colFactory}</th>
                    <th className="px-5 py-3.5">{t.colDeliveredWeight}</th>
                    <th className="px-5 py-3.5">{t.colIssuedAt}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {deliveryNotes.map((bl) => (
                    <tr key={bl.id} className="hover:bg-slate-50/70 dark:hover:bg-white/5">
                      <td className="px-5 py-4 font-semibold text-[#1260EC]">{bl.deliveryNoteNumber}</td>
                      <td className="px-5 py-4 font-medium">{bl.pickupNumber}</td>
                      <td className="px-5 py-4 text-slate-500">{bl.purchaseOrderNumber}</td>
                      <td className="px-5 py-4">{bl.factoryName}</td>
                      <td className="px-5 py-4 font-medium">{bl.deliveredQuantityTons} t</td>
                      <td className="px-5 py-4 text-slate-500">
                        {new Date(bl.issuedAt).toLocaleDateString(lang === "FR" ? "fr-FR" : "en-US")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === "invoices" && (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-[#0A1F44] text-xs uppercase text-slate-500 dark:text-slate-300 border-b border-[var(--border)]">
                  <tr>
                    <th className="px-5 py-3.5">{t.colInvoiceNum}</th>
                    <th className="px-5 py-3.5">{t.colBlRef}</th>
                    <th className="px-5 py-3.5">{t.colPickupNum}</th>
                    <th className="px-5 py-3.5">{t.colPoRef}</th>
                    <th className="px-5 py-3.5">{t.colFactory}</th>
                    <th className="px-5 py-3.5">{t.colAmount}</th>
                    <th className="px-5 py-3.5">{t.colStatus}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50/70 dark:hover:bg-white/5">
                      <td className="px-5 py-4 font-semibold">{inv.invoiceNumber}</td>
                      <td className="px-5 py-4 text-[#1260EC] font-medium">{inv.deliveryNoteNumber}</td>
                      <td className="px-5 py-4">{inv.pickupNumber}</td>
                      <td className="px-5 py-4 text-slate-500">{inv.purchaseOrderNumber}</td>
                      <td className="px-5 py-4">{inv.factoryName}</td>
                      <td className="px-5 py-4 font-bold">
                        {inv.amount.toLocaleString("fr-FR")} {inv.currencyCode}
                      </td>
                      <td className="px-5 py-4">
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600">
                          {invoiceStatusLabels[inv.status]?.[lang] ?? inv.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Paiements & Avances (Commerce V2) */}
        {activeTab === "payments" && (
          <div className="space-y-6">
            {!isFactoryView && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createCommercePayment({
                    factoryName: payFactory,
                    distributorName: user.tenantName,
                    amount: payAmount,
                    currencyCode: user.currencyCode || "XOF",
                    paymentMethod: payMethod,
                    purchaseOrderNumber: payPoRef,
                  });
                  setPayPoRef("");
                }}
                className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-4 shadow-sm"
              >
                <div className="font-bold text-base flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-[#1260EC]" />
                  {t.payBtn}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">{t.factoryLabel}</label>
                    <select
                      value={payFactory}
                      onChange={(e) => setPayFactory(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
                    >
                      {authorizedFactories.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">{t.paymentAmountLabel}</label>
                    <input
                      type="number"
                      min={1000}
                      value={payAmount}
                      onChange={(e) => setPayAmount(Number(e.target.value))}
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">{t.paymentMethodLabel}</label>
                    <select
                      value={payMethod}
                      onChange={(e) => setPayMethod(e.target.value as CommercePayment["paymentMethod"])}
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
                    >
                      <option value="BANK_TRANSFER">{lang === "FR" ? "Virement bancaire" : "Bank Transfer"}</option>
                      <option value="MOBILE_MONEY">Orange Money / Mobile Money</option>
                      <option value="CHEQUE">{lang === "FR" ? "Chèque" : "Cheque"}</option>
                      <option value="CASH">{lang === "FR" ? "Cash / Espèces" : "Cash"}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">{t.optionalPoRefLabel}</label>
                    <input
                      value={payPoRef}
                      onChange={(e) => setPayPoRef(e.target.value)}
                      placeholder="Ex: BC-20261212-1042"
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-[#1260EC] text-white text-sm font-semibold hover:bg-[#0e4ec2] transition"
                  >
                    {t.submitPaymentBtn}
                  </button>
                </div>
              </form>
            )}

            {/* Solde Actualisé Distributeur & Usine (Paiements reconnus - BE consommés) */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-sm">
              <div className="font-bold text-sm mb-3">{t.balancePerDistTitle}</div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-sm">
                {(() => {
                  const distName = "Bamako Négoce & Distribution";
                  const recognizedPaid = commercePayments
                    .filter((p) => p.status === "CONFIRMED")
                    .reduce((acc, p) => acc + p.amount, 0);
                  const rebated = commerceRebates.reduce((acc, r) => acc + r.amount, 0);
                  const consumedPickups = pickupOrders.reduce(
                    (acc, be) => acc + be.quantityTons * 80000,
                    0
                  );
                  const availableCredit = recognizedPaid + rebated - consumedPickups;
                  return (
                    <>
                      <div className="rounded-xl border border-[var(--border)] p-3.5">
                        <div className="text-xs text-slate-400">{distName} · {t.recognizedByFactory}</div>
                        <div className="text-lg font-extrabold text-emerald-600 mt-1">
                          {recognizedPaid.toLocaleString("fr-FR")} XOF
                        </div>
                      </div>
                      <div className="rounded-xl border border-[var(--border)] p-3.5">
                        <div className="text-xs text-slate-400">{t.totalRebates}</div>
                        <div className="text-lg font-extrabold text-[#1260EC] mt-1">
                          +{rebated.toLocaleString("fr-FR")} XOF
                        </div>
                      </div>
                      <div className="rounded-xl border border-[var(--border)] p-3.5">
                        <div className="text-xs text-slate-400">{t.consumedPickupsLabel}</div>
                        <div className="text-lg font-extrabold text-slate-700 dark:text-slate-200 mt-1">
                          -{consumedPickups.toLocaleString("fr-FR")} XOF
                        </div>
                      </div>
                      <div className="rounded-xl border border-[var(--border)] p-3.5">
                        <div className="text-xs text-slate-400">{t.availableCreditLabel}</div>
                        <div
                          className={`text-lg font-extrabold mt-1 ${
                            availableCredit >= 0 ? "text-emerald-600" : "text-[#F7931E]"
                          }`}
                        >
                          {availableCredit.toLocaleString("fr-FR")} XOF
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 dark:bg-[#0A1F44] text-xs uppercase text-slate-500 dark:text-slate-300 border-b border-[var(--border)]">
                    <tr>
                      <th className="px-5 py-3.5">N° Paiement</th>
                      <th className="px-5 py-3.5">{t.colFactory}</th>
                      <th className="px-5 py-3.5">{lang === "FR" ? "Distributeur" : "Distributor"}</th>
                      <th className="px-5 py-3.5">{t.colPoRef}</th>
                      <th className="px-5 py-3.5">{t.paymentMethodLabel}</th>
                      <th className="px-5 py-3.5">{t.colAmount}</th>
                      <th className="px-5 py-3.5">{t.colStatus}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {commercePayments.map((pay) => (
                      <tr key={pay.id} className="hover:bg-slate-50/70 dark:hover:bg-white/5">
                        <td className="px-5 py-4 font-semibold text-[#1260EC]">{pay.paymentNumber}</td>
                        <td className="px-5 py-4">{pay.factoryName}</td>
                        <td className="px-5 py-4">{pay.distributorName}</td>
                        <td className="px-5 py-4 text-xs">
                          {pay.purchaseOrderNumber ? (
                            <span className="font-semibold">{pay.purchaseOrderNumber}</span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-blue-500/10 text-[#1260EC] font-semibold">
                              {lang === "FR" ? "Avance libre" : "Free advance"}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-xs">{pay.paymentMethod}</td>
                        <td className="px-5 py-4 font-bold">
                          {pay.amount.toLocaleString("fr-FR")} {pay.currencyCode}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                pay.status === "CONFIRMED"
                                  ? "bg-emerald-500/10 text-emerald-600"
                                  : "bg-amber-500/15 text-[#F7931E]"
                              }`}
                            >
                              {pay.status === "CONFIRMED"
                                ? t.recognizedByFactory
                                : t.pendingFactoryRecognition}
                            </span>
                            {(isFactoryView || user.role === "DSI_ADMIN") && pay.status === "PENDING" && (
                              <button
                                type="button"
                                onClick={() => acknowledgeCommercePayment(pay.id)}
                                className="px-2.5 py-1 rounded-lg bg-[#1260EC] text-white text-[11px] font-semibold hover:bg-[#0e4ec2] transition"
                              >
                                {t.recognizePaymentBtn}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Ristournes / Avoirs (Commerce V2) */}
        {activeTab === "rebates" && (
          <div className="space-y-6">
            {(isFactoryView || user.role === "DSI_ADMIN") && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createCommerceRebate({
                    factoryName: user.role === "FACTORY_ADMIN" ? user.tenantName : "Cimenterie du Sahel",
                    distributorName: rebDist,
                    periodLabel: rebPeriod,
                    reason: rebReason,
                    amount: rebAmount,
                    currencyCode: user.currencyCode || "XOF",
                  });
                }}
                className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-4 shadow-sm"
              >
                <div className="font-bold text-base flex items-center gap-2">
                  <BadgePercent className="h-4 w-4 text-[#F7931E]" />
                  {t.issueRebateBtn}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">
                      {lang === "FR" ? "Distributeur" : "Distributor"}
                    </label>
                    <input
                      value={rebDist}
                      onChange={(e) => setRebDist(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">{t.rebatePeriodLabel}</label>
                    <input
                      value={rebPeriod}
                      onChange={(e) => setRebPeriod(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">{t.rebateReasonLabel}</label>
                    <input
                      value={rebReason}
                      onChange={(e) => setRebReason(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">{t.rebateAmountLabel}</label>
                    <input
                      type="number"
                      min={1000}
                      value={rebAmount}
                      onChange={(e) => setRebAmount(Number(e.target.value))}
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
                      required
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-[#F7931E] text-white text-sm font-semibold hover:bg-[#e08212] transition"
                  >
                    {t.submitRebateBtn}
                  </button>
                </div>
              </form>
            )}

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 dark:bg-[#0A1F44] text-xs uppercase text-slate-500 dark:text-slate-300 border-b border-[var(--border)]">
                    <tr>
                      <th className="px-5 py-3.5">N° Avoir</th>
                      <th className="px-5 py-3.5">{t.colFactory}</th>
                      <th className="px-5 py-3.5">{lang === "FR" ? "Distributeur" : "Distributor"}</th>
                      <th className="px-5 py-3.5">{lang === "FR" ? "Période" : "Period"}</th>
                      <th className="px-5 py-3.5">{t.rebateReasonLabel}</th>
                      <th className="px-5 py-3.5">{t.colAmount}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {commerceRebates.map((reb) => (
                      <tr key={reb.id} className="hover:bg-slate-50/70 dark:hover:bg-white/5">
                        <td className="px-5 py-4 font-semibold text-[#1260EC]">{reb.rebateNumber}</td>
                        <td className="px-5 py-4">{reb.factoryName}</td>
                        <td className="px-5 py-4">{reb.distributorName}</td>
                        <td className="px-5 py-4">{reb.periodLabel}</td>
                        <td className="px-5 py-4 text-slate-500">{reb.reason}</td>
                        <td className="px-5 py-4 font-bold text-emerald-600">
                          -{reb.amount.toLocaleString("fr-FR")} {reb.currencyCode}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tableau de Bord & Export CSV Usine */}
        {activeTab === "reporting" && (isFactoryView || user.role === "DSI_ADMIN") && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold">{t.tabFactoryReporting}</h2>
                <p className="text-xs text-slate-500">
                  {lang === "FR"
                    ? "Synthèse des volumes commandés, encaissements, avoirs et export ERP/CSV."
                    : "Summary of ordered volumes, collections, credit notes and ERP/CSV export."}
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportOrdersCsv}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1260EC] text-white text-xs font-semibold hover:bg-[#0e4ec2] transition shadow-sm"
              >
                <Download className="h-4 w-4" />
                {t.exportCsvBtn}
              </button>
            </div>

            {(() => {
              const totalTons = purchaseOrders.reduce((acc, p) => acc + p.quantityTons, 0);
              const totalBilled = invoices.reduce((acc, i) => acc + i.amount, 0);
              const totalPaid = commercePayments.reduce((acc, p) => acc + p.amount, 0);
              const totalRebates = commerceRebates.reduce((acc, r) => acc + r.amount, 0);
              const netDue = Math.max(0, totalBilled - totalPaid - totalRebates);

              const byProduct = Object.entries(
                purchaseOrders.reduce<Record<string, { tons: number; amount: number }>>((acc, po) => {
                  if (!acc[po.productName]) acc[po.productName] = { tons: 0, amount: 0 };
                  acc[po.productName].tons += po.quantityTons;
                  acc[po.productName].amount += po.totalAmount;
                  return acc;
                }, {})
              ).sort((a, b) => b[1].tons - a[1].tons);

              return (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
                      <div className="text-xs text-slate-400">{lang === "FR" ? "Volume Commandé" : "Ordered Volume"}</div>
                      <div className="text-2xl font-extrabold mt-1">{totalTons} t</div>
                    </div>
                    <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
                      <div className="text-xs text-slate-400">{t.totalBilled}</div>
                      <div className="text-2xl font-extrabold mt-1">{totalBilled.toLocaleString("fr-FR")} XOF</div>
                    </div>
                    <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
                      <div className="text-xs text-slate-400">{t.totalPaid}</div>
                      <div className="text-2xl font-extrabold text-emerald-600 mt-1">{totalPaid.toLocaleString("fr-FR")} XOF</div>
                    </div>
                    <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
                      <div className="text-xs text-slate-400">{t.netBalance}</div>
                      <div className="text-2xl font-extrabold text-[#F7931E] mt-1">{netDue.toLocaleString("fr-FR")} XOF</div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-4">
                    <div className="font-bold text-sm">
                      {lang === "FR" ? "Répartition des Commandes par Produit" : "Orders Breakdown by Product"}
                    </div>
                    <div className="space-y-3">
                      {byProduct.map(([prod, stats]) => {
                        const pct = totalTons > 0 ? Math.round((stats.tons / totalTons) * 100) : 0;
                        return (
                          <div key={prod} className="space-y-1">
                            <div className="flex justify-between text-xs font-semibold">
                              <span>{prod}</span>
                              <span>
                                {stats.tons} t ({pct}%) · {stats.amount.toLocaleString("fr-FR")} XOF
                              </span>
                            </div>
                            <div className="h-2.5 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                              <div
                                className="h-full bg-[#1260EC] rounded-full"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </div>
    </SafirShell>
  );
}

function TabButton({
  active,
  onClick,
  icon: Icon,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  count: number;
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition ${
        active
          ? "bg-[#0A1F44] text-white shadow-sm"
          : "bg-[var(--card)] border border-[var(--border)] hover:bg-slate-100 dark:hover:bg-white/10"
      }`}
    >
      <Icon className="h-3.5 w-3.5" />
      <span>{label}</span>
      <span
        className={`px-2 py-0.5 rounded-full text-[10px] ${
          active ? "bg-white/20 text-white" : "bg-slate-100 dark:bg-[#0A1F44] text-slate-600 dark:text-slate-300"
        }`}
      >
        {count}
      </span>
    </button>
  );
}

function PickupStatusBadge({
  status,
  t,
}: {
  status: PickupOrderStatus;
  t: (typeof translations)["FR"] | (typeof translations)["EN"];
}) {
  if (status === "OPEN") {
    return (
      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-[#F7931E]">
        {t.statusOpen}
      </span>
    );
  }
  if (status === "AT_FACTORY") {
    return (
      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/15 text-[#1260EC]">
        {t.statusAtFactory}
      </span>
    );
  }
  return (
    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-600">
      {t.statusExited}
    </span>
  );
}
