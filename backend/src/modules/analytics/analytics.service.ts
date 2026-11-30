
import { Types } from "mongoose";
import Order from "../orders/order.model.js";
import Seller from "../sellers/seller.model.js";
import {
  AnalyticsSummary,
  DailyRevenue,
  ProductPerformance,
} from "./analytics.types.js";
import {
  getDateRange,
  getLimit,
} from "./analytics.validation.js";

const PAID_ORDER_MATCH = {
  paymentStatus: {
    $in: ["PAID", "PARTIALLY_REFUNDED"],
  },
};

// Existing order prices are stored in rupees.
// Analytics revenue values are returned in paise.
const RUPEES_TO_PAISE = 100;

function buildDateMatch(from: Date, to: Date) {
  return {
    createdAt: {
      $gte: from,
      $lte: to,
    },
  };
}

function toNumber(value: unknown): number {
  return typeof value === "number" ? value : 0;
}

// Calculates the seller's net item revenue in paise.
function sellerItemRevenueExpression() {
  return {
    $multiply: [
      {
        $subtract: [
          {
            $multiply: [
              "$items.unitPrice",
              "$items.quantity",
            ],
          },
          {
            $ifNull: ["$items.discount", 0],
          },
        ],
      },
      RUPEES_TO_PAISE,
    ],
  };
}

export async function getSellerDashboard(
  userId: string,
  query: {
    from?: string;
    to?: string;
  }
) {
  const { from, to } = getDateRange(query);

  const seller = await Seller.findOne({
    userId: new Types.ObjectId(userId),
  }).select("_id storeName approvalStatus");

  if (!seller) {
    throw new Error("Seller profile not found.");
  }

  const sellerId = seller._id;

  const orderMatch = {
    ...buildDateMatch(from, to),
    ...PAID_ORDER_MATCH,
    "items.sellerId": sellerId,
  };

  const [
    summaryResult,
    dailyResult,
    statusResult,
    productResult,
  ] = await Promise.all([
    // Seller revenue and order summary.
    Order.aggregate([
      {
        $match: orderMatch,
      },
      {
        $unwind: "$items",
      },
      {
        $match: {
          "items.sellerId": sellerId,
        },
      },
      {
        $group: {
          _id: "$_id",
          orderRevenue: {
            $sum: sellerItemRevenueExpression(),
          },
          units: {
            $sum: "$items.quantity",
          },
        },
      },
      {
        $group: {
          _id: null,
          totalOrders: {
            $sum: 1,
          },
          totalRevenuePaise: {
            $sum: "$orderRevenue",
          },
          totalUnitsSold: {
            $sum: "$units",
          },
        },
      },
    ]),

    // Daily seller revenue.
    Order.aggregate([
      {
        $match: orderMatch,
      },
      {
        $unwind: "$items",
      },
      {
        $match: {
          "items.sellerId": sellerId,
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt",
            },
          },
          revenuePaise: {
            $sum: sellerItemRevenueExpression(),
          },
          orderIds: {
            $addToSet: "$_id",
          },
        },
      },
      {
        $project: {
          _id: 0,
          date: "$_id",
          revenuePaise: 1,
          orders: {
            $size: "$orderIds",
          },
        },
      },
      {
        $sort: {
          date: 1,
        },
      },
    ]),

    // Order status distribution.
    Order.aggregate([
      {
        $match: {
          ...buildDateMatch(from, to),
          "items.sellerId": sellerId,
        },
      },
      {
        $unwind: "$items",
      },
      {
        $match: {
          "items.sellerId": sellerId,
        },
      },
      {
        $group: {
          _id: "$status",
          orderIds: {
            $addToSet: "$_id",
          },
        },
      },
      {
        $project: {
          _id: 0,
          status: "$_id",
          count: {
            $size: "$orderIds",
          },
        },
      },
    ]),

    // Top-performing seller products.
    Order.aggregate([
      {
        $match: orderMatch,
      },
      {
        $unwind: "$items",
      },
      {
        $match: {
          "items.sellerId": sellerId,
        },
      },
      {
        $group: {
          _id: {
            productId: "$items.productId",
            productName: "$items.productName",
            sku: "$items.sku",
          },
          unitsSold: {
            $sum: "$items.quantity",
          },
          revenuePaise: {
            $sum: sellerItemRevenueExpression(),
          },
          orderIds: {
            $addToSet: "$_id",
          },
        },
      },
      {
        $project: {
          _id: 0,
          productId: "$_id.productId",
          productName: "$_id.productName",
          sku: "$_id.sku",
          unitsSold: 1,
          revenuePaise: 1,
          orders: {
            $size: "$orderIds",
          },
        },
      },
      {
        $sort: {
          revenuePaise: -1,
        },
      },
      {
        $limit: 10,
      },
    ]),
  ]);

  const summary = summaryResult[0] ?? {
    totalOrders: 0,
    totalRevenuePaise: 0,
    totalUnitsSold: 0,
  };

  const totalOrders = toNumber(summary.totalOrders);
  const totalRevenuePaise = toNumber(
    summary.totalRevenuePaise
  );

  const formattedSummary: AnalyticsSummary = {
    totalOrders,
    paidOrders: totalOrders,
    totalRevenuePaise,
    averageOrderValuePaise:
      totalOrders > 0
        ? Math.round(totalRevenuePaise / totalOrders)
        : 0,
    totalUnitsSold: toNumber(summary.totalUnitsSold),
  };

  return {
    seller: {
      id: seller._id,
      storeName: seller.storeName,
      approvalStatus: seller.approvalStatus,
    },
    period: {
      from,
      to,
    },
    summary: formattedSummary,
    dailyRevenue: dailyResult as DailyRevenue[],
    orderStatuses: statusResult,
    topProducts: productResult as ProductPerformance[],
  };
}

export async function getSellerSalesReport(
  userId: string,
  query: {
    from?: string;
    to?: string;
    limit?: string;
  }
) {
  const { from, to } = getDateRange(query);
  const limit = getLimit(query.limit);

  const seller = await Seller.findOne({
    userId: new Types.ObjectId(userId),
  }).select("_id storeName");

  if (!seller) {
    throw new Error("Seller profile not found.");
  }

  const sellerId = seller._id;

  const rows = await Order.aggregate([
    {
      $match: {
        ...buildDateMatch(from, to),
        ...PAID_ORDER_MATCH,
        "items.sellerId": sellerId,
      },
    },
    {
      $unwind: "$items",
    },
    {
      $match: {
        "items.sellerId": sellerId,
      },
    },
    {
      $group: {
        _id: {
          productId: "$items.productId",
          productName: "$items.productName",
          sku: "$items.sku",
        },
        unitsSold: {
          $sum: "$items.quantity",
        },
        grossSalesPaise: {
          $sum: {
            $multiply: [
              {
                $multiply: [
                  "$items.unitPrice",
                  "$items.quantity",
                ],
              },
              RUPEES_TO_PAISE,
            ],
          },
        },
        discountsPaise: {
          $sum: {
            $multiply: [
              {
                $ifNull: ["$items.discount", 0],
              },
              RUPEES_TO_PAISE,
            ],
          },
        },
        orderIds: {
          $addToSet: "$_id",
        },
      },
    },
    {
      $project: {
        _id: 0,
        productId: "$_id.productId",
        productName: "$_id.productName",
        sku: "$_id.sku",
        unitsSold: 1,
        grossSalesPaise: 1,
        discountsPaise: 1,
        netSalesPaise: {
          $subtract: [
            "$grossSalesPaise",
            "$discountsPaise",
          ],
        },
        orders: {
          $size: "$orderIds",
        },
      },
    },
    {
      $sort: {
        netSalesPaise: -1,
      },
    },
    {
      $limit: limit,
    },
  ]);

  return {
    seller: {
      id: seller._id,
      storeName: seller.storeName,
    },
    period: {
      from,
      to,
    },
    products: rows,
  };
}

export async function getAdminDashboard(
  query: {
    from?: string;
    to?: string;
  }
) {
  const { from, to } = getDateRange(query);
  const dateMatch = buildDateMatch(from, to);

  const [
    orderSummary,
    dailyRevenue,
    orderStatuses,
    sellerSummary,
    productSummary,
    recentOrders,
  ] = await Promise.all([
    // Overall order and revenue summary.
    Order.aggregate([
      {
        $match: dateMatch,
      },
      {
        $group: {
          _id: null,
          totalOrders: {
            $sum: 1,
          },
          paidOrders: {
            $sum: {
              $cond: [
                {
                  $in: [
                    "$paymentStatus",
                    ["PAID", "PARTIALLY_REFUNDED"],
                  ],
                },
                1,
                0,
              ],
            },
          },
          totalRevenuePaise: {
            $sum: {
              $cond: [
                {
                  $in: [
                    "$paymentStatus",
                    ["PAID", "PARTIALLY_REFUNDED"],
                  ],
                },
                {
                  $multiply: [
                    "$pricing.grandTotal",
                    RUPEES_TO_PAISE,
                  ],
                },
                0,
              ],
            },
          },
        },
      },
    ]),

    // Daily marketplace revenue.
    Order.aggregate([
      {
        $match: {
          ...dateMatch,
          ...PAID_ORDER_MATCH,
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt",
            },
          },
          revenuePaise: {
            $sum: {
              $multiply: [
                "$pricing.grandTotal",
                RUPEES_TO_PAISE,
              ],
            },
          },
          orders: {
            $sum: 1,
          },
        },
      },
      {
        $project: {
          _id: 0,
          date: "$_id",
          revenuePaise: 1,
          orders: 1,
        },
      },
      {
        $sort: {
          date: 1,
        },
      },
    ]),

    // Marketplace order statuses.
    Order.aggregate([
      {
        $match: dateMatch,
      },
      {
        $group: {
          _id: "$status",
          count: {
            $sum: 1,
          },
        },
      },
      {
        $project: {
          _id: 0,
          status: "$_id",
          count: 1,
        },
      },
    ]),

    // Seller approval distribution.
    Seller.aggregate([
      {
        $group: {
          _id: "$approvalStatus",
          count: {
            $sum: 1,
          },
        },
      },
      {
        $project: {
          _id: 0,
          approvalStatus: "$_id",
          count: 1,
        },
      },
    ]),

    // Product approval distribution.
    Order.db.collection("products").aggregate([
      {
        $group: {
          _id: "$approvalStatus",
          count: {
            $sum: 1,
          },
        },
      },
      {
        $project: {
          _id: 0,
          approvalStatus: "$_id",
          count: 1,
        },
      },
    ]).toArray(),

    // Latest orders in the selected period.
    Order.find(dateMatch)
      .sort({
        createdAt: -1,
      })
      .limit(10)
      .select(
        "orderNumber userId pricing status paymentStatus createdAt"
      )
      .lean(),
  ]);

  const summary = orderSummary[0] ?? {
    totalOrders: 0,
    paidOrders: 0,
    totalRevenuePaise: 0,
  };

  const totalOrders = toNumber(summary.totalOrders);
  const paidOrders = toNumber(summary.paidOrders);
  const totalRevenuePaise = toNumber(
    summary.totalRevenuePaise
  );

  return {
    period: {
      from,
      to,
    },
    summary: {
      totalOrders,
      paidOrders,
      totalRevenuePaise,
      averageOrderValuePaise:
        paidOrders > 0
          ? Math.round(totalRevenuePaise / paidOrders)
          : 0,
    },
    dailyRevenue: dailyRevenue as DailyRevenue[],
    orderStatuses,
    sellers: sellerSummary,
    products: productSummary,
    recentOrders,
  };
}
