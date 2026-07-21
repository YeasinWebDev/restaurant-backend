import { Router } from 'express';
import {
  register,
  login,
  getMyProfile,
  updateMyProfile,
  changeMyPassword,
  forgotMyPassword,
  resetMyPassword,
  sendVerificationEmailHandler,
  verifyEmailHandler,
  updateCustomer,
  updateEmployee,
  updateUserAddress,
  getUserAddresses,
  deleteUserAddress,
  listUsers,
  toggleStatus,
} from './user.controller';
import auth from '../../middleware/auth';

const userRoutes = Router();

userRoutes.post('/register', register);
userRoutes.post('/login', login);

userRoutes.post('/forgot-password', forgotMyPassword);
userRoutes.post('/reset-password', resetMyPassword);

userRoutes.get('/profile', auth(["ADMIN","CUSTOMER","EMPLOYEE"]), getMyProfile);
userRoutes.put('/profile', auth(["ADMIN","CUSTOMER","EMPLOYEE"]), updateMyProfile);
userRoutes.put('/change-password', auth(["ADMIN","CUSTOMER","EMPLOYEE"]), changeMyPassword);

userRoutes.post('/send-verification-email', auth(["ADMIN","CUSTOMER","EMPLOYEE"]), sendVerificationEmailHandler);
userRoutes.post('/verify-email', auth(["ADMIN","CUSTOMER","EMPLOYEE"]), verifyEmailHandler);

userRoutes.put('/profile/customer', auth(["ADMIN","CUSTOMER","EMPLOYEE"]), updateCustomer);
userRoutes.put('/profile/employee', auth(["ADMIN","CUSTOMER","EMPLOYEE"]), updateEmployee);
userRoutes.put('/address', auth(["ADMIN","CUSTOMER","EMPLOYEE"]), updateUserAddress);
userRoutes.get('/addresses', auth(["ADMIN","CUSTOMER","EMPLOYEE"]), getUserAddresses);
userRoutes.delete('/address/:id', auth(["ADMIN","CUSTOMER","EMPLOYEE"]), deleteUserAddress);

userRoutes.get('/admin/users', auth(["ADMIN"]), listUsers);
userRoutes.put('/admin/users/:id/status', auth(["ADMIN"]), toggleStatus);

export default userRoutes;
