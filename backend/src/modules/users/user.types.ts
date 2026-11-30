
export interface UpdateUserProfileInput {
  name?: string;
  phone?: string;
  profileImage?: string | null;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}
