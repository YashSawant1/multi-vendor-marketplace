
import type { MediaVisibility } from "./media.model.js";

export interface MediaActor {
  userId: string;
  role: "USER" | "SELLER" | "ADMIN";
}

export interface CreateMediaUploadInput {
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  visibility: MediaVisibility;
}

export interface MediaUploadResult {
  mediaId: string;
  uploadUrl: string;
  method: "PUT";
  headers: {
    "Content-Type": string;
  };
  expiresIn: number;
}

export interface MediaAccessResult {
  url: string;
  expiresIn: number | null;
}
