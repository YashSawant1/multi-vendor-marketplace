
import { Types } from "mongoose";

import Category from "./category.model.js";

import type {
  CategoryActor,
  CreateCategoryInput,
  UpdateCategoryInput,
} from "./category.types.js";

import {
  validateCreateCategory,
  validateUpdateCategory,
} from "./category.validation.js";

function createSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function generateUniqueSlug(
  name: string,
  excludeId?: Types.ObjectId
): Promise<string> {
  const baseSlug = createSlug(name);

  if (!baseSlug) {
    throw new Error("Category name must contain valid characters.");
  }

  let slug = baseSlug;
  let counter = 1;

  while (
    await Category.exists({
      slug,
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    })
  ) {
    slug = `${baseSlug}-${counter}`;
    counter++;
  }

  return slug;
}

async function validateParentCategory(
  parentCategory: string | null | undefined,
  currentCategoryId?: Types.ObjectId
): Promise<void> {
  if (parentCategory === null || parentCategory === undefined) {
    return;
  }

  const parent = await Category.findById(parentCategory);

  if (!parent || !parent.isActive) {
    throw new Error("Parent category not found or inactive.");
  }

  if (
    currentCategoryId &&
    parent._id.equals(currentCategoryId)
  ) {
    throw new Error("A category cannot be its own parent.");
  }

  // Prevent assigning one of this category's descendants as its parent.
  if (currentCategoryId) {
    let ancestorId: Types.ObjectId | null =
      parent.parentCategory ?? null;

    while (ancestorId) {
      if (ancestorId.equals(currentCategoryId)) {
        throw new Error("This parent would create a category cycle.");
      }

      const ancestor = await Category.findById(ancestorId)
        .select("parentCategory")
        .lean();

      ancestorId = ancestor?.parentCategory ?? null;
    }
  }
}

export async function createCategory(
  actor: CategoryActor,
  input: CreateCategoryInput
) {
  validateCreateCategory(input);

  await validateParentCategory(input.parentCategory);

  const slug = await generateUniqueSlug(input.name);

  return Category.create({
    name: input.name.trim(),
    slug,
    description: input.description?.trim(),
    ...(input.parentCategory
        ? { parentCategory: new Types.ObjectId(input.parentCategory) }
        : {}),
    sortOrder: input.sortOrder ?? 0,
    createdBy: new Types.ObjectId(actor.userId),
    isActive: true,
  });
}

export async function getActiveCategories() {
  return Category.find({ isActive: true })
    .select("name slug description parentCategory sortOrder")
    .populate("parentCategory", "name slug")
    .sort({ sortOrder: 1, name: 1 })
    .lean();
}

export async function getAllCategories() {
  return Category.find()
    .populate("parentCategory", "name slug")
    .populate("createdBy", "name email")
    .sort({ sortOrder: 1, name: 1 })
    .lean();
}

export async function getCategoryBySlug(slug: string) {
  const category = await Category.findOne({
    slug: slug.toLowerCase(),
    isActive: true,
  })
    .populate("parentCategory", "name slug")
    .lean();

  if (!category) {
    throw new Error("Category not found.");
  }

  return category;
}

export async function updateCategory(
  categoryId: string,
  input: UpdateCategoryInput
) {
  validateUpdateCategory(input);

  if (!Types.ObjectId.isValid(categoryId)) {
    throw new Error("Invalid category ID.");
  }

  const categoryObjectId = new Types.ObjectId(categoryId);

  const category = await Category.findById(categoryObjectId);

  if (!category) {
    throw new Error("Category not found.");
  }

  if (input.parentCategory !== undefined) {
    await validateParentCategory(
      input.parentCategory,
      categoryObjectId
    );

    if (input.parentCategory) {
        category.parentCategory = new Types.ObjectId(
            input.parentCategory
        );
    } else {
    category.parentCategory = undefined;
    }
  }

  if (input.name !== undefined) {
    category.name = input.name.trim();
    category.slug = await generateUniqueSlug(
      input.name,
      categoryObjectId
    );
  }

  if (input.description !== undefined) {
    category.description = input.description.trim();
  }

  if (input.sortOrder !== undefined) {
    category.sortOrder = input.sortOrder;
  }

  if (input.isActive !== undefined) {
    category.isActive = input.isActive;
  }

  await category.save();

  return category;
}

export async function deleteCategory(categoryId: string) {
  if (!Types.ObjectId.isValid(categoryId)) {
    throw new Error("Invalid category ID.");
  }

  const category = await Category.findById(categoryId);

  if (!category) {
    throw new Error("Category not found.");
  }

  const [childCategory, associatedProduct] = await Promise.all([
    Category.exists({ parentCategory: category._id }),
    import("../products/product.model.js").then(({ default: Product }) =>
      Product.exists({ categoryId: category._id })
    ),
  ]);

  if (childCategory) {
    throw new Error(
      "Cannot delete a category that has child categories."
    );
  }

  if (associatedProduct) {
    throw new Error(
      "Cannot delete a category that has products. Deactivate it instead."
    );
  }

  await category.deleteOne();

  return { deleted: true };
}
