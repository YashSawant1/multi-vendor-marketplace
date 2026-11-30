
import { Types } from "mongoose";

export type ShipmentStatus =
  | "READY_TO_SHIP"
  | "PICKED_UP"
  | "IN_TRANSIT"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "FAILED"
  | "RETURNED";

export interface CreateShipmentInput {
  orderId: string;
  sellerId?: string;
  items: Array<{
    productId: string;
    quantity: number;
  }>;
  carrierName?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  estimatedDelivery?: Date | string;
}

export interface UpdateShipmentInput {
  status: ShipmentStatus;
  carrierName?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  estimatedDelivery?: Date | string | null;
  description?: string;
  location?: string;
  note?: string;
}

export interface ShippingActor {
  userId: string | Types.ObjectId;
  role: "USER" | "SELLER" | "ADMIN";
  sellerId?: string | Types.ObjectId;
}
