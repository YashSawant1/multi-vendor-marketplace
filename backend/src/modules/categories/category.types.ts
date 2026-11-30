
export interface CategoryActor {
  userId: string;
}

export interface CreateCategoryInput {
  name: string;
  description?: string;
  parentCategory?: string | null;
  sortOrder?: number;
}

export interface UpdateCategoryInput {
  name?: string;
  description?: string;
  parentCategory?: string | null;
  sortOrder?: number;
  isActive?: boolean;
}
