
import { Types } from "mongoose";

import Product from "./product.model.js";
import Seller from "../sellers/seller.model.js";
import Category from "../categories/category.model.js";
import Inventory from "../inventory/inventory.model.js";
import { createInventoryForProduct } from "../inventory/inventory.service.js";

import type {
  CreateProductInput,
  UpdateProductInput,
  ModerateProductInput,
  ProductActor,
} from "./product.types.js";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function generateUniqueSlug(name: string): Promise<string> {
  const baseSlug = slugify(name);
  let slug = baseSlug;
  let counter = 1;

  while (await Product.exists({ slug })) {
    slug = `${baseSlug}-${counter}`;
    counter++;
  }

  return slug;
}

async function getApprovedSeller(userId: string) {
  const seller = await Seller.findOne({
    userId: new Types.ObjectId(userId),
    approvalStatus: "APPROVED",
  });

  if (!seller) {
    throw new Error("An approved seller account is required.");
  }

  return seller;
}

async function validateCategory(categoryId: string): Promise<void> {
  const category = await Category.findOne({
    _id: new Types.ObjectId(categoryId),
    isActive: true,
  });

  if (!category) {
    throw new Error("Category not found or inactive.");
  }
}

// Synchronize product stock with the inventory record.
// Reserved quantities can never be reduced or overwritten.
async function synchronizeProductStock(
  productId: Types.ObjectId,
  sellerId: Types.ObjectId,
  quantity: number,
  initialQuantity: number
) {
  let inventory = await Inventory.findOne({
    productId,
    sellerId,
  });

  if (!inventory) {
    inventory = await createInventoryForProduct(
      productId.toString(),
      sellerId.toString(),
      initialQuantity
    );
  }

  const updatedInventory = await Inventory.findOneAndUpdate(
    {
      _id: inventory._id,
      sellerId,
      $expr: {
        $lte: ["$reservedQuantity", quantity],
      },
    },
    {
      $set: {
        totalQuantity: quantity,
      },
    },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!updatedInventory) {
    throw new Error(
      "Stock cannot be lower than the quantity reserved for orders."
    );
  }

  return updatedInventory;
}

export async function createSellerProduct(
  actor: ProductActor,
  input: CreateProductInput
) {
  const seller = await getApprovedSeller(actor.userId);

  await validateCategory(input.categoryId);

  const existingSku = await Product.findOne({
    sellerId: seller._id,
    sku: input.sku.trim().toUpperCase(),
  });

  if (existingSku) {
    throw new Error("You already have a product with this SKU.");
  }

  const slug = await generateUniqueSlug(input.name);

  const product = await Product.create({
    sellerId: seller._id,
    categoryId: new Types.ObjectId(input.categoryId),
    name: input.name.trim(),
    slug,
    description: input.description.trim(),
    brand: input.brand?.trim(),
    sku: input.sku.trim().toUpperCase(),
    mrp: input.mrp,
    sellingPrice: input.sellingPrice,
    stockQuantity: input.stockQuantity,
    images: (input.images ?? []).map(
      (id) => new Types.ObjectId(id)
    ),
    approvalStatus: "DRAFT",
    isActive: true,
  });

  try {
    await createInventoryForProduct(
      product._id.toString(),
      seller._id.toString(),
      input.stockQuantity
    );
  } catch (error) {
    // Avoid leaving a product without its inventory record.
    await Product.deleteOne({ _id: product._id });
    throw error;
  }

  return product;
}

export async function updateSellerProduct(
  actor: ProductActor,
  productId: string,
  input: UpdateProductInput
) {
  if (!Types.ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID.");
  }

  const seller = await getApprovedSeller(actor.userId);

  const product = await Product.findOne({
    _id: new Types.ObjectId(productId),
    sellerId: seller._id,
  });

  if (!product) {
    throw new Error("Product not found.");
  }

  if (!["DRAFT", "REJECTED"].includes(product.approvalStatus)) {
    throw new Error(
      "Only draft or rejected products can be edited."
    );
  }

  if (input.categoryId) {
    await validateCategory(input.categoryId);
    product.categoryId = new Types.ObjectId(input.categoryId);
  }

  if (input.name !== undefined) {
    product.name = input.name.trim();
    product.slug = await generateUniqueSlug(input.name);
  }

  if (input.description !== undefined) {
    product.description = input.description.trim();
  }

  if (input.brand !== undefined) {
    product.brand = input.brand.trim();
  }

  if (input.mrp !== undefined) {
    product.mrp = input.mrp;
  }

  if (input.sellingPrice !== undefined) {
    product.sellingPrice = input.sellingPrice;
  }

  if (product.sellingPrice > product.mrp) {
    throw new Error("Selling price cannot exceed MRP.");
  }

  if (input.stockQuantity !== undefined) {
    await synchronizeProductStock(
      product._id,
      seller._id,
      input.stockQuantity,
      product.stockQuantity
    );

    product.stockQuantity = input.stockQuantity;
  }

  if (input.images !== undefined) {
    product.images = input.images.map(
      (id) => new Types.ObjectId(id)
    );
  }

  product.approvalStatus = "DRAFT";
  product.rejectionReason = undefined;

  await product.save();

  return product;
}

export async function submitProductForApproval(
  actor: ProductActor,
  productId: string
) {
  if (!Types.ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID.");
  }

  const seller = await getApprovedSeller(actor.userId);

  const product = await Product.findOne({
    _id: new Types.ObjectId(productId),
    sellerId: seller._id,
  });

  if (!product) {
    throw new Error("Product not found.");
  }

  if (!["DRAFT", "REJECTED"].includes(product.approvalStatus)) {
    throw new Error("Product cannot be submitted in its current state.");
  }

  if (
    product.name.trim().length < 3 ||
    !product.description.trim() ||
    product.mrp <= 0 ||
    product.sellingPrice < 0 ||
    product.sellingPrice > product.mrp
  ) {
    throw new Error("Complete valid product details before submission.");
  }

  product.approvalStatus = "PENDING_APPROVAL";
  product.rejectionReason = undefined;

  await product.save();

  return product;
}

export async function getSellerProducts(
  actor: ProductActor,
  page = 1,
  limit = 20
) {
  const seller = await getApprovedSeller(actor.userId);

  const safePage = Math.max(1, page);
  const safeLimit = Math.min(100, Math.max(1, limit));

  const filter = { sellerId: seller._id };

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate("categoryId", "name slug")
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit),

    Product.countDocuments(filter),
  ]);

  return {
    products,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      pages: Math.ceil(total / safeLimit),
    },
  };
}

export async function getSellerProductById(
  actor: ProductActor,
  productId: string
) {
  if (!Types.ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID.");
  }

  const seller = await getApprovedSeller(actor.userId);

  const product = await Product.findOne({
    _id: new Types.ObjectId(productId),
    sellerId: seller._id,
  }).populate("categoryId", "name slug");

  if (!product) {
    throw new Error("Product not found.");
  }

  return product;
}

export async function getPublicProductBySlug(slug: string) {
  const product = await Product.findOne({
    slug: slug.toLowerCase(),
    approvalStatus: "APPROVED",
    isActive: true,
  })
    .populate("categoryId", "name slug")
    .populate("sellerId", "storeName storeDescription")
    .populate({
      path: "images",
      select: "key bucket region mimeType visibility status",
    });

  if (!product) {
    throw new Error("Product not found.");
  }

  return product;
}

export async function getPendingProducts(
  page = 1,
  limit = 20
) {
  const safePage = Math.max(1, page);
  const safeLimit = Math.min(100, Math.max(1, limit));

  const filter = {
    approvalStatus: "PENDING_APPROVAL" as const,
  };

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate("sellerId", "storeName")
      .populate("categoryId", "name slug")
      .sort({ createdAt: 1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit),

    Product.countDocuments(filter),
  ]);

  return {
    products,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      pages: Math.ceil(total / safeLimit),
    },
  };
}

export async function moderateProduct(
  productId: string,
  input: ModerateProductInput
) {
  if (!Types.ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID.");
  }

  const product = await Product.findById(productId);

  if (!product) {
    throw new Error("Product not found.");
  }

  if (
    input.status === "APPROVED" &&
    product.approvalStatus !== "PENDING_APPROVAL"
  ) {
    throw new Error("Only pending products can be approved.");
  }

  if (
    input.status === "REJECTED" &&
    product.approvalStatus !== "PENDING_APPROVAL"
  ) {
    throw new Error("Only pending products can be rejected.");
  }

  product.approvalStatus = input.status;

  if (input.status === "REJECTED") {
    product.rejectionReason = input.rejectionReason?.trim();
    product.isActive = false;
  } else if (input.status === "APPROVED") {
    product.rejectionReason = undefined;
    product.isActive = true;
  } else {
    product.isActive = false;
  }

  await product.save();

  return product;
}
