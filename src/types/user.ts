export interface LoginResponse {
  token: string;
  user: {
    id: string;
    email: string;
    fullName: string | null;
    role: string;
    phone: string | null;
  };
}

export interface CreateUserResponse {
  id: string;
  email: string;
  fullName: string | null;
  role: string;
  phone: string | null;
}

export interface UserProfileResponse {
  id: string;
  fullName: string | null;
  email: string;
  phone: string | null;
  avatar: string | null;
  role: string;
  emailVerified: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  customerProfile: CustomerProfileData | null;
  employeeProfile: EmployeeProfileData | null;
  addresses: AddressResponse[];
}

export interface CustomerProfileData {
  dateOfBirth: string | null;
  gender: string | null;
  loyaltyPoints: number;
}

export interface EmployeeProfileData {
  designation: string | null;
  salary: number | null;
  joiningDate: string | null;
  shift: string | null;
}

export interface CustomerProfileResponse {
  id: string;
  userId: string;
  dateOfBirth: string | null;
  gender: string | null;
  loyaltyPoints: number;
}

export interface EmployeeProfileResponse {
  id: string;
  userId: string;
  designation: string | null;
  salary: number | null;
  joiningDate: string | null;
  shift: string | null;
}

export interface UpdateCustomerProfileParams {
  dateOfBirth?: string;
  gender?: string;
}

export interface UpdateEmployeeProfileParams {
  designation?: string;
  salary?: number;
  joiningDate?: string;
  shift?: string;
}

export interface UpdateAddressParams {
  label?: string;
  addressLine?: string;
  city?: string;
  postalCode?: string;
  latitude?: number;
  longitude?: number;
  isDefault?: boolean;
}

export interface AddressResponse {
  id: string;
  userId: string;
  label: string | null;
  addressLine: string | null;
  city: string | null;
  postalCode: string | null;
  latitude: number | null;
  longitude: number | null;
  isDefault: boolean;
}

export interface UpdateProfileParams {
  fullName?: string;
  phone?: string;
  avatar?: string;
}

export interface ChangePasswordParams {
  oldPassword: string;
  newPassword: string;
}

export interface ForgotPasswordParams {
  email: string;
}

export interface ResetPasswordParams {
  email: string;
  pin: string;
  newPassword: string;
}

export interface VerifyEmailParams {
  email: string;
  pin: string;
}

export interface UserListItem {
  id: string;
  fullName: string | null;
  email: string;
  phone: string | null;
  role: string;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: string;
}