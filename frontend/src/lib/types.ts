export type SafirRole =
  | "DISTRIBUTOR"
  | "FACTORY_ADMIN"
  | "SHIPPER"
  | "CARRIER_FLEET_MANAGER"
  | "OWNER_DRIVER"
  | "FLEET_DRIVER"
  | "DSI_ADMIN";

export interface CompanyPartner {
  id: string;
  name: string;
  type: "FACTORY" | "DISTRIBUTOR" | "SHIPPER" | "CARRIER";
  countryCode: string;
  currencyCode: string;
  integrationMode?: "PORTAL" | "FILE_EXPORT" | "API_SAP_BTP";
  authorizedFactories?: string[];
  status?: "ACTIVE" | "PENDING_KYC" | "SUSPENDED";
}

export interface ManagedActor {
  id: string;
  companyId?: string;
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

export interface CommercePayment {
  id: string;
  paymentNumber: string;
  purchaseOrderNumber?: string;
  distributorName: string;
  factoryName: string;
  amount: number;
  currencyCode: string;
  paymentMethod: "BANK_TRANSFER" | "MOBILE_MONEY" | "CHEQUE" | "CASH";
  status: "CONFIRMED" | "PENDING";
  paidAt: string;
}

export interface CommerceRebate {
  id: string;
  rebateNumber: string;
  factoryName: string;
  distributorName: string;
  periodLabel: string;
  reason: string;
  amount: number;
  currencyCode: string;
  issuedAt: string;
}

export type LogisticsVector = "DryFreight" | "FuelTanker" | "Container";
export type ProductCategory =
  | "CEMENT"
  | "STEEL"
  | "FLOUR"
  | "OIL"
  | "FUEL"
  | "CONTAINER"
  | "OTHER";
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
  productCategory: ProductCategory;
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
  vehiclePlateNumber: string;
  hasGpsTracker: boolean;
  proposedQuantityTons: number;
  proposedPrice: number;
  currencyCode: string;
  estimatedTransitHours: number;
  carrierRating: number;
  rankingScore: number;
  status: "Submitted" | "Selected" | "Rejected";
}

export interface TransportInvoice {
  id: string;
  invoiceNumber: string;
  transportOrderNumber: string;
  shipperName: string;
  carrierName: string;
  amount: number;
  currencyCode: string;
  status: "ISSUED" | "PAID";
  issuedAt: string;
}

export interface TransportPayment {
  id: string;
  paymentNumber: string;
  transportOrderNumber: string;
  carrierName: string;
  paymentType: "ADVANCE_40" | "BALANCE_60" | "FULL";
  amount: number;
  currencyCode: string;
  paidAt: string;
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
  hasGpsTracker?: boolean;
  latitude?: number;
  longitude?: number;
  originCoords?: [number, number];
  destinationCoords?: [number, number];
  updatedAt: string;
}
