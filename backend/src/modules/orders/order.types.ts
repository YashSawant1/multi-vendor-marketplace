
import { Types } from "mongoose";

export interface OrderAddress {
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface CreateOrderInput {
  shippingAddress: OrderAddress;
  billingAddress?: OrderAddress;
}

export interface AuthenticatedRequestUser {
  userId: string;
}

export interface PopulatedOrderProduct {
  _id: Types.ObjectId;
  name: string;
  sku: string;
  mrp: number;
  sellingPrice: number;
  stockQuantity: number;
  approvalStatus: string;
  isActive: boolean;
  images: Types.ObjectId[];
  sellerId: {
    _id: Types.ObjectId;
    storeName: string;
    approvalStatus: string;
  };
}
