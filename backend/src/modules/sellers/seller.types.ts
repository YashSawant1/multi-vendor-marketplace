
export interface BusinessAddressInput {
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface CreateSellerInput {
  storeName: string;
  storeDescription?: string;
  businessEmail?: string;
  businessPhone?: string;
  gstin?: string;
  businessAddress: BusinessAddressInput;
}

export interface UpdateSellerInput {
  storeName?: string;
  storeDescription?: string;
  businessEmail?: string;
  businessPhone?: string;
  gstin?: string;
  businessAddress?: Partial<BusinessAddressInput>;
}

export interface SellerActor {
  userId: string;
  role: "USER" | "SELLER" | "ADMIN";
  sellerId?: string;
}
