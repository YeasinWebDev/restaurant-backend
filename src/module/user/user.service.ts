import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import prisma from '../../config/prisma';
import redis from '../../config/redis';
import { sendEmail } from '../../config/email';
import { ApiError } from '../../middleware/errorHandler';
import {
  LoginResponse,
  CreateUserResponse,
  UserProfileResponse,
  CustomerProfileResponse,
  EmployeeProfileResponse,
  AddressResponse,
  UpdateCustomerProfileParams,
  UpdateEmployeeProfileParams,
  UpdateAddressParams,
  UpdateProfileParams,
  ChangePasswordParams,
  ForgotPasswordParams,
  ResetPasswordParams,
  VerifyEmailParams,
  UserListItem,
} from '../../types/user';

const mapAddress = (a: any): AddressResponse => ({
  id: a.id,
  userId: a.userId,
  label: a.label,
  addressLine: a.addressLine,
  city: a.city,
  postalCode: a.postalCode,
  latitude: a.latitude ? Number(a.latitude) : null,
  longitude: a.longitude ? Number(a.longitude) : null,
  isDefault: a.isDefault,
});

const sendVerificationPin = async (email: string): Promise<void> => {
  const pin = crypto.randomInt(100000, 999999).toString();

  const redisKey = `verify_email:${email}`;
  await redis.setex(redisKey, 600, pin);

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
      <h2 style="color: #333;">Verify Your Email Address</h2>
      <p>Thank you for registering! Use the following 6-digit PIN to verify your email:</p>
      <div style="text-align: center; margin: 24px 0;">
        <span style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #27ae60;">
          ${pin}
        </span>
      </div>
      <p>This PIN is valid for <strong>10 minutes</strong>.</p>
      <p>If you did not create an account, please ignore this email.</p>
      <hr style="border: none; border-top: 1px solid #eee;" />
      <p style="color: #999; font-size: 12px;">Restaurant App - Email Verification</p>
    </div>
  `;

  await sendEmail(email, 'Verify Your Email - Restaurant App', html);
};

export const createUser = async (
  fullName: string,
  email: string,
  password: string,
  phone?: string,
  role?: string,
): Promise<CreateUserResponse> => {
  const existingUser = await prisma.user.findUnique({ where: { email } });

  if (existingUser) {
    throw new ApiError(409, 'A user with this email already exists.');
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      fullName,
      email,
      password: hashedPassword,
      phone: phone || null,
      role: (role as any) || 'CUSTOMER',
    },
  });

  // Send verification PIN on registration
  try {
    await sendVerificationPin(email);
  } catch {
    // Non-blocking: don't fail registration if email sending fails
  }

  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    phone: user.phone,
  };
};

export const loginUser = async (
  email: string,
  password: string,
): Promise<LoginResponse> => {
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Contact support.');
  }

  const isPasswordValid = await bcrypt.compare(password, user.password ?? '');
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const secret = process.env.JWT_SECRET;
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';

  if (!secret) {
    throw new ApiError(500, 'JWT secret is not configured.');
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    secret,
    { expiresIn: expiresIn as any },
  );

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      phone: user.phone,
    },
  };
};

export const getProfile = async (userId: string): Promise<UserProfileResponse> => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      customerProfile: true,
      employeeProfile: true,
      addresses: true,
    },
  });

  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    avatar: user.avatar,
    role: user.role,
    emailVerified: user.emailVerified,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
    customerProfile: user.customerProfile
      ? {
          dateOfBirth: user.customerProfile.dateOfBirth
            ? user.customerProfile.dateOfBirth.toISOString()
            : null,
          gender: user.customerProfile.gender,
          loyaltyPoints: user.customerProfile.loyaltyPoints,
        }
      : null,
    employeeProfile: user.employeeProfile
      ? {
          designation: user.employeeProfile.designation,
          salary: user.employeeProfile.salary
            ? Number(user.employeeProfile.salary)
            : null,
          joiningDate: user.employeeProfile.joiningDate
            ? user.employeeProfile.joiningDate.toISOString()
            : null,
          shift: user.employeeProfile.shift,
        }
      : null,
    addresses: (user.addresses || []).map(mapAddress),
  };
};

export const updateProfile = async (
  userId: string,
  params: UpdateProfileParams,
): Promise<CreateUserResponse> => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(params.fullName !== undefined && { fullName: params.fullName }),
      ...(params.phone !== undefined && { phone: params.phone }),
      ...(params.avatar !== undefined && { avatar: params.avatar }),
    },
  });

  return {
    id: updated.id,
    email: updated.email,
    fullName: updated.fullName,
    role: updated.role,
    phone: updated.phone,
  };
};

export const changePassword = async (
  userId: string,
  params: ChangePasswordParams,
): Promise<void> => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  // Verify old password
  const isOldValid = await bcrypt.compare(params.oldPassword, user.password ?? '');
  if (!isOldValid) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  // Hash and update new password
  const hashedNewPassword = await bcrypt.hash(params.newPassword, 10);
  await prisma.user.update({
    where: { id: userId },
    data: { password: hashedNewPassword },
  });
};


export const forgotPassword = async (params: ForgotPasswordParams): Promise<void> => {
  const { email } = params;

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    // Don't reveal if the email exists or not for security
    return;
  }

  // Generate a 6-digit PIN
  const pin = crypto.randomInt(100000, 999999).toString();

  // Store PIN in Redis with 10-minute TTL
  const redisKey = `reset_pin:${email}`;
  await redis.setex(redisKey, 600, pin);

  // Send PIN via email
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
      <h2 style="color: #333;">Password Reset Request</h2>
      <p>You requested to reset your password. Use the following 6-digit PIN to proceed:</p>
      <div style="text-align: center; margin: 24px 0;">
        <span style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #e67e22;">
          ${pin}
        </span>
      </div>
      <p>This PIN is valid for <strong>10 minutes</strong>.</p>
      <p>If you did not request this, please ignore this email.</p>
      <hr style="border: none; border-top: 1px solid #eee;" />
      <p style="color: #999; font-size: 12px;">Restaurant App - Secure Password Reset</p>
    </div>
  `;

  await sendEmail(email, 'Your Password Reset PIN', html);
};


export const resetPassword = async (params: ResetPasswordParams): Promise<void> => {
  const { email, pin, newPassword } = params;

  // Verify PIN from Redis
  const redisKey = `reset_pin:${email}`;
  const storedPin = await redis.get(redisKey);

  if (!storedPin) {
    throw new ApiError(400, 'PIN has expired or is invalid. Please request a new one.');
  }

  if (storedPin !== pin) {
    throw new ApiError(400, 'Incorrect PIN. Please try again.');
  }

  // Find user
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  // Hash and update new password
  const hashedNewPassword = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({
    where: { email },
    data: { password: hashedNewPassword },
  });

  // Delete PIN from Redis after successful reset
  await redis.del(redisKey);
};

export const sendVerificationEmail = async (params: ForgotPasswordParams): Promise<void> => {
  const { email } = params;

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (user.emailVerified) {
    throw new ApiError(400, 'Email is already verified.');
  }

  const pin = crypto.randomInt(100000, 999999).toString();

  const redisKey = `verify_email:${email}`;
  await redis.setex(redisKey, 600, pin);

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
      <h2 style="color: #333;">Verify Your Email Address</h2>
      <p>Use the following 6-digit PIN to verify your email:</p>
      <div style="text-align: center; margin: 24px 0;">
        <span style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #27ae60;">
          ${pin}
        </span>
      </div>
      <p>This PIN is valid for <strong>10 minutes</strong>.</p>
      <hr style="border: none; border-top: 1px solid #eee;" />
      <p style="color: #999; font-size: 12px;">Restaurant App - Email Verification</p>
    </div>
  `;

  await sendEmail(email, 'Verify Your Email - Restaurant App', html);
};


export const verifyEmail = async (params: VerifyEmailParams): Promise<void> => {
  const { email, pin } = params;

  const redisKey = `verify_email:${email}`;
  const storedPin = await redis.get(redisKey);

  if (!storedPin) {
    throw new ApiError(400, 'PIN has expired or is invalid. Please request a new one.');
  }

  if (storedPin !== pin) {
    throw new ApiError(400, 'Incorrect PIN. Please try again.');
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (user.emailVerified) {
    await redis.del(redisKey);
    throw new ApiError(400, 'Email is already verified.');
  }

  await prisma.user.update({
    where: { email },
    data: { emailVerified: true },
  });

  // Delete PIN from Redis after successful verification
  await redis.del(redisKey);
};

export const updateCustomerProfile = async (
  userId: string,
  params: UpdateCustomerProfileParams,
): Promise<CustomerProfileResponse> => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const profile = await prisma.customerProfile.upsert({
    where: { userId },
    update: {
      ...(params.dateOfBirth !== undefined && {
        dateOfBirth: params.dateOfBirth ? new Date(params.dateOfBirth) : null,
      }),
      ...(params.gender !== undefined && { gender: params.gender }),
    },
    create: {
      userId,
      dateOfBirth: params.dateOfBirth ? new Date(params.dateOfBirth) : null,
      gender: params.gender || null,
    },
  });

  return {
    id: profile.id,
    userId: profile.userId,
    dateOfBirth: profile.dateOfBirth ? profile.dateOfBirth.toISOString() : null,
    gender: profile.gender,
    loyaltyPoints: profile.loyaltyPoints,
  };
};

export const updateEmployeeProfile = async (
  userId: string,
  params: UpdateEmployeeProfileParams,
): Promise<EmployeeProfileResponse> => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const profile = await prisma.employeeProfile.upsert({
    where: { userId },
    update: {
      ...(params.designation !== undefined && { designation: params.designation }),
      ...(params.salary !== undefined && { salary: params.salary }),
      ...(params.joiningDate !== undefined && {
        joiningDate: params.joiningDate ? new Date(params.joiningDate) : null,
      }),
      ...(params.shift !== undefined && { shift: params.shift }),
    },
    create: {
      userId,
      designation: params.designation || null,
      salary: params.salary || undefined,
      joiningDate: params.joiningDate ? new Date(params.joiningDate) : null,
      shift: params.shift || null,
    },
  });

  return {
    id: profile.id,
    userId: profile.userId,
    designation: profile.designation,
    salary: profile.salary ? Number(profile.salary) : null,
    joiningDate: profile.joiningDate ? profile.joiningDate.toISOString() : null,
    shift: profile.shift,
  };
};

export const updateAddress = async (
  userId: string,
  params: UpdateAddressParams,
): Promise<AddressResponse> => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const existingAddress = await prisma.address.findFirst({
    where: { userId },
  });

  let address;
  if (existingAddress) {
    address = await prisma.address.update({
      where: { id: existingAddress.id },
      data: {
        ...(params.label !== undefined && { label: params.label }),
        ...(params.addressLine !== undefined && { addressLine: params.addressLine }),
        ...(params.city !== undefined && { city: params.city }),
        ...(params.postalCode !== undefined && { postalCode: params.postalCode }),
        ...(params.latitude !== undefined && { latitude: params.latitude }),
        ...(params.longitude !== undefined && { longitude: params.longitude }),
        ...(params.isDefault !== undefined && { isDefault: params.isDefault }),
      },
    });
  } else {
    address = await prisma.address.create({
      data: {
        userId,
        label: params.label || null,
        addressLine: params.addressLine || null,
        city: params.city || null,
        postalCode: params.postalCode || null,
        latitude: params.latitude || undefined,
        longitude: params.longitude || undefined,
        isDefault: params.isDefault || false,
      },
    });
  }

  return mapAddress(address);
};

export const getAddresses = async (userId: string): Promise<AddressResponse[]> => {
  const addresses = await prisma.address.findMany({
    where: { userId },
    orderBy: { label: 'asc' },
  });

  return addresses.map(mapAddress);
};

export const deleteAddress = async (userId: string, addressId: string): Promise<void> => {
  const address = await prisma.address.findFirst({
    where: { id: addressId, userId },
  });

  if (!address) {
    throw new ApiError(404, 'Address not found.');
  }

  await prisma.address.delete({ where: { id: addressId } });
};

export const getAllUsers = async (): Promise<UserListItem[]> => {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      emailVerified: true,
      createdAt: true,
    },
  });

  return users.map((u) => ({
    ...u,
    createdAt: u.createdAt.toISOString(),
  }));
};

export const toggleUserStatus = async (
  targetUserId: string,
  isActive: boolean,
): Promise<{ id: string; isActive: boolean }> => {
  const user = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const updated = await prisma.user.update({
    where: { id: targetUserId },
    data: { isActive },
    select: { id: true, isActive: true },
  });

  return updated;
};