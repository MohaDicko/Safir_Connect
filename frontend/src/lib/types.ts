export type SafirRole =
  | "DISTRIBUTOR"
  | "FACTORY_ADMIN"
  | "SHIPPER"
  | "CARRIER_FLEET_MANAGER"
  | "OWNER_DRIVER"
  | "FLEET_DRIVER"
  | "DSI_ADMIN";

export interface ManagedActor {
  id: string;
  fullName: string;
  email: string;
  organizationName: string;
  role: SafirRole;
  countryCode: string;
  currencyCode: string;
  status: "ACTIVE" | "PENDING_KYC" | "SUSPENDED";
  authorizedFactories?: string[];
  password?: string;
  mustChangePassword?: boolean;
}

export interface UserSession {
  userId: string;
  email: string;
  fullName: string;
  role: SafirRole;
  tenantId: string;
  tenantName: string;
  countryCode: string;
  currencyCode: string;
  token?: string;
}

export type PickupOrderStatus = "OPEN" | "AT_FACTORY" | "LOADED_EXITED";

export interface PurchaseOrder {
  id: string;
  orderNumber: string;
  factoryName: string;
  distributorName: string;
  productName: string;
  quantityTons: number;
  totalAmount: number;
  currencyCode: string;
  status: "SUBMITTED" | "CONFIRMED_BY_FACTORY" | "COMPLETED";
  createdAt: string;
}

export interface PickupOrder {
  id: string;
  pickupNumber: string;
  purchaseOrderNumber: string;
  factoryName: string;
  factoryCity: string;
  distributorName: string;
  distributorCity: string;
  quantityTons: number;
  cargoDescription: string;
  status: PickupOrderStatus;
  transportRequested: boolean;
  createdAt: string;
}

export interface DeliveryNote {
  id: string;
  deliveryNoteNumber: string;
  pickupNumber: string;
  purchaseOrderNumber: string;
  factoryName: string;
  deliveredQuantityTons: number;
  issuedAt: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  deliveryNoteNumber: string;
  pickupNumber: string;
  purchaseOrderNumber: string;
  factoryName: string;
  amount: number;
  currencyCode: string;
  status: "ISSUED" | "PAID";
  issuedAt: string;
}

export type LogisticsVector = "DryFreight" | "FuelTanker" | "Container";
export type MissionStatus =
  | "Assigned"
  | "EnRouteToOrigin"
  | "AtLoadingSite"
  | "Loaded"
  | "InTransit"
  | "Delivered";

export interface TransportRequest {
  id: string;
  requestNumber: string;
  shipperName: string;
  sourceType: "Direct" | "SafirCommerce";
  sourceReferenceNumber?: string;
  vector: LogisticsVector;
  originCountryCode: string;
  originCity: string;
  destinationCountryCode: string;
  destinationCity: string;
  weightTons: number;
  cargoDescription: string;
  currencyCode: string;
  status: "Published" | "Awarded";
  quotationsCount: number;
  createdAt: string;
}

export interface Quotation {
  id: string;
  transportRequestId: string;
  carrierName: string;
  vehicleLabel: string;
  proposedPrice: number;
  currencyCode: string;
  estimatedTransitHours: number;
  carrierRating: number;
  rankingScore: number;
  status: "Submitted" | "Selected" | "Rejected";
}

export interface TransportOrder {
  id: string;
  transportOrderNumber: string;
  requestNumber: string;
  shipperName: string;
  carrierName: string;
  route: string;
  agreedPrice: number;
  currencyCode: string;
  missionStatus: MissionStatus;
  currentLocationLabel: string;
  updatedAt: string;
}
