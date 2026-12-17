export type DriverRole = "FLEET_DRIVER" | "OWNER_DRIVER";

export type MissionStatus =
  | "Assigned"
  | "EnRouteToOrigin"
  | "AtLoadingSite"
  | "Loaded"
  | "InTransit"
  | "Delivered";

export interface DriverSession {
  userId: string;
  email: string;
  fullName: string;
  role: DriverRole;
  carrierName: string;
  token?: string;
}

export interface DriverMission {
  id: string;
  transportOrderNumber: string;
  requestNumber: string;
  shipperName: string;
  carrierName: string;
  route: string;
  cargoSummary: string;
  agreedPrice?: number;
  currencyCode: string;
  missionStatus: MissionStatus;
  currentLocationLabel: string;
  latitude?: number;
  longitude?: number;
  podPhotoUri?: string;
  updatedAt: string;
}

export interface PendingStatusSync {
  id: string;
  orderId: string;
  status: MissionStatus;
  locationLabel: string;
  latitude?: number;
  longitude?: number;
  notes?: string;
  createdAt: string;
}

export const MISSION_STEPS: { key: MissionStatus; fr: string; en: string }[] = [
  { key: "Assigned", fr: "Affecté", en: "Assigned" },
  { key: "EnRouteToOrigin", fr: "En route chargement", en: "En route to origin" },
  { key: "AtLoadingSite", fr: "Sur site usine", en: "At loading site" },
  { key: "Loaded", fr: "Chargé", en: "Loaded" },
  { key: "InTransit", fr: "En transit", en: "In transit" },
  { key: "Delivered", fr: "Livré (POD)", en: "Delivered (POD)" },
];
