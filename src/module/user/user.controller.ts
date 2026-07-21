import { Request, Response, NextFunction } from 'express';
import {
  loginUser,
  createUser,
  updateCustomerProfile,
  updateEmployeeProfile,
  updateAddress,
  getProfile,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
  sendVerificationEmail,
  verifyEmail,
  getAddresses,
  deleteAddress,
  getAllUsers,
  toggleUserStatus,
} from './user.service';
import { AuthRequest } from '../../middleware/auth';

export const register = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { fullName, email, password, phone, role } = req.body;

    if (!fullName || !email || !password) {
      res.status(400).json({
        success: false,
        message: 'Full name, email, and password are required.',
      });
      return;
    }

    const user = await createUser(fullName, email, password, phone, role);

    res.status(201).json({
      success: true,
      message: 'User created successfully.',
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
      return;
    }

    const result = await loginUser(email, password);

    res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const getMyProfile = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const profile = await getProfile(userId);

    res.status(200).json({
      success: true,
      data: profile,
    });
  } catch (error) {
    next(error);
  }
};

export const updateMyProfile = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const { fullName, phone, avatar } = req.body;

    const user = await updateProfile(userId, { fullName, phone, avatar });

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      data: user,
    });
  } catch (error) {
    next(error);
  }
};


export const changeMyPassword = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      res.status(400).json({
        success: false,
        message: 'Old password and new password are required.',
      });
      return;
    }

    if (newPassword.length < 6) {
      res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long.',
      });
      return;
    }

    await changePassword(userId, { oldPassword, newPassword });

    res.status(200).json({
      success: true,
      message: 'Password changed successfully.',
    });
  } catch (error) {
    next(error);
  }
};

export const forgotMyPassword = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { email } = req.body;

    if (!email) {
      res.status(400).json({
        success: false,
        message: 'Email is required.',
      });
      return;
    }

    await forgotPassword({ email });

    // Always return success to not reveal if the email exists
    res.status(200).json({
      success: true,
      message: 'If the email is registered, a password reset PIN has been sent.',
    });
  } catch (error) {
    next(error);
  }
};

export const resetMyPassword = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { email, pin, newPassword } = req.body;

    if (!email || !pin || !newPassword) {
      res.status(400).json({
        success: false,
        message: 'Email, PIN, and new password are required.',
      });
      return;
    }

    if (newPassword.length < 6) {
      res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long.',
      });
      return;
    }

    if (pin.length !== 6 || !/^\d{6}$/.test(pin)) {
      res.status(400).json({
        success: false,
        message: 'PIN must be a 6-digit number.',
      });
      return;
    }

    await resetPassword({ email, pin, newPassword });

    res.status(200).json({
      success: true,
      message: 'Password has been reset successfully.',
    });
  } catch (error) {
    next(error);
  }
};


export const sendVerificationEmailHandler = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const user = await getProfile(userId);
    await sendVerificationEmail({ email: user.email });

    res.status(200).json({
      success: true,
      message: 'Verification PIN has been sent to your email.',
    });
  } catch (error) {
    next(error);
  }
};


export const verifyEmailHandler = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const { pin } = req.body;

    if (!pin) {
      res.status(400).json({
        success: false,
        message: 'PIN is required.',
      });
      return;
    }

    if (pin.length !== 6 || !/^\d{6}$/.test(pin)) {
      res.status(400).json({
        success: false,
        message: 'PIN must be a 6-digit number.',
      });
      return;
    }

    // Get user email from profile
    const profile = await getProfile(userId);
    await verifyEmail({ email: profile.email, pin });

    res.status(200).json({
      success: true,
      message: 'Email verified successfully.',
    });
  } catch (error) {
    next(error);
  }
};

export const updateCustomer = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const { dateOfBirth, gender } = req.body;

    const profile = await updateCustomerProfile(userId, { dateOfBirth, gender });

    res.status(200).json({
      success: true,
      message: 'Customer profile updated successfully.',
      data: profile,
    });
  } catch (error) {
    next(error);
  }
};

export const updateEmployee = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const { designation, salary, joiningDate, shift } = req.body;

    const profile = await updateEmployeeProfile(userId, {
      designation,
      salary,
      joiningDate,
      shift,
    });

    res.status(200).json({
      success: true,
      message: 'Employee profile updated successfully.',
      data: profile,
    });
  } catch (error) {
    next(error);
  }
};

export const updateUserAddress = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const { label, addressLine, city, postalCode, latitude, longitude, isDefault } = req.body;

    const address = await updateAddress(userId, {
      label,
      addressLine,
      city,
      postalCode,
      latitude,
      longitude,
      isDefault,
    });

    res.status(200).json({
      success: true,
      message: 'Address updated successfully.',
      data: address,
    });
  } catch (error) {
    next(error);
  }
};

export const getUserAddresses = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const addresses = await getAddresses(userId);

    res.status(200).json({
      success: true,
      data: addresses,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteUserAddress = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    const id = req.params.id as string;
    await deleteAddress(userId, id);

    res.status(200).json({
      success: true,
      message: 'Address deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

export const listUsers = async (
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const users = await getAllUsers();

    res.status(200).json({
      success: true,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};


export const toggleStatus = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const id = req.params.id as string;
    const { isActive } = req.body;

    if (typeof isActive !== 'boolean') {
      res.status(400).json({
        success: false,
        message: 'isActive (boolean) is required.',
      });
      return;
    }

    const result = await toggleUserStatus(id, isActive);

    res.status(200).json({
      success: true,
      message: `User ${result.isActive ? 'activated' : 'deactivated'} successfully.`,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};