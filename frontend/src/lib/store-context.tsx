"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "./auth-context";
import {
  CommercePayment,
  CommerceRebate,
  CompanyPartner,
  DeliveryNote,
  Invoice,
  LogisticsVector,
  ManagedActor,
  MissionStatus,
  PickupOrder,
  ProductCategory,
  PurchaseOrder,
  Quotation,
  SafirRole,
  TransportInvoice,
  TransportOrder,
  TransportPayment,
  TransportRequest,
} from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

function canCallApi(): boolean {
  if (typeof window === "undefined") return false;
  const apiIsLocal = API_URL.includes("localhost") || API_URL.includes("127.0.0.1");
  const onRemote = window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1";
  return !(apiIsLocal && onRemote);
}

interface StoreContextValue {
  purchaseOrders: PurchaseOrder[];
  productsCatalog: { name: string; factoryName: string; unitPrice: number }[];
  pickupOrders: PickupOrder[];
  deliveryNotes: DeliveryNote[];
  invoices: Invoice[];
  commercePayments: CommercePayment[];
  commerceRebates: CommerceRebate[];
  transportRequests: TransportRequest[];
  quotations: Quotation[];
  transportOrders: TransportOrder[];
  transportInvoices: TransportInvoice[];
  transportPayments: TransportPayment[];
  companies: CompanyPartner[];
  actors: ManagedActor[];
  createCompany: (input: {
    name: string;
    type: CompanyPartner["type"];
    countryCode: string;
    currencyCode: string;
    integrationMode?: CompanyPartner["integrationMode"];
  }) => void;
  updateFactoryIntegrationMode: (companyId: string, mode: NonNullable<CompanyPartner["integrationMode"]>) => void;
  createActor: (input: {
    companyId?: string;
    fullName: string;
    email: string;
    organizationName: string;
    role: SafirRole;
    countryCode: string;
    currencyCode: string;
    initialPassword: string;
  }) => void;
  registerPendingActor: (input: {
    fullName: string;
    email: string;
    organizationName: string;
    role: SafirRole;
    countryCode: string;
    currencyCode: string;
    password?: string;
  }) => void;
  updateActorPassword: (email: string, newPassword: string) => void;
  updateActorStatus: (actorId: string, status: ManagedActor["status"]) => void;
  toggleFactoryAuthorization: (actorId: string, factoryName: string) => void;
  createPurchaseOrder: (factoryName: string, productName: string, quantityTons: number, unitPrice: number) => void;
  updatePurchaseOrder: (purchaseOrderId: string, quantityTons: number) => void;
  createCommercePayment: (input: {
    factoryName: string;
    distributorName: string;
    amount: number;
    currencyCode: string;
    paymentMethod: CommercePayment["paymentMethod"];
    purchaseOrderNumber?: string;
  }) => void;
  acknowledgeCommercePayment: (paymentId: string) => void;
  createCommerceRebate: (input: {
    factoryName: string;
    distributorName: string;
    periodLabel: string;
    reason: string;
    amount: number;
    currencyCode: string;
  }) => void;
  factoryEmitPickupOrder: (purchaseOrderId: string, quantityTons: number) => void;
  factoryAdvancePickupStatus: (pickupOrderId: string) => void;
  requestTransportFromPickup: (pickupOrderId: string) => string;
  createDirectTransportRequest: (input: {
    shipperName: string;
    vector: LogisticsVector;
    productCategory: ProductCategory;
    originCountryCode: string;
    originCity: string;
    destinationCountryCode: string;
    destinationCity: string;
    weightTons: number;
    cargoDescription: string;
    currencyCode: string;
  }) => string;
  submitQuotation: (input: {
    transportRequestId: string;
    carrierName: string;
    vehicleLabel: string;
    vehiclePlateNumber: string;
    hasGpsTracker: boolean;
    proposedQuantityTons: number;
    proposedPrice: number;
    estimatedTransitHours: number;
    carrierRating: number;
  }) => void;
  selectQuotation: (transportRequestId: string, quotationId: string) => void;
  updateMissionStatus: (orderId: string, status: MissionStatus, locationLabel: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const INITIAL_PRODUCTS: { name: string; factoryName: string; unitPrice: number }[] = [
  { name: "Ciment CEM II 42.5 (Vrac/Sacs)", factoryName: "Cimenterie du Sahel", unitPrice: 80000 },
  { name: "Ciment CEM II 42.5 (Sacs 50kg)", factoryName: "Cimenterie du Sahel", unitPrice: 82000 },
  { name: "Ciment CEM I 52.5 Haute Résistance", factoryName: "Cimenterie du Sahel", unitPrice: 92000 },
  { name: "Farine Boulangère 50kg", factoryName: "Grands Moulins du Mali", unitPrice: 370000 },
  { name: "Semoule de Blé 25kg", factoryName: "Grands Moulins du Mali", unitPrice: 310000 },
  { name: "Son de Blé (Alimentation Bétail)", factoryName: "Grands Moulins du Mali", unitPrice: 145000 },
  { name: "Gasoil (En vrac)", factoryName: "Dépôt Pétrolier Bamako", unitPrice: 685000 },
  { name: "Super Sans Plomb", factoryName: "Dépôt Pétrolier Bamako", unitPrice: 710000 },
];

const INITIAL_POS: PurchaseOrder[] = [
  {
    id: "po-1",
    orderNumber: "BC-20261212-1042",
    factoryName: "Cimenterie du Sahel",
    distributorName: "Bamako Négoce & Distribution",
    productName: "Ciment CEM II 42.5 (Vrac/Sacs)",
    quantityTons: 120,
    totalAmount: 9600000,
    currencyCode: "XOF",
    status: "CONFIRMED_BY_FACTORY",
    createdAt: "2026-12-12T08:30:00Z",
  },
  {
    id: "po-2",
    orderNumber: "BC-20261212-1089",
    factoryName: "Grands Moulins du Mali",
    distributorName: "Bamako Négoce & Distribution",
    productName: "Farine Boulangère 50kg",
    quantityTons: 40,
    totalAmount: 14800000,
    currencyCode: "XOF",
    status: "SUBMITTED",
    createdAt: "2026-12-12T14:15:00Z",
  },
  {
    id: "po-3",
    orderNumber: "BC-20261210-0991",
    factoryName: "Cimenterie du Sahel",
    distributorName: "Bamako Négoce & Distribution",
    productName: "Ciment CEM II 42.5 (Sacs 50kg)",
    quantityTons: 40,
    totalAmount: 3200000,
    currencyCode: "XOF",
    status: "COMPLETED",
    createdAt: "2026-12-10T07:45:00Z",
  },
  {
    id: "po-4",
    orderNumber: "BC-20261209-0940",
    factoryName: "Grands Moulins du Mali",
    distributorName: "Bamako Négoce & Distribution",
    productName: "Farine Boulangère 50kg",
    quantityTons: 35,
    totalAmount: 12950000,
    currencyCode: "XOF",
    status: "COMPLETED",
    createdAt: "2026-12-09T08:15:00Z",
  },
];

const INITIAL_PICKUPS: PickupOrder[] = [
  {
    id: "be-1",
    pickupNumber: "BE-USINE-8841",
    purchaseOrderNumber: "BC-20261212-1042",
    factoryName: "Cimenterie du Sahel",
    factoryCity: "Kayes",
    distributorName: "Bamako Négoce & Distribution",
    distributorCity: "Bamako",
    quantityTons: 40,
    cargoDescription: "Ciment CEM II 42.5 — Lot 1/3",
    status: "OPEN",
    transportRequested: false,
    createdAt: "2026-12-12T10:00:00Z",
  },
  {
    id: "be-2",
    pickupNumber: "BE-USINE-8842",
    purchaseOrderNumber: "BC-20261212-1042",
    factoryName: "Cimenterie du Sahel",
    factoryCity: "Kayes",
    distributorName: "Bamako Négoce & Distribution",
    distributorCity: "Bamako",
    quantityTons: 40,
    cargoDescription: "Ciment CEM II 42.5 — Lot 2/3",
    status: "OPEN",
    transportRequested: true,
    createdAt: "2026-12-12T10:30:00Z",
  },
  {
    id: "be-3",
    pickupNumber: "BE-USINE-8843",
    purchaseOrderNumber: "BC-20261212-1042",
    factoryName: "Cimenterie du Sahel",
    factoryCity: "Kayes",
    distributorName: "Bamako Négoce & Distribution",
    distributorCity: "Bamako",
    quantityTons: 40,
    cargoDescription: "Ciment CEM II 42.5 — Lot 3/3",
    status: "AT_FACTORY",
    transportRequested: true,
    createdAt: "2026-12-12T11:20:00Z",
  },
  {
    id: "be-4",
    pickupNumber: "BE-USINE-8810",
    purchaseOrderNumber: "BC-20261210-0991",
    factoryName: "Cimenterie du Sahel",
    factoryCity: "Kayes",
    distributorName: "Bamako Négoce & Distribution",
    distributorCity: "Bamako",
    quantityTons: 40,
    cargoDescription: "Ciment CEM II 42.5 — Lot complet",
    status: "LOADED_EXITED",
    transportRequested: true,
    createdAt: "2026-12-10T09:00:00Z",
  },
  {
    id: "be-5",
    pickupNumber: "BE-USINE-8790",
    purchaseOrderNumber: "BC-20261209-0940",
    factoryName: "Grands Moulins du Mali",
    factoryCity: "Koulikoro",
    distributorName: "Bamako Négoce & Distribution",
    distributorCity: "Bamako",
    quantityTons: 35,
    cargoDescription: "Farine Boulangère 50kg — Lot complet",
    status: "LOADED_EXITED",
    transportRequested: true,
    createdAt: "2026-12-09T10:00:00Z",
  },
];

const INITIAL_BL: DeliveryNote[] = [
  {
    id: "bl-1",
    deliveryNoteNumber: "BL-2026-5521",
    pickupNumber: "BE-USINE-8810",
    purchaseOrderNumber: "BC-20261210-0991",
    factoryName: "Cimenterie du Sahel",
    deliveredQuantityTons: 40,
    issuedAt: "2026-12-10T16:40:00Z",
  },
  {
    id: "bl-2",
    deliveryNoteNumber: "BL-2026-5498",
    pickupNumber: "BE-USINE-8790",
    purchaseOrderNumber: "BC-20261209-0940",
    factoryName: "Grands Moulins du Mali",
    deliveredQuantityTons: 35,
    issuedAt: "2026-12-09T15:10:00Z",
  },
];

const INITIAL_INVOICES: Invoice[] = [
  {
    id: "inv-1",
    invoiceNumber: "FAC-2026-3319",
    deliveryNoteNumber: "BL-2026-5521",
    pickupNumber: "BE-USINE-8810",
    purchaseOrderNumber: "BC-20261210-0991",
    factoryName: "Cimenterie du Sahel",
    amount: 3200000,
    currencyCode: "XOF",
    status: "ISSUED",
    issuedAt: "2026-12-10T17:00:00Z",
  },
  {
    id: "inv-2",
    invoiceNumber: "FAC-2026-3280",
    deliveryNoteNumber: "BL-2026-5498",
    pickupNumber: "BE-USINE-8790",
    purchaseOrderNumber: "BC-20261209-0940",
    factoryName: "Grands Moulins du Mali",
    amount: 12950000,
    currencyCode: "XOF",
    status: "PAID",
    issuedAt: "2026-12-09T18:00:00Z",
  },
];

const INITIAL_TR: TransportRequest[] = [
  {
    id: "tr-1",
    requestNumber: "TR-20261212-401",
    shipperName: "Dakar Trading Import-Export",
    sourceType: "Direct",
    vector: "Container",
    productCategory: "CONTAINER",
    originCountryCode: "SN",
    originCity: "Port de Dakar",
    destinationCountryCode: "ML",
    destinationCity: "Bamako (Zone Industrielle)",
    weightTons: 28,
    cargoDescription: "1x40' HC Marchandises générales — Transit T1",
    currencyCode: "XOF",
    status: "Published",
    quotationsCount: 3,
    createdAt: "2026-12-12T09:00:00Z",
  },
  {
    id: "tr-2",
    requestNumber: "TR-20261212-402",
    shipperName: "Dakar Trading Import-Export",
    sourceType: "Direct",
    vector: "FuelTanker",
    productCategory: "FUEL",
    originCountryCode: "SN",
    originCity: "Dépôt SAR Mbao (Dakar)",
    destinationCountryCode: "ML",
    destinationCity: "Kayes",
    weightTons: 42,
    cargoDescription: "45 000 L Gasoil — Citerne compartimentée",
    currencyCode: "XOF",
    status: "Published",
    quotationsCount: 2,
    createdAt: "2026-12-12T11:15:00Z",
  },
  {
    id: "tr-3",
    requestNumber: "TR-20261212-403",
    shipperName: "Bamako Négoce & Distribution",
    sourceType: "SafirCommerce",
    sourceReferenceNumber: "BE-USINE-8842",
    vector: "DryFreight",
    productCategory: "CEMENT",
    originCountryCode: "ML",
    originCity: "Kayes",
    destinationCountryCode: "ML",
    destinationCity: "Bamako",
    weightTons: 40,
    cargoDescription: "Ciment CEM II 42.5 — Lot 2/3 (BE-USINE-8842)",
    currencyCode: "XOF",
    status: "Published",
    quotationsCount: 3,
    createdAt: "2026-12-12T10:35:00Z",
  },
  {
    id: "tr-4",
    requestNumber: "TR-20261212-404",
    shipperName: "Bamako Négoce & Distribution",
    sourceType: "SafirCommerce",
    sourceReferenceNumber: "BE-USINE-8843",
    vector: "DryFreight",
    productCategory: "CEMENT",
    originCountryCode: "ML",
    originCity: "Kayes",
    destinationCountryCode: "ML",
    destinationCity: "Bamako",
    weightTons: 40,
    cargoDescription: "Ciment CEM II 42.5 — Lot 3/3 (BE-USINE-8843)",
    currencyCode: "XOF",
    status: "Awarded",
    quotationsCount: 1,
    createdAt: "2026-12-12T11:25:00Z",
  },
  {
    id: "tr-5",
    requestNumber: "TR-20261211-118",
    shipperName: "Bamako Négoce & Distribution",
    sourceType: "SafirCommerce",
    sourceReferenceNumber: "BE-USINE-8810",
    vector: "DryFreight",
    productCategory: "CEMENT",
    originCountryCode: "ML",
    originCity: "Kayes",
    destinationCountryCode: "ML",
    destinationCity: "Bamako",
    weightTons: 40,
    cargoDescription: "Ciment CEM II 42.5 — Lot complet (BE-USINE-8810)",
    currencyCode: "XOF",
    status: "Awarded",
    quotationsCount: 2,
    createdAt: "2026-12-11T08:00:00Z",
  },
  {
    id: "tr-6",
    requestNumber: "TR-20261209-095",
    shipperName: "Bamako Négoce & Distribution",
    sourceType: "SafirCommerce",
    sourceReferenceNumber: "BE-USINE-8790",
    vector: "DryFreight",
    productCategory: "FLOUR",
    originCountryCode: "ML",
    originCity: "Koulikoro",
    destinationCountryCode: "ML",
    destinationCity: "Bamako",
    weightTons: 35,
    cargoDescription: "Farine Boulangère 50kg — Lot complet (BE-USINE-8790)",
    currencyCode: "XOF",
    status: "Awarded",
    quotationsCount: 1,
    createdAt: "2026-12-09T10:15:00Z",
  },
];

const INITIAL_QUOTES: Quotation[] = [
  {
    id: "q-1",
    transportRequestId: "tr-1",
    carrierName: "Corridor Express Flotte",
    vehicleLabel: "Tracteur + Porte-Conteneur 40' (ML-4521-MD)",
    vehiclePlateNumber: "ML-4521-MD",
    hasGpsTracker: true,
    proposedQuantityTons: 28,
    proposedPrice: 1450000,
    currencyCode: "XOF",
    estimatedTransitHours: 48,
    carrierRating: 4.8,
    rankingScore: 95.4,
    status: "Submitted",
  },
  {
    id: "q-2",
    transportRequestId: "tr-1",
    carrierName: "Trans-Sahel Logistique",
    vehicleLabel: "Plateau 40' (SN-8812-DK)",
    vehiclePlateNumber: "SN-8812-DK",
    hasGpsTracker: true,
    proposedQuantityTons: 28,
    proposedPrice: 1520000,
    currencyCode: "XOF",
    estimatedTransitHours: 44,
    carrierRating: 4.6,
    rankingScore: 91.2,
    status: "Submitted",
  },
  {
    id: "q-3",
    transportRequestId: "tr-1",
    carrierName: "Bamako Fret Services",
    vehicleLabel: "Porte-Conteneur (ML-1190-MD)",
    vehiclePlateNumber: "ML-1190-MD",
    hasGpsTracker: false,
    proposedQuantityTons: 28,
    proposedPrice: 1390000,
    currencyCode: "XOF",
    estimatedTransitHours: 60,
    carrierRating: 3.9,
    rankingScore: 89.5,
    status: "Submitted",
  },
  {
    id: "q-4",
    transportRequestId: "tr-2",
    carrierName: "Hydro-Fret Ouest",
    vehicleLabel: "Citerne 45 000 L ADR (SN-3309-DK)",
    vehiclePlateNumber: "SN-3309-DK",
    hasGpsTracker: true,
    proposedQuantityTons: 42,
    proposedPrice: 1850000,
    currencyCode: "XOF",
    estimatedTransitHours: 36,
    carrierRating: 4.9,
    rankingScore: 97.1,
    status: "Submitted",
  },
  {
    id: "q-5",
    transportRequestId: "tr-2",
    carrierName: "Corridor Express Flotte",
    vehicleLabel: "Citerne 50 000 L (ML-7812-MD)",
    vehiclePlateNumber: "ML-7812-MD",
    hasGpsTracker: true,
    proposedQuantityTons: 42,
    proposedPrice: 1920000,
    currencyCode: "XOF",
    estimatedTransitHours: 40,
    carrierRating: 4.8,
    rankingScore: 93.8,
    status: "Submitted",
  },
  {
    id: "q-6",
    transportRequestId: "tr-3",
    carrierName: "Corridor Express Flotte",
    vehicleLabel: "Plateau 40T (ML-9921-MD)",
    vehiclePlateNumber: "ML-9921-MD",
    hasGpsTracker: true,
    proposedQuantityTons: 40,
    proposedPrice: 810000,
    currencyCode: "XOF",
    estimatedTransitHours: 18,
    carrierRating: 4.8,
    rankingScore: 96.2,
    status: "Submitted",
  },
  {
    id: "q-7",
    transportRequestId: "tr-3",
    carrierName: "Propriétaire-Chauffeur Sidibé",
    vehicleLabel: "Benne 40T (ML-2041-MD)",
    vehiclePlateNumber: "ML-2041-MD",
    hasGpsTracker: false,
    proposedQuantityTons: 20,
    proposedPrice: 785000,
    currencyCode: "XOF",
    estimatedTransitHours: 22,
    carrierRating: 4.4,
    rankingScore: 94.3,
    status: "Submitted",
  },
  {
    id: "q-8",
    transportRequestId: "tr-3",
    carrierName: "Trans-Sahel Logistique",
    vehicleLabel: "Plateau 40T (ML-6610-MD)",
    vehiclePlateNumber: "ML-6610-MD",
    hasGpsTracker: true,
    proposedQuantityTons: 40,
    proposedPrice: 840000,
    currencyCode: "XOF",
    estimatedTransitHours: 16,
    carrierRating: 4.6,
    rankingScore: 95.8,
    status: "Submitted",
  },
  {
    id: "q-9",
    transportRequestId: "tr-5",
    carrierName: "Corridor Express Flotte",
    vehicleLabel: "Plateau 40T (ML-4521-MD)",
    vehiclePlateNumber: "ML-4521-MD",
    hasGpsTracker: true,
    proposedQuantityTons: 40,
    proposedPrice: 820000,
    currencyCode: "XOF",
    estimatedTransitHours: 18,
    carrierRating: 4.8,
    rankingScore: 96.5,
    status: "Selected",
  },
  {
    id: "q-10",
    transportRequestId: "tr-4",
    carrierName: "Corridor Express Flotte",
    vehicleLabel: "Plateau 40T (ML-7720-MD)",
    vehiclePlateNumber: "ML-7720-MD",
    hasGpsTracker: true,
    proposedQuantityTons: 40,
    proposedPrice: 815000,
    currencyCode: "XOF",
    estimatedTransitHours: 18,
    carrierRating: 4.8,
    rankingScore: 96.0,
    status: "Selected",
  },
  {
    id: "q-11",
    transportRequestId: "tr-6",
    carrierName: "Trans-Sahel Logistique",
    vehicleLabel: "Plateau 40T (ML-6610-MD)",
    vehiclePlateNumber: "ML-6610-MD",
    hasGpsTracker: true,
    proposedQuantityTons: 35,
    proposedPrice: 450000,
    currencyCode: "XOF",
    estimatedTransitHours: 6,
    carrierRating: 4.6,
    rankingScore: 95.0,
    status: "Selected",
  },
];

function resolveCityCoords(city: string): [number, number] {
  const c = city.toLowerCase();
  if (c.includes("dakar") || c.includes("mbao")) return [14.7167, -17.4677];
  if (c.includes("kayes")) return [14.4469, -11.4443];
  if (c.includes("ségou") || c.includes("segou")) return [13.4317, -6.2157];
  if (c.includes("koulikoro")) return [12.8627, -7.5599];
  if (c.includes("abidjan")) return [5.36, -4.0083];
  if (c.includes("conakry")) return [9.6412, -13.5784];
  return [12.6392, -8.0029]; // Bamako par défaut
}

const INITIAL_ORDERS: TransportOrder[] = [
  {
    id: "bct-1",
    transportOrderNumber: "BCT-20261211-209",
    requestNumber: "TR-20261211-118",
    shipperName: "Bamako Négoce & Distribution",
    carrierName: "Corridor Express Flotte",
    route: "Kayes (ML) → Bamako (ML)",
    agreedPrice: 820000,
    currencyCode: "XOF",
    missionStatus: "InTransit",
    currentLocationLabel: "À Ségou (Corridor RN1)",
    hasGpsTracker: true,
    originCoords: [14.4469, -11.4443],
    destinationCoords: [12.6392, -8.0029],
    latitude: 13.4317,
    longitude: -6.2157,
    updatedAt: "2026-12-12T15:30:00Z",
  },
  {
    id: "bct-4",
    transportOrderNumber: "BCT-20261212-210",
    requestNumber: "TR-20261212-404",
    shipperName: "Bamako Négoce & Distribution",
    carrierName: "Corridor Express Flotte",
    route: "Kayes (ML) → Bamako (ML)",
    agreedPrice: 815000,
    currencyCode: "XOF",
    missionStatus: "AtLoadingSite",
    currentLocationLabel: "À la Cimenterie du Sahel (Guérite Kayes)",
    updatedAt: "2026-12-12T12:00:00Z",
  },
  {
    id: "bct-5",
    transportOrderNumber: "BCT-20261209-102",
    requestNumber: "TR-20261209-095",
    shipperName: "Bamako Négoce & Distribution",
    carrierName: "Trans-Sahel Logistique",
    route: "Koulikoro (ML) → Bamako (ML)",
    agreedPrice: 450000,
    currencyCode: "XOF",
    missionStatus: "Delivered",
    currentLocationLabel: "Livré — POD signé à Bamako",
    updatedAt: "2026-12-09T18:30:00Z",
  },
  {
    id: "bct-2",
    transportOrderNumber: "BCT-20261212-315",
    requestNumber: "TR-20261210-087",
    shipperName: "Dakar Trading Import-Export",
    carrierName: "Trans-Sahel Logistique",
    route: "Dakar (SN) → Bamako (ML)",
    agreedPrice: 1490000,
    currencyCode: "XOF",
    missionStatus: "AtLoadingSite",
    currentLocationLabel: "Au Port de Dakar (Zone Embarquement)",
    updatedAt: "2026-12-12T16:10:00Z",
  },
  {
    id: "bct-3",
    transportOrderNumber: "BCT-20261209-104",
    requestNumber: "TR-20261209-055",
    shipperName: "Dakar Trading Import-Export",
    carrierName: "Corridor Express Flotte",
    route: "Dakar (SN) → Kayes (ML)",
    agreedPrice: 1180000,
    currencyCode: "XOF",
    missionStatus: "Delivered",
    currentLocationLabel: "Livré — POD signé à Kayes",
    updatedAt: "2026-12-10T18:20:00Z",
  },
];

const INITIAL_COMPANIES: CompanyPartner[] = [
  {
    id: "comp-1",
    name: "Cimenterie du Sahel",
    type: "FACTORY",
    countryCode: "ML",
    currencyCode: "XOF",
    integrationMode: "API_SAP_BTP",
    status: "ACTIVE",
  },
  {
    id: "comp-2",
    name: "Grands Moulins du Mali",
    type: "FACTORY",
    countryCode: "ML",
    currencyCode: "XOF",
    integrationMode: "PORTAL",
    status: "ACTIVE",
  },
  {
    id: "comp-3",
    name: "Bamako Négoce & Distribution",
    type: "DISTRIBUTOR",
    countryCode: "ML",
    currencyCode: "XOF",
    status: "ACTIVE",
  },
  {
    id: "comp-4",
    name: "Dakar Trading Import-Export",
    type: "SHIPPER",
    countryCode: "SN",
    currencyCode: "XOF",
    status: "ACTIVE",
  },
  {
    id: "comp-5",
    name: "Corridor Express Flotte",
    type: "CARRIER",
    countryCode: "ML",
    currencyCode: "XOF",
    status: "ACTIVE",
  },
  {
    id: "comp-6",
    name: "Sahel Transports SARL",
    type: "CARRIER",
    countryCode: "ML",
    currencyCode: "XOF",
    status: "PENDING_KYC",
  },
];

const INITIAL_PAYMENTS: CommercePayment[] = [
  {
    id: "pay-1",
    paymentNumber: "PAY-20261211-014",
    factoryName: "Cimenterie du Sahel",
    distributorName: "Bamako Négoce & Distribution",
    purchaseOrderNumber: "BC-20261210-0991",
    amount: 3200000,
    currencyCode: "XOF",
    paymentMethod: "BANK_TRANSFER",
    status: "CONFIRMED",
    paidAt: "2026-12-11T10:15:00Z",
  },
  {
    id: "pay-2",
    paymentNumber: "PAY-20261212-028",
    factoryName: "Cimenterie du Sahel",
    distributorName: "Bamako Négoce & Distribution",
    amount: 10000000,
    currencyCode: "XOF",
    paymentMethod: "BANK_TRANSFER",
    status: "CONFIRMED",
    paidAt: "2026-12-12T14:20:00Z",
  },
  {
    id: "pay-3",
    paymentNumber: "PAY-20261213-041",
    factoryName: "Cimenterie du Sahel",
    distributorName: "Bamako Négoce & Distribution",
    amount: 2000000,
    currencyCode: "XOF",
    paymentMethod: "MOBILE_MONEY",
    status: "PENDING",
    paidAt: "2026-12-13T09:10:00Z",
  },
];

const INITIAL_REBATES: CommerceRebate[] = [
  {
    id: "reb-1",
    rebateNumber: "AV-202611-009",
    factoryName: "Cimenterie du Sahel",
    distributorName: "Bamako Négoce & Distribution",
    periodLabel: "Novembre 2026",
    reason: "Ristourne volume mensuel (> 200t ciment)",
    amount: 450000,
    currencyCode: "XOF",
    issuedAt: "2026-12-01T09:00:00Z",
  },
];

const INITIAL_TRANSPORT_INVOICES: TransportInvoice[] = [
  {
    id: "tinv-1",
    invoiceNumber: "FT-20261210-301",
    transportOrderNumber: "BCT-20261209-104",
    carrierName: "Trans-Sahel Logistique",
    shipperName: "Bamako Négoce & Distribution",
    amount: 450000,
    currencyCode: "XOF",
    status: "PAID",
    issuedAt: "2026-12-10T11:30:00Z",
  },
  {
    id: "tinv-2",
    invoiceNumber: "FT-20261212-308",
    transportOrderNumber: "BCT-20261211-209",
    carrierName: "Corridor Express Flotte",
    shipperName: "Bamako Négoce & Distribution",
    amount: 820000,
    currencyCode: "XOF",
    status: "ISSUED",
    issuedAt: "2026-12-12T16:45:00Z",
  },
];

const INITIAL_TRANSPORT_PAYMENTS: TransportPayment[] = [
  {
    id: "tpay-1",
    paymentNumber: "AVF-20261211-04",
    transportOrderNumber: "BCT-20261211-209",
    carrierName: "Corridor Express Flotte",
    paymentType: "ADVANCE_40",
    amount: 300000,
    currencyCode: "XOF",
    paidAt: "2026-12-11T15:00:00Z",
  },
  {
    id: "tpay-2",
    paymentNumber: "SLD-20261210-19",
    transportOrderNumber: "BCT-20261209-104",
    carrierName: "Trans-Sahel Logistique",
    paymentType: "BALANCE_60",
    amount: 450000,
    currencyCode: "XOF",
    paidAt: "2026-12-10T17:10:00Z",
  },
];

const INITIAL_ACTORS: ManagedActor[] = [
  {
    id: "act-1",
    fullName: "Moussa Diallo",
    email: "diallo.distribution@bamako-negoce.ml",
    organizationName: "Bamako Négoce & Distribution",
    role: "DISTRIBUTOR",
    countryCode: "ML",
    currencyCode: "XOF",
    status: "ACTIVE",
    authorizedFactories: ["Cimenterie du Sahel", "Grands Moulins du Mali"],
  },
  {
    id: "act-2",
    fullName: "Aminata Traoré",
    email: "expeditions@cimenterie-sahel.ml",
    organizationName: "Cimenterie du Sahel",
    role: "FACTORY_ADMIN",
    countryCode: "ML",
    currencyCode: "XOF",
    status: "ACTIVE",
  },
  {
    id: "act-3",
    fullName: "Cheikh Ndiaye",
    email: "import@dakar-trading.sn",
    organizationName: "Dakar Trading Import-Export",
    role: "SHIPPER",
    countryCode: "SN",
    currencyCode: "XOF",
    status: "ACTIVE",
  },
  {
    id: "act-4",
    fullName: "Bakary Coulibaly",
    email: "parc@corridor-express.ml",
    organizationName: "Corridor Express Flotte",
    role: "CARRIER_FLEET_MANAGER",
    countryCode: "ML",
    currencyCode: "XOF",
    status: "ACTIVE",
  },
  {
    id: "act-5",
    fullName: "Oumar Koné",
    email: "contact@sahel-transports.ml",
    organizationName: "Sahel Transports SARL",
    role: "CARRIER_FLEET_MANAGER",
    countryCode: "ML",
    currencyCode: "XOF",
    status: "PENDING_KYC",
  },
];

const ACTORS_STORAGE_KEY = "safir_connect_actors_v1";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [actors, setActors] = useState<ManagedActor[]>(INITIAL_ACTORS);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(ACTORS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ManagedActor[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          queueMicrotask(() => setActors(parsed));
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const persistActors = (next: ManagedActor[]) => {
    try {
      localStorage.setItem(ACTORS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };
  const [companies, setCompanies] = useState<CompanyPartner[]>(INITIAL_COMPANIES);
  const [productsCatalog, setProductsCatalog] =
    useState<{ name: string; factoryName: string; unitPrice: number }[]>(INITIAL_PRODUCTS);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>(INITIAL_POS);
  const [pickupOrders, setPickupOrders] = useState<PickupOrder[]>(INITIAL_PICKUPS);
  const [deliveryNotes, setDeliveryNotes] = useState<DeliveryNote[]>(INITIAL_BL);
  const [invoices, setInvoices] = useState<Invoice[]>(INITIAL_INVOICES);
  const [commercePayments, setCommercePayments] = useState<CommercePayment[]>(INITIAL_PAYMENTS);
  const [commerceRebates, setCommerceRebates] = useState<CommerceRebate[]>(INITIAL_REBATES);
  const [transportRequests, setTransportRequests] = useState<TransportRequest[]>(INITIAL_TR);
  const [quotations, setQuotations] = useState<Quotation[]>(INITIAL_QUOTES);
  const [transportOrders, setTransportOrders] = useState<TransportOrder[]>(INITIAL_ORDERS);
  const [transportInvoices] = useState<TransportInvoice[]>(INITIAL_TRANSPORT_INVOICES);
  const [transportPayments] = useState<TransportPayment[]>(INITIAL_TRANSPORT_PAYMENTS);
  const [apiConnected, setApiConnected] = useState(false);

  // Synchronisation opportuniste avec Safir.Api dès qu'un JWT valide est présent
  useEffect(() => {
    if (!user.token || !canCallApi()) {
      return;
    }

    const headers = { Authorization: `Bearer ${user.token}` };
    let cancelled = false;

    async function syncFromApi() {
      try {
        const res = await fetch(`${API_URL}/api/transport/requests`, { headers });
        if (!res.ok || cancelled) return;
        setApiConnected(true);
      } catch {
        if (!cancelled) setApiConnected(false);
      }
    }

    syncFromApi();
    return () => {
      cancelled = true;
    };
  }, [user.token]);

  const callApiSafe = async (path: string, method: string, body?: unknown) => {
    if (!user.token || !apiConnected) return;
    try {
      await fetch(`${API_URL}${path}`, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.token}`,
        },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch {
      // Fallback silencieux : l'état local reste fluide pour la démo
    }
  };

  const createCompany: StoreContextValue["createCompany"] = (input) => {
    const newComp: CompanyPartner = {
      id: `comp-${Date.now()}`,
      name: input.name.trim(),
      type: input.type,
      countryCode: input.countryCode.toUpperCase(),
      currencyCode: input.currencyCode.toUpperCase(),
      integrationMode: input.type === "FACTORY" ? input.integrationMode ?? "PORTAL" : undefined,
      status: "ACTIVE",
    };
    setCompanies((prev) => [newComp, ...prev]);
    void callApiSafe("/api/identity/tenants", "POST", {
      name: newComp.name,
      type: newComp.type,
      countryCode: newComp.countryCode,
      currencyCode: newComp.currencyCode,
      integrationMode: newComp.integrationMode,
    });
  };

  const updateFactoryIntegrationMode: StoreContextValue["updateFactoryIntegrationMode"] = (
    companyId,
    mode
  ) => {
    setCompanies((prev) =>
      prev.map((c) => (c.id === companyId ? { ...c, integrationMode: mode } : c))
    );
  };

  const createActor: StoreContextValue["createActor"] = (input) => {
    const newActor: ManagedActor = {
      id: `act-${Date.now()}`,
      companyId: input.companyId,
      fullName: input.fullName.trim(),
      email: input.email.trim().toLowerCase(),
      organizationName: input.organizationName.trim(),
      role: input.role,
      countryCode: input.countryCode.toUpperCase(),
      currencyCode: input.currencyCode.toUpperCase(),
      status: "ACTIVE",
      authorizedFactories:
        input.role === "DISTRIBUTOR" ? ["Cimenterie du Sahel"] : undefined,
      password: input.initialPassword,
      mustChangePassword: true,
    };
    setActors((prev) => {
      const next = [newActor, ...prev];
      persistActors(next);
      return next;
    });
    void callApiSafe("/api/identity/register", "POST", {
      ...input,
      password: input.initialPassword,
      mustChangePassword: true,
      phoneNumber: "+223 00 00 00 00",
      tenantType: input.role === "FACTORY_ADMIN" ? 1 : input.role === "DISTRIBUTOR" ? 2 : input.role === "SHIPPER" ? 3 : 4,
    });
  };

  const registerPendingActor: StoreContextValue["registerPendingActor"] = (input) => {
    const newActor: ManagedActor = {
      id: `act-${Date.now()}`,
      fullName: input.fullName.trim(),
      email: input.email.trim().toLowerCase(),
      organizationName: input.organizationName.trim(),
      role: input.role,
      countryCode: input.countryCode.toUpperCase(),
      currencyCode: input.currencyCode.toUpperCase(),
      status: "PENDING_KYC",
      authorizedFactories:
        input.role === "DISTRIBUTOR" ? [] : undefined,
      password: input.password,
      mustChangePassword: false,
    };
    setActors((prev) => {
      const next = [newActor, ...prev];
      persistActors(next);
      return next;
    });
  };

  const updateActorPassword = (email: string, newPassword: string) => {
    const normalized = email.trim().toLowerCase();
    setActors((prev) => {
      const next = prev.map((a) =>
        a.email.toLowerCase() === normalized
          ? { ...a, password: newPassword, mustChangePassword: false }
          : a
      );
      persistActors(next);
      return next;
    });
  };

  const updateActorStatus = (actorId: string, status: ManagedActor["status"]) => {
    setActors((prev) => {
      const next = prev.map((a) => (a.id === actorId ? { ...a, status } : a));
      persistActors(next);
      return next;
    });
  };

  const toggleFactoryAuthorization = (actorId: string, factoryName: string) => {
    setActors((prev) => {
      const next = prev.map((a) => {
        if (a.id !== actorId) return a;
        const current = a.authorizedFactories ?? [];
        const updated = current.includes(factoryName)
          ? current.filter((f) => f !== factoryName)
          : [...current, factoryName];
        return { ...a, authorizedFactories: updated };
      });
      persistActors(next);
      return next;
    });
  };

  const createPurchaseOrder = (
    factoryName: string,
    productName: string,
    quantityTons: number,
    unitPrice: number
  ) => {
    const newPo: PurchaseOrder = {
      id: `po-${Date.now()}`,
      orderNumber: `BC-20261213-${Math.floor(1000 + Math.random() * 9000)}`,
      factoryName,
      distributorName: user.tenantName,
      productName,
      quantityTons,
      totalAmount: quantityTons * unitPrice,
      currencyCode: user.currencyCode || "XOF",
      status: "SUBMITTED",
      createdAt: new Date().toISOString(),
    };
    setPurchaseOrders((prev) => [newPo, ...prev]);
    setProductsCatalog((prev) => {
      const exists = prev.some(
        (p) =>
          p.factoryName === factoryName &&
          p.name.trim().toLowerCase() === productName.trim().toLowerCase()
      );
      if (exists) return prev;
      return [{ name: productName.trim(), factoryName, unitPrice }, ...prev];
    });
    void callApiSafe("/api/commerce/purchase-orders", "POST", {
      factoryId: user.tenantId,
      distributorId: user.tenantId,
      lines: [{ productName: productName.trim(), quantity: quantityTons, unitPrice }],
      notes: `${factoryName} - ${productName} (${quantityTons}t)`,
    });
  };

  const updatePurchaseOrder = (purchaseOrderId: string, quantityTons: number) => {
    setPurchaseOrders((prev) =>
      prev.map((po) =>
        po.id === purchaseOrderId && po.status === "SUBMITTED"
          ? { ...po, quantityTons, totalAmount: quantityTons * 80000 }
          : po
      )
    );
  };

  const createCommercePayment: StoreContextValue["createCommercePayment"] = (input) => {
    const newPayment: CommercePayment = {
      id: `pay-${Date.now()}`,
      paymentNumber: `PAY-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(100 + Math.random() * 900)}`,
      factoryName: input.factoryName,
      distributorName: input.distributorName,
      purchaseOrderNumber: input.purchaseOrderNumber?.trim() || undefined,
      amount: input.amount,
      currencyCode: input.currencyCode,
      paymentMethod: input.paymentMethod,
      status: "PENDING",
      paidAt: new Date().toISOString(),
    };
    setCommercePayments((prev) => [newPayment, ...prev]);
    void callApiSafe("/api/commerce/payments", "POST", input);
  };

  const acknowledgeCommercePayment = (paymentId: string) => {
    setCommercePayments((prev) =>
      prev.map((p) => (p.id === paymentId ? { ...p, status: "CONFIRMED" } : p))
    );
    void callApiSafe(`/api/commerce/payments/${paymentId}/recognize`, "POST");
  };

  const createCommerceRebate: StoreContextValue["createCommerceRebate"] = (input) => {
    const newRebate: CommerceRebate = {
      id: `reb-${Date.now()}`,
      rebateNumber: `AV-${new Date().toISOString().slice(0, 7).replace(/-/g, "")}-${Math.floor(100 + Math.random() * 900)}`,
      factoryName: input.factoryName,
      distributorName: input.distributorName,
      periodLabel: input.periodLabel,
      reason: input.reason,
      amount: input.amount,
      currencyCode: input.currencyCode,
      issuedAt: new Date().toISOString(),
    };
    setCommerceRebates((prev) => [newRebate, ...prev]);
    void callApiSafe("/api/commerce/rebates", "POST", input);
  };

  const factoryEmitPickupOrder = (purchaseOrderId: string, quantityTons: number) => {
    const po = purchaseOrders.find((p) => p.id === purchaseOrderId);
    if (!po) return;

    setPurchaseOrders((prev) =>
      prev.map((p) => (p.id === purchaseOrderId ? { ...p, status: "CONFIRMED_BY_FACTORY" } : p))
    );

    const newBe: PickupOrder = {
      id: `be-${Date.now()}`,
      pickupNumber: `BE-USINE-${Math.floor(1000 + Math.random() * 9000)}`,
      purchaseOrderNumber: po.orderNumber,
      factoryName: po.factoryName,
      factoryCity: "Kayes",
      distributorName: po.distributorName,
      distributorCity: "Bamako",
      quantityTons,
      cargoDescription: po.productName,
      status: "OPEN",
      transportRequested: false,
      createdAt: new Date().toISOString(),
    };
    setPickupOrders((prev) => [newBe, ...prev]);
  };

  const factoryAdvancePickupStatus = (pickupOrderId: string) => {
    const be = pickupOrders.find((b) => b.id === pickupOrderId);
    if (!be) return;

    if (be.status === "OPEN") {
      setPickupOrders((prev) =>
        prev.map((b) => (b.id === pickupOrderId ? { ...b, status: "AT_FACTORY" } : b))
      );
    } else if (be.status === "AT_FACTORY") {
      setPickupOrders((prev) =>
        prev.map((b) => (b.id === pickupOrderId ? { ...b, status: "LOADED_EXITED" } : b))
      );
      const blNumber = `BL-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      const newBl: DeliveryNote = {
        id: `bl-${Date.now()}`,
        deliveryNoteNumber: blNumber,
        pickupNumber: be.pickupNumber,
        purchaseOrderNumber: be.purchaseOrderNumber,
        factoryName: be.factoryName,
        deliveredQuantityTons: be.quantityTons,
        issuedAt: new Date().toISOString(),
      };
      const newInv: Invoice = {
        id: `inv-${Date.now()}`,
        invoiceNumber: `FAC-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        deliveryNoteNumber: blNumber,
        pickupNumber: be.pickupNumber,
        purchaseOrderNumber: be.purchaseOrderNumber,
        factoryName: be.factoryName,
        amount: be.quantityTons * 80000,
        currencyCode: "XOF",
        status: "ISSUED",
        issuedAt: new Date().toISOString(),
      };
      setDeliveryNotes((prev) => [newBl, ...prev]);
      setInvoices((prev) => [newInv, ...prev]);
    }
  };

  const requestTransportFromPickup = (pickupOrderId: string) => {
    const be = pickupOrders.find((b) => b.id === pickupOrderId);
    if (!be) return "";

    setPickupOrders((prev) =>
      prev.map((b) => (b.id === pickupOrderId ? { ...b, transportRequested: true } : b))
    );

    const trId = `tr-${Date.now()}`;
    const newTr: TransportRequest = {
      id: trId,
      requestNumber: `TR-20261213-${Math.floor(100 + Math.random() * 900)}`,
      shipperName: be.distributorName,
      sourceType: "SafirCommerce",
      sourceReferenceNumber: be.pickupNumber,
      vector: "DryFreight",
      productCategory: be.cargoDescription.toLowerCase().includes("farine") ? "FLOUR" : "CEMENT",
      originCountryCode: "ML",
      originCity: be.factoryCity,
      destinationCountryCode: "ML",
      destinationCity: be.distributorCity,
      weightTons: be.quantityTons,
      cargoDescription: `${be.cargoDescription} (${be.pickupNumber})`,
      currencyCode: "XOF",
      status: "Published",
      quotationsCount: 0,
      createdAt: new Date().toISOString(),
    };
    setTransportRequests((prev) => [newTr, ...prev]);
    void callApiSafe(`/api/commerce/pickup-orders/${pickupOrderId}/request-transport`, "POST");
    return trId;
  };

  const createDirectTransportRequest: StoreContextValue["createDirectTransportRequest"] = (input) => {
    const trId = `tr-${Date.now()}`;
    const newTr: TransportRequest = {
      id: trId,
      requestNumber: `TR-20261213-${Math.floor(100 + Math.random() * 900)}`,
      shipperName: input.shipperName,
      sourceType: "Direct",
      vector: input.vector,
      productCategory: input.productCategory,
      originCountryCode: input.originCountryCode,
      originCity: input.originCity,
      destinationCountryCode: input.destinationCountryCode,
      destinationCity: input.destinationCity,
      weightTons: input.weightTons,
      cargoDescription: input.cargoDescription,
      currencyCode: input.currencyCode,
      status: "Published",
      quotationsCount: 0,
      createdAt: new Date().toISOString(),
    };
    setTransportRequests((prev) => [newTr, ...prev]);
    void callApiSafe("/api/transport/requests", "POST", {
      shipperId: user.tenantId,
      vector: input.vector === "DryFreight" ? 1 : input.vector === "FuelTanker" ? 2 : 3,
      originCountryCode: input.originCountryCode,
      originCity: input.originCity,
      destinationCountryCode: input.destinationCountryCode,
      destinationCity: input.destinationCity,
      weightTons: input.weightTons,
      cargoDescription: input.cargoDescription,
      currencyCode: input.currencyCode,
    });
    return trId;
  };

  const submitQuotation: StoreContextValue["submitQuotation"] = (input) => {
    const tr = transportRequests.find((r) => r.id === input.transportRequestId);
    if (!tr) return;

    const newQ: Quotation = {
      id: `q-${Date.now()}`,
      transportRequestId: input.transportRequestId,
      carrierName: input.carrierName,
      vehicleLabel: input.vehicleLabel,
      vehiclePlateNumber: input.vehiclePlateNumber,
      hasGpsTracker: input.hasGpsTracker,
      proposedQuantityTons: input.proposedQuantityTons,
      proposedPrice: input.proposedPrice,
      currencyCode: tr.currencyCode,
      estimatedTransitHours: input.estimatedTransitHours,
      carrierRating: input.carrierRating,
      rankingScore: 0,
      status: "Submitted",
    };

    const allForRequest = [...quotations.filter((q) => q.transportRequestId === input.transportRequestId), newQ];
    const minPrice = Math.min(...allForRequest.map((q) => q.proposedPrice));
    const minHours = Math.max(1, Math.min(...allForRequest.map((q) => q.estimatedTransitHours)));

    const rescored = allForRequest.map((q) => {
      const priceScore = (minPrice / q.proposedPrice) * 60;
      const ratingScore = (q.carrierRating / 5) * 25;
      const speedScore = (minHours / q.estimatedTransitHours) * 15;
      return { ...q, rankingScore: Number((priceScore + ratingScore + speedScore).toFixed(1)) };
    });

    setQuotations((prev) => [
      ...prev.filter((q) => q.transportRequestId !== input.transportRequestId),
      ...rescored,
    ]);
    setTransportRequests((prev) =>
      prev.map((r) =>
        r.id === input.transportRequestId ? { ...r, quotationsCount: rescored.length } : r
      )
    );
  };

  const selectQuotation = (transportRequestId: string, quotationId: string) => {
    const tr = transportRequests.find((r) => r.id === transportRequestId);
    const selected = quotations.find((q) => q.id === quotationId);
    if (!tr || !selected) return;

    setQuotations((prev) =>
      prev.map((q) =>
        q.transportRequestId !== transportRequestId
          ? q
          : { ...q, status: q.id === quotationId ? "Selected" : "Rejected" }
      )
    );
    setTransportRequests((prev) =>
      prev.map((r) => (r.id === transportRequestId ? { ...r, status: "Awarded" } : r))
    );

    const orig = resolveCityCoords(tr.originCity);
    const dest = resolveCityCoords(tr.destinationCity);
    const newOrder: TransportOrder = {
      id: `bct-${Date.now()}`,
      transportOrderNumber: `BCT-20261213-${Math.floor(100 + Math.random() * 900)}`,
      requestNumber: tr.requestNumber,
      shipperName: tr.shipperName,
      carrierName: selected.carrierName,
      route: `${tr.originCity} (${tr.originCountryCode}) → ${tr.destinationCity} (${tr.destinationCountryCode})`,
      agreedPrice: selected.proposedPrice,
      currencyCode: selected.currencyCode,
      missionStatus: "Assigned",
      currentLocationLabel: `Affecté — Départ imminent vers ${tr.originCity}`,
      hasGpsTracker: selected.hasGpsTracker,
      originCoords: orig,
      destinationCoords: dest,
      latitude: orig[0],
      longitude: orig[1],
      updatedAt: new Date().toISOString(),
    };
    setTransportOrders((prev) => [newOrder, ...prev]);
    void callApiSafe(`/api/transport/requests/${transportRequestId}/quotations/${quotationId}/select`, "POST");
  };

  const updateMissionStatus = (orderId: string, status: MissionStatus, locationLabel: string) => {
    const progressByStatus: Record<MissionStatus, number> = {
      Assigned: 0,
      EnRouteToOrigin: 0.15,
      AtLoadingSite: 0.3,
      Loaded: 0.5,
      InTransit: 0.78,
      Delivered: 1,
    };
    const ratio = progressByStatus[status] ?? 0.5;
    setTransportOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        const orig = o.originCoords ?? [14.4469, -11.4443];
        const dest = o.destinationCoords ?? [12.6392, -8.0029];
        const lat = Number((orig[0] + (dest[0] - orig[0]) * ratio).toFixed(4));
        const lng = Number((orig[1] + (dest[1] - orig[1]) * ratio).toFixed(4));
        return {
          ...o,
          missionStatus: status,
          currentLocationLabel: locationLabel,
          latitude: lat,
          longitude: lng,
          updatedAt: new Date().toISOString(),
        };
      })
    );
  };

  return (
    <StoreContext.Provider
      value={{
        purchaseOrders,
        productsCatalog,
        pickupOrders,
        deliveryNotes,
        invoices,
        commercePayments,
        commerceRebates,
        transportRequests,
        quotations,
        transportOrders,
        transportInvoices,
        transportPayments,
        companies,
        actors,
        createCompany,
        updateFactoryIntegrationMode,
        createActor,
        registerPendingActor,
        updateActorPassword,
        updateActorStatus,
        toggleFactoryAuthorization,
        createPurchaseOrder,
        updatePurchaseOrder,
        createCommercePayment,
        acknowledgeCommercePayment,
        createCommerceRebate,
        factoryEmitPickupOrder,
        factoryAdvancePickupStatus,
        requestTransportFromPickup,
        createDirectTransportRequest,
        submitQuotation,
        selectQuotation,
        updateMissionStatus,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore doit être utilisé dans StoreProvider");
  return ctx;
}
