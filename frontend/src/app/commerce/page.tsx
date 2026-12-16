"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ClipboardList,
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
import { PickupOrderStatus } from "@/lib/types";

type TabKey = "orders" | "pickups" | "deliveries" | "invoices";

export default function CommercePage() {
  const router = useRouter();
  const { user, lang } = useAuth();
  const t = translations[lang];
  const {
    actors,
    purchaseOrders,
    pickupOrders,
    deliveryNotes,
    invoices,
    createPurchaseOrder,
    updatePurchaseOrder,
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
  const [productName, setProductName] = useState("Ciment CEM II 42.5 (Vrac/Sacs)");
  const [quantityTons, setQuantityTons] = useState(40);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [editingPoId, setEditingPoId] = useState<string | null>(null);
  const [editQty, setEditQty] = useState(40);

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
    createPurchaseOrder(factoryName, productName, quantityTons, 80000);
    setShowCreateForm(false);
  };

  const handleFindTruck = (pickupId: string) => {
    requestTransportFromPickup(pickupId);
    router.push("/transport");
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
            <button
              onClick={() => setShowCreateForm((v) => !v)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1260EC] text-white text-sm font-semibold hover:bg-[#0e4ec2] transition shadow-sm"
            >
              <Plus className="h-4 w-4" />
              {t.newPoBtn}
            </button>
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
                  onChange={(e) => setFactoryName(e.target.value)}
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
                <input
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm"
                  required
                />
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
