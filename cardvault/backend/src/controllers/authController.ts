import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../utils/prisma.js';
import { ApiError } from '../middlewares/errorHandler.js';
import { logActivity, createNotification } from '../utils/helpers.js';

const JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'your_jwt_access_secret_should_be_long_and_secure_12345!';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'your_jwt_refresh_secret_should_be_even_longer_and_secure_67890!';
const NODE_ENV = process.env.NODE_ENV || 'development';

// In-memory token store for reset password tokens (for simulation)
const resetTokens = new Map<string, { email: string; expires: number }>();

const getCookieOptions = (maxAge: number) => ({
  httpOnly: true,
  secure: NODE_ENV === 'production',
  sameSite: 'lax' as const,
  maxAge,
});

export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, email, password, role, phone, address } = req.body;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      throw new ApiError(400, 'User with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: role || 'CARDHOLDER',
        kycStatus: role === 'CARDHOLDER' ? 'PENDING' : 'VERIFIED',
        phone,
        address,
      },
    });

    await logActivity(user.id, 'REGISTER', 'User account registered');
    await createNotification(user.id, `Welcome to CardVault, ${user.name}! Your account is now ready.`);

    return res.status(201).json({
      success: true,
      message: 'Registration successful',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        kycStatus: user.kycStatus,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new ApiError(401, 'Invalid email or password.');
    }

    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) {
      throw new ApiError(401, 'Invalid email or password.');
    }

    const payload = { id: user.id, email: user.email, role: user.role, name: user.name };
    const accessToken = jwt.sign(payload, JWT_ACCESS_SECRET, { expiresIn: '15m' });
    const refreshToken = jwt.sign(payload, JWT_REFRESH_SECRET, { expiresIn: '7d' });

    res.cookie('accessToken', accessToken, getCookieOptions(15 * 60 * 1000));
    res.cookie('refreshToken', refreshToken, getCookieOptions(7 * 24 * 60 * 60 * 1000));

    await logActivity(user.id, 'LOGIN', 'User logged in successfully');

    return res.json({
      success: true,
      message: 'Login successful',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        kycStatus: user.kycStatus,
        phone: user.phone,
        address: user.address,
      },
      accessToken,
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.clearCookie('accessToken', getCookieOptions(0));
    res.clearCookie('refreshToken', getCookieOptions(0));
    return res.json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const refresh = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) {
      throw new ApiError(401, 'Refresh token missing.');
    }

    const decoded = jwt.verify(token, JWT_REFRESH_SECRET) as {
      id: string;
      email: string;
      role: string;
      name: string;
    };

    const user = await prisma.user.findUnique({ where: { id: decoded.id } });
    if (!user) {
      throw new ApiError(401, 'User associated with token not found.');
    }

    const payload = { id: user.id, email: user.email, role: user.role, name: user.name };
    const accessToken = jwt.sign(payload, JWT_ACCESS_SECRET, { expiresIn: '15m' });
    const refreshToken = jwt.sign(payload, JWT_REFRESH_SECRET, { expiresIn: '7d' });

    res.cookie('accessToken', accessToken, getCookieOptions(15 * 60 * 1000));
    res.cookie('refreshToken', refreshToken, getCookieOptions(7 * 24 * 60 * 60 * 1000));

    return res.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        kycStatus: user.kycStatus,
      },
      accessToken,
    });
  } catch (error) {
    next(new ApiError(401, 'Invalid refresh token. Please log in again.'));
  }
};

export const forgotPassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    
    if (!user) {
      // Return 200 to prevent user enumeration, but in logs note it
      console.log(`Password reset requested for non-existent email: ${email}`);
      return res.json({
        success: true,
        message: 'If the email exists, a password reset link has been generated.',
      });
    }

    // Generate simulated token
    const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    const expires = Date.now() + 30 * 60 * 1000; // 30 mins
    resetTokens.set(token, { email, expires });

    console.log(`\n==================================================`);
    console.log(`PASSWORD RESET SIMULATION FOR: ${email}`);
    console.log(`RESET TOKEN: ${token}`);
    console.log(`RESET API ENDPOINT: POST /api/auth/reset-password`);
    console.log(`PAYLOAD: { "token": "${token}", "newPassword": "YourNewPassword" }`);
    console.log(`==================================================\n`);

    return res.json({
      success: true,
      message: 'If the email exists, a password reset link has been generated. Check server console for token.',
      // Returning token in response for quick sandbox testing convenience
      testToken: token,
    });
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { token, newPassword } = req.body;
    
    const record = resetTokens.get(token);
    if (!record || record.expires < Date.now()) {
      throw new ApiError(400, 'Invalid or expired password reset token.');
    }

    const user = await prisma.user.findUnique({ where: { email: record.email } });
    if (!user) {
      throw new ApiError(404, 'User no longer exists.');
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    resetTokens.delete(token);

    await logActivity(user.id, 'RESET_PASSWORD', 'Password reset completed');
    await createNotification(user.id, 'Your password was reset successfully. If this was not you, please contact support immediately.');

    return res.json({
      success: true,
      message: 'Password has been reset successfully.',
    });
  } catch (error) {
    next(error);
  }
};
