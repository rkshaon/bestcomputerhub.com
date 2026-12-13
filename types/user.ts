// File: /types/user.ts

export interface UserGroup {
  id: number;
  name: string;
}

export interface UserItem {
  id: number;
  full_name?: string;
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  email: string;
  phone?: string | null;
  /** True when `phone` has been verified by an SMS code. */
  phone_verified?: boolean;
  username: string;
  groups?: (UserGroup | number)[];
  permissions?: string[];
  is_superuser?: boolean;
}

export interface PaginatedUsers {
  count: number;
  next: string | null;
  previous: string | null;
  results: UserItem[];
}

export interface CreateUserPayload {
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  email: string;
  phone?: string;
  username: string;
  password: string;
  confirm_password: string;
  groups: number[];
}

export interface UpdateUserPayload {
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  email?: string;
  phone?: string | null;
  username?: string;
  password?: string;
  confirm_password?: string;
  groups?: number[];
}

export interface UpdateSelfProfilePayload {
  first_name?: string | null;
  middle_name?: string | null;
  last_name?: string | null;
  username?: string;
  /** Accepted by the backend only while the account has none; never a change. */
  email?: string;
  phone?: string;
}

export interface ChangePasswordPayload {
  old_password: string;
  new_password: string;
  confirm_new_password: string;
}

export interface ChangeUserPasswordPayload {
  password: string;
  confirm_password: string;
}

export interface ChangeUsernamePayload {
  username: string;
}

export interface ChangeEmailPayload {
  email: string;
}
