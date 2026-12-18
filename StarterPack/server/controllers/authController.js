import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';

const formatUserResponse = (user, includeToken = false) => {
  const payload = {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone || '',
    city: user.city || 'Mumbai',
    isActive: user.isActive,
    createdAt: user.createdAt
  };
  if (includeToken) {
    payload.token = generateToken(user._id, user.role);
  }
  return payload;
};

// @desc    Register new customer
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, phone, city } = req.body;

    if (!name || !email || !password) {
      res.status(400);
      throw new Error('Name, email, and password are required');
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const userExists = await User.findOne({ email: normalizedEmail });

    if (userExists) {
      res.status(400);
      throw new Error('An account with this email already exists');
    }

    // Security: Always assign 'customer' role on public registration
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
      role: 'customer',
      phone: phone ? String(phone).trim() : '',
      city: city ? String(city).trim() : 'Mumbai'
    });

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: formatUserResponse(user, true)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400);
      throw new Error('Please provide email and password');
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      res.status(401);
      throw new Error('Invalid email or password');
    }

    if (user.isActive === false) {
      res.status(403);
      throw new Error('This account has been deactivated');
    }

    res.json({
      success: true,
      message: 'Login successful',
      data: formatUserResponse(user, true)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
export const getUserProfile = async (req, res, next) => {
  try {
    res.json({
      success: true,
      message: 'Profile retrieved successfully',
      data: formatUserResponse(req.user, false)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update current user profile & password
// @route   PUT /api/auth/profile
// @access  Private
export const updateUserProfile = async (req, res, next) => {
  try {
    const { name, phone, city, currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');

    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    if (name !== undefined) user.name = String(name).trim();
    if (phone !== undefined) user.phone = String(phone).trim();
    if (city !== undefined) user.city = String(city).trim();

    if (newPassword) {
      if (!currentPassword) {
        res.status(400);
        throw new Error('Current password is required to set a new password');
      }
      const isMatch = await user.comparePassword(currentPassword);
      if (!isMatch) {
        res.status(400);
        throw new Error('Current password is incorrect');
      }
      if (String(newPassword).length < 6) {
        res.status(400);
        throw new Error('New password must be at least 6 characters');
      }
      user.password = newPassword;
    }

    const updatedUser = await user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: formatUserResponse(updatedUser, false)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private / Public
export const logoutUser = async (req, res) => {
  res.json({
    success: true,
    message: 'Logged out successfully'
  });
};
