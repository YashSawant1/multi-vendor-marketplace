
import { Types } from "mongoose";

export interface AnalyticsActor {
  userId: string;
  role: "USER" | "SELLER" | "ADMIN";
}

export interface AnalyticsDateRange {
  from: Date;
  to: Date;
}

export interface AnalyticsQuery {
  from?: string;
  to?: string;
}

export interface SellerAnalyticsQuery extends AnalyticsQuery {
  limit?: string;
}

export interface AnalyticsSummary {
  totalOrders: number;
  paidOrders: number;
  totalRevenuePaise: number;
  averageOrderValuePaise: number;
  totalUnitsSold: number;
}

export interface DailyRevenue {
  date: string;
  revenuePaise: number;
  orders: number;
}

export interface ProductPerformance {
  productId: Types.ObjectId;
  productName: string;
  sku: string;
  unitsSold: number;
  revenuePaise: number;
  orders: number;
}
