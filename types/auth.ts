// File: /types/auth.ts

export interface User {
  id: string | number;
  name: string;
  full_name?: string;
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  username?: string;
  email: string;
  email_verified?: boolean;
  phone_verified?: boolean;
  avatar?: string;
  phone?: string;
  role?: string;
  roles?: (string | { id?: string | number; name: string })[];
  groups?: (string | { id?: string | number; name: string })[];
  permissions?: (string | { id?: string | number; name?: string; codename?: string })[];
  is_staff?: boolean;
  is_superuser?: boolean;
  is_superadmin?: boolean;
  joinedAt?: string;
}

export interface UserEntity {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  role?: string;
  joinedAt: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  confirm_password: string;
  first_name: string;
  middle_name?: string;
  last_name?: string;
  phone: string;
}

/** The `data` object `POST /api/v1/auth/register/` nests its result in. */
export interface RegisterResponseData {
  id: number;
  user_id: number;
  email: string;
  first_name: string;
  last_name: string;
  middle_name: string;
  phone: string;
  customer_type: string;
  created_at: string;
  /** JWT refresh token, the same session the equivalent login call would start. */
  refresh: string;
  /** JWT access token. */
  access: string;
}

export interface RegisterResponse {
  message: string;
  data: RegisterResponseData;
}

export interface LoginPayload {
  credential?: string;
  email?: string;
  password?: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export interface TokenRefreshPayload {
  refreshToken: string;
}

export interface TokenRefreshResponse {
  accessToken: string;
  refreshToken?: string;
}

export interface UserProfileResponse {
  id: string | number;
  user_id?: string | number;
  username?: string;
  full_name?: string;
  first_name?: string | null;
  middle_name?: string | null;
  last_name?: string | null;
  name?: string;
  email: string | null;
  email_verified?: boolean;
  phone_verified?: boolean;
  avatar?: string;
  phone?: string;
  role?: string;
  roles?: (string | { id?: string | number; name: string })[];
  groups?: (string | { id?: string | number; name: string })[];
  permissions?: (string | { id?: string | number; name?: string; codename?: string })[];
  is_staff?: boolean;
  is_staff_user?: boolean;
  is_superuser?: boolean;
  is_superadmin?: boolean;
  created_at?: string;
  date_joined?: string;
  joinedAt?: string;
}

export interface PasswordResetRequestPayload {
  email: string;
}

export interface PasswordResetConfirmPayload {
  uid: string;
  token: string;
  new_password: string;
  confirm_new_password: string;
}
