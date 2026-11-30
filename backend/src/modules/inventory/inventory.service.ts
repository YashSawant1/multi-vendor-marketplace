
import mongoose from "mongoose";

import Inventory from "./inventory.model.js";
import Product from "../products/product.model.js";

import type {
  AdjustInventoryInput,
  InventoryActor,
  InventoryListQuery,
  UpdateInventoryThresholdInput,
} from "./inventory.types.js";

function requireSeller(actor: InventoryActor): mongoose.Types.ObjectId {
  if (actor.role !== "SELLER" || !actor.sellerId) {
    throw new Error("Approved seller account required");
  }

  return new mongoose.Types.ObjectId(actor.sellerId);
}

function assertAdmin(actor: InventoryActor): void {
  if (actor.role !== "ADMIN") {
    throw new Error("Admin access required");
  }
}

async function verifyProductOwnership(
  productId: string,
  sellerId: mongoose.Types.ObjectId
) {
  const product = await Product.findOne({
    _id: productId,
    sellerId,
  }).select("_id");

  if (!product) {
    throw new Error("Product not found or does not belong to this seller");
  }
}

export async function createInventoryForProduct(
  productId: string,
  sellerId: string,
  initialQuantity: number,
  lowStockThreshold = 5
) {
  if (
    !mongoose.Types.ObjectId.isValid(productId) ||
    !mongoose.Types.ObjectId.isValid(sellerId)
  ) {
    throw new Error("Invalid product or seller ID");
  }

  if (
    !Number.isSafeInteger(initialQuantity) ||
    initialQuantity < 0 ||
    !Number.isSafeInteger(lowStockThreshold) ||
    lowStockThreshold < 0
  ) {
    throw new Error("Invalid inventory quantities");
  }

  const productObjectId = new mongoose.Types.ObjectId(productId);
  const sellerObjectId = new mongoose.Types.ObjectId(sellerId);

  const product = await Product.findOne({
    _id: productObjectId,
    sellerId: sellerObjectId,
  }).select("_id stockQuantity");

  if (!product) {
    throw new Error("Product not found or seller ownership mismatch");
  }

  const inventory = await Inventory.findOneAndUpdate(
    { productId: productObjectId },
    {
      $setOnInsert: {
        productId: productObjectId,
        sellerId: sellerObjectId,
        totalQuantity: initialQuantity,
        reservedQuantity: 0,
        lowStockThreshold,
      },
    },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    }
  );

  if (!inventory) {
    throw new Error("Inventory creation failed");
  }

  return inventory;
}

export async function setProductStock(
  input: AdjustInventoryInput,
  actor: InventoryActor
) {
  if (!mongoose.Types.ObjectId.isValid(input.productId)) {
    throw new Error("Invalid product ID");
  }

  if (!Number.isSafeInteger(input.quantity) || input.quantity < 0) {
    throw new Error("Stock quantity must be a non-negative integer");
  }

  let sellerId: mongoose.Types.ObjectId | undefined;

  if (actor.role === "SELLER") {
    sellerId = requireSeller(actor);
  } else if (actor.role !== "ADMIN") {
    throw new Error("You are not allowed to update inventory");
  }

  const productId = new mongoose.Types.ObjectId(input.productId);
  const session = await mongoose.startSession();

  try {
    const result = await session.withTransaction(async () => {
      const filter: Record<string, unknown> = { productId };

      if (sellerId) {
        filter.sellerId = sellerId;
      }

      const inventory = await Inventory.findOneAndUpdate(
        {
          ...filter,
          $expr: {
            $lte: ["$reservedQuantity", input.quantity],
          },
        },
        {
          $set: {
            totalQuantity: input.quantity,
          },
        },
        {
          session,
          new: true,
          runValidators: true,
        }
      );

      if (!inventory) {
        const existing = await Inventory.findOne(filter).session(session);

        if (!existing) {
          throw new Error("Inventory record not found");
        }

        throw new Error(
          `Stock cannot be lower than the ${existing.reservedQuantity} reserved units`
        );
      }

      const productFilter: Record<string, unknown> = {
        _id: productId,
      };

      if (sellerId) {
        productFilter.sellerId = sellerId;
      }

      const product = await Product.findOneAndUpdate(
        productFilter,
        {
          $set: {
            stockQuantity: input.quantity,
          },
        },
        {
          session,
          new: true,
          runValidators: true,
        }
      );

      if (!product) {
        throw new Error("Product not found or seller ownership mismatch");
      }

      return inventory;
    });

    if (!result) {
      throw new Error("Stock update failed");
    }

    return result;
  } finally {
    await session.endSession();
  }
}

export async function updateLowStockThreshold(
  input: UpdateInventoryThresholdInput,
  actor: InventoryActor
) {
  if (!mongoose.Types.ObjectId.isValid(input.productId)) {
    throw new Error("Invalid product ID");
  }

  let sellerId: mongoose.Types.ObjectId | undefined;

  if (actor.role === "SELLER") {
    sellerId = requireSeller(actor);
    await verifyProductOwnership(input.productId, sellerId);
  } else if (actor.role !== "ADMIN") {
    throw new Error("You are not allowed to update inventory");
  }

  const filter: Record<string, unknown> = {
    productId: new mongoose.Types.ObjectId(input.productId),
  };

  if (sellerId) {
    filter.sellerId = sellerId;
  }

  const inventory = await Inventory.findOneAndUpdate(
    filter,
    {
      $set: {
        lowStockThreshold: input.lowStockThreshold,
      },
    },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!inventory) {
    throw new Error("Inventory record not found");
  }

  return inventory;
}

export async function getSellerInventory(
  actor: InventoryActor,
  query: InventoryListQuery
) {
  const sellerId = requireSeller(actor);

  const filter: Record<string, unknown> = { sellerId };

  if (query.lowStockOnly) {
    filter.$expr = {
      $lte: [
        { $subtract: ["$totalQuantity", "$reservedQuantity"] },
        "$lowStockThreshold",
      ],
    };
  }

  const [items, total] = await Promise.all([
    Inventory.find(filter)
      .populate({
        path: "productId",
        select: "name slug price status approvalStatus images",
      })
      .sort({ updatedAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit),

    Inventory.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      pages: Math.ceil(total / query.limit),
    },
  };
}

export async function getAdminInventory(
  actor: InventoryActor,
  query: InventoryListQuery
) {
  assertAdmin(actor);

  const filter: Record<string, unknown> = {};

  if (query.lowStockOnly) {
    filter.$expr = {
      $lte: [
        { $subtract: ["$totalQuantity", "$reservedQuantity"] },
        "$lowStockThreshold",
      ],
    };
  }

  const [items, total] = await Promise.all([
    Inventory.find(filter)
      .populate({
        path: "productId",
        select: "name slug price status approvalStatus",
      })
      .populate({
        path: "sellerId",
        select: "storeName status approvalStatus",
      })
      .sort({ updatedAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit),

    Inventory.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      pages: Math.ceil(total / query.limit),
    },
  };
}

export async function getProductInventory(
  productId: string,
  actor: InventoryActor
) {
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  const filter: Record<string, unknown> = {
    productId: new mongoose.Types.ObjectId(productId),
  };

  if (actor.role === "SELLER") {
    filter.sellerId = requireSeller(actor);
  } else if (actor.role !== "ADMIN") {
    throw new Error("You are not allowed to access inventory details");
  }

  const inventory = await Inventory.findOne(filter).populate({
    path: "productId",
    select: "name slug price status",
  });

  if (!inventory) {
    throw new Error("Inventory record not found");
  }

  return inventory;
}
