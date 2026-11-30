
export type AuthRole = "USER" | "SELLER" | "ADMIN";

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthTokenPayload {
  sub: string;
  role: AuthRole;
  type: "access" | "refresh";
  jti?: string;
}

export interface AuthenticatedUser {
  userId: string;
  role: AuthRole;
  sellerId?: string;
}

export interface AuthResult {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    name: string;
    email?: string;
    phone?: string;
    role: AuthRole;
  };
}
