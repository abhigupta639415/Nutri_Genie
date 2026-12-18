const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const emailService = require('../services/email.service');

// Generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d'
  });
};

// Generate a 6-digit numeric OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes
const OTP_RATE_LIMIT_MS = 60 * 1000;  // 60 seconds rate limit per email

// @desc    Register new user & dispatch OTP email
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res) => {
  try {
    const { name, email, password, age, gender, weight, height, goal, activityLevel, dietaryPreference } = req.body || {};

    const normalizedEmail = typeof email === 'string' ? email.toLowerCase().trim() : '';
    if (!normalizedEmail) {
      return res.status(400).json({ message: 'Please provide a valid email address' });
    }

    // Check if user exists (unique index also enforced at DB level via User schema)
    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    const otp = generateOTP();
    const now = new Date();
    const otpExpiry = new Date(now.getTime() + OTP_EXPIRY_MS);

    // Create user (unverified — no token is issued until they confirm their email)
    const user = await User.create({
      name,
      email: normalizedEmail,
      password,
      age,
      gender,
      weight,
      initialWeight: weight,
      height,
      goal,
      activityLevel,
      dietaryPreference,
      planStartDate: now,
      otp,
      otpExpiry,
      otpLastSentAt: now,
      verificationToken: otp,
      verificationTokenExpires: otpExpiry,
      isVerified: false
    });

    if (user) {
      // Send real OTP via Brevo REST API — never block or fail registration if email fails
      let emailResult;
      try {
        emailResult = await emailService.sendOTPEmail(user.email, user.name, otp);
      } catch (emailErr) {
        console.error(`[AUTH] Exception while sending initial OTP email to ${user.email}:`, emailErr);
        emailResult = {
          success: false,
          code: emailErr.code || 'EMAIL_DISPATCH_EXCEPTION',
          error: emailErr.message || 'Failed to send verification email.'
        };
      }

      if (!emailResult.success) {
        console.error(`[AUTH] Failed to deliver initial OTP email to ${user.email}:`, {
          code: emailResult.code,
          error: emailResult.error,
          details: emailResult.details
        });
      }

      return res.status(201).json({
        success: true,
        message: emailResult.success
          ? 'Registration successful. Please check your email for the 6-digit verification code.'
          : 'Account created, but we could not send the verification email. Please click Resend OTP to try again.',
        email: user.email,
        emailSent: Boolean(emailResult.success),
        emailError: emailResult.success ? null : (emailResult.error || 'Failed to deliver verification email.')
      });
    }

    return res.status(500).json({ message: 'Unable to create user account.' });
  } catch (error) {
    console.error('Error in register:', error);
    if (error.code === 11000) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    return res.status(500).json({ message: error.message || 'Internal server error during registration.' });
  }
};

// @desc    Send / Resend a 6-digit OTP with 60-second rate-limiting
// @route   POST /api/auth/send-otp
// @access  Public
const sendOtp = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Please provide an email address' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found with this email' });
    }

    if (user.isVerified) {
      return res.status(400).json({ success: false, message: 'Email is already verified' });
    }

    // Rate-limit: max 1 request per 60 seconds
    if (user.otpLastSentAt) {
      const elapsedMs = Date.now() - new Date(user.otpLastSentAt).getTime();
      if (elapsedMs < OTP_RATE_LIMIT_MS) {
        const waitSeconds = Math.ceil((OTP_RATE_LIMIT_MS - elapsedMs) / 1000);
        return res.status(429).json({
          success: false,
          message: `Please wait ${waitSeconds} seconds before requesting a new OTP.`,
          waitSeconds
        });
      }
    }

    const otp = generateOTP();
    const now = new Date();
    const otpExpiry = new Date(now.getTime() + OTP_EXPIRY_MS);

    // 1. Database Write: save OTP & expiry to MongoDB
    try {
      await User.findByIdAndUpdate(
        user._id,
        {
          $set: {
            otp,
            otpExpiry,
            otpLastSentAt: now,
            verificationToken: otp,
            verificationTokenExpires: otpExpiry
          }
        },
        { runValidators: false }
      );
      // Sync local in-memory user instance
      user.otp = otp;
      user.otpExpiry = otpExpiry;
      user.otpLastSentAt = now;
      user.verificationToken = otp;
      user.verificationTokenExpires = otpExpiry;
    } catch (dbError) {
      console.error('[AUTH send-otp] Database write failed when saving OTP:', dbError);
      return res.status(500).json({
        success: false,
        code: 'DATABASE_ERROR',
        message: `Database error storing OTP: ${dbError.message}`
      });
    }

    // 2. Email Dispatch: deliver OTP email via Brevo REST API (HTTPS)
    try {
      const emailResult = await emailService.sendOTPEmail(user.email, user.name, otp);

      if (!emailResult.success) {
        console.error(`[AUTH send-otp] Brevo delivery failed for ${user.email}:`, {
          code: emailResult.code,
          error: emailResult.error,
          details: emailResult.details
        });
        return res.status(500).json({
          success: false,
          code: emailResult.code || 'EMAIL_SEND_FAILED',
          message: emailResult.error || 'Failed to deliver OTP email via Brevo API.'
        });
      }
    } catch (emailDispatchError) {
      console.error(`[AUTH send-otp] Unexpected exception during email dispatch to ${user.email}:`, emailDispatchError);
      return res.status(500).json({
        success: false,
        code: emailDispatchError.code || 'EMAIL_DISPATCH_EXCEPTION',
        message: emailDispatchError.message || 'Failed to dispatch verification email.'
      });
    }

    console.log(`[AUTH send-otp] OTP successfully generated and emailed to ${user.email}`);
    res.json({
      success: true,
      message: 'A fresh 6-digit OTP has been sent to your email.'
    });
  } catch (error) {
    console.error('[AUTH send-otp] Global handler caught error:', error);
    res.status(500).json({
      success: false,
      code: error.code || 'INTERNAL_SERVER_ERROR',
      message: error.message || 'Internal server error occurred.'
    });
  }
};

// @desc    Verify 6-digit OTP and mark user as verified
// @route   POST /api/auth/verify-otp
// @access  Public
const verifyOtp = async (req, res) => {
  try {
    const { email, otp, verificationCode } = req.body || {};
    const submittedOtp = String(otp ?? verificationCode ?? '').trim();

    if (!email || typeof email !== 'string' || !submittedOtp) {
      return res.status(400).json({ message: 'Please provide both email and 6-digit OTP' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.isVerified) {
      return res.status(400).json({ message: 'Email is already verified' });
    }

    const storedOtp = user.otp ?? user.verificationToken;
    if (storedOtp === null || storedOtp === undefined || String(storedOtp).trim() === '') {
      return res.status(400).json({ message: 'No OTP request found. Please request a new OTP.' });
    }

    if (String(storedOtp).trim() !== submittedOtp) {
      return res.status(400).json({ message: 'Invalid OTP code. Please check your email and try again.' });
    }

    const expiry = user.otpExpiry || user.verificationTokenExpires;
    if (expiry && new Date(expiry).getTime() < Date.now()) {
      return res.status(400).json({ message: 'OTP has expired. Please request a new one.' });
    }

    // Mark as verified and clear OTP fields
    user.isVerified = true;
    user.otp = null;
    user.otpExpiry = null;
    user.otpLastSentAt = null;
    user.verificationToken = null;
    user.verificationTokenExpires = null;
    await user.save();

    return res.json({
      success: true,
      message: 'Email verified successfully',
      _id: user._id,
      name: user.name,
      email: user.email,
      token: generateToken(user._id)
    });
  } catch (error) {
    console.error('Error in verifyOtp:', error);
    return res.status(500).json({ message: error.message || 'Internal server error during OTP verification.' });
  }
};

// Backwards-compatible aliases
const verifyEmail = verifyOtp;
const resendVerificationCode = sendOtp;

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || typeof email !== 'string' || !password || typeof password !== 'string') {
      return res.status(400).json({ message: 'Please provide both email and password' });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Check for user
    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Block unverified accounts — send back enough info for the frontend
    // to route the user straight to the verify-email screen
    if (!user.isVerified) {
      return res.status(403).json({
        message: 'Please verify your email before logging in.',
        needsVerification: true,
        email: user.email
      });
    }

    return res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      token: generateToken(user._id)
    });
  } catch (error) {
    console.error('Error in login:', error);
    return res.status(500).json({ message: error.message || 'Internal server error during login.' });
  }
};

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.json(user);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      user.name = req.body.name || user.name;
      user.age = req.body.age || user.age;
      if (req.body.weight !== undefined) {
        if (!user.initialWeight) {
          user.initialWeight = user.weight || req.body.weight;
        }
        user.weight = req.body.weight;
      }
      user.height = req.body.height || user.height;
      user.goal = req.body.goal || user.goal;
      user.activityLevel = req.body.activityLevel || user.activityLevel;
      user.dietaryPreference = req.body.dietaryPreference || user.dietaryPreference;
      if (req.body.planDurationWeeks !== undefined) user.planDurationWeeks = req.body.planDurationWeeks;
      if (req.body.planDurationDays !== undefined) user.planDurationDays = req.body.planDurationDays;
      if (req.body.durationUnit !== undefined) user.durationUnit = req.body.durationUnit;
      if (req.body.foodPreferences !== undefined) user.foodPreferences = req.body.foodPreferences;
      if (req.body.allergies !== undefined) user.allergies = req.body.allergies;
      if (req.body.mealsPerDay !== undefined) user.mealsPerDay = req.body.mealsPerDay;
      if (req.body.planStartDate !== undefined) user.planStartDate = req.body.planStartDate;

      const updatedUser = await user.save();
      res.json(updatedUser);
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const RESET_RATE_LIMIT_MS = 60 * 1000; // 60 seconds

// @desc    Initiate password reset (dispatches secure reset link via email)
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Please provide an email address' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    // Generic response message to prevent email enumeration / account snooping
    const genericResponse = {
      success: true,
      message: 'If this email exists, a reset link has been sent.'
    };

    // If no user exists with this email, return success without revealing anything
    if (!user) {
      return res.status(200).json(genericResponse);
    }

    // Rate-limit: max 1 request per 60 seconds per account
    if (user.resetPasswordLastRequestedAt) {
      const elapsedMs = Date.now() - new Date(user.resetPasswordLastRequestedAt).getTime();
      if (elapsedMs < RESET_RATE_LIMIT_MS) {
        const waitSeconds = Math.ceil((RESET_RATE_LIMIT_MS - elapsedMs) / 1000);
        return res.status(429).json({
          success: false,
          message: `Please wait ${waitSeconds} seconds before requesting a new password reset link.`,
          waitSeconds
        });
      }
    }

    // Generate cryptographically secure 32-byte token
    const rawToken = crypto.randomBytes(32).toString('hex');

    // Hash the token with SHA-256 for secure database storage
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    const resetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour expiry
    const now = new Date();

    // Persist token and timestamps to user document
    await User.findByIdAndUpdate(
      user._id,
      {
        $set: {
          resetPasswordToken: hashedToken,
          resetPasswordExpires: resetExpires,
          resetPasswordLastRequestedAt: now
        }
      },
      { runValidators: false }
    );

    // Build the frontend reset password URL
    const frontendBaseUrl = (
      process.env.FRONTEND_URL ||
      process.env.CLIENT_URL ||
      req.headers.origin ||
      'https://frontend-blush-nine-11.vercel.app'
    ).trim().replace(/\/+$/, '');

    const resetUrl = `${frontendBaseUrl}/reset-password?token=${rawToken}`;

    // Send the password reset email via Brevo
    try {
      const emailResult = await emailService.sendPasswordResetEmail(user.email, user.name, resetUrl);
      if (!emailResult.success) {
        console.error(`[AUTH forgot-password] Brevo delivery failure for ${user.email}:`, {
          code: emailResult.code,
          error: emailResult.error
        });
      }
    } catch (emailErr) {
      console.error(`[AUTH forgot-password] Exception sending reset email to ${user.email}:`, emailErr);
    }

    return res.status(200).json(genericResponse);
  } catch (error) {
    console.error('[AUTH forgot-password] Global handler caught error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error occurred while processing password reset request.'
    });
  }
};

// @desc    Validate token and reset password
// @route   POST /api/auth/reset-password
// @access  Public
const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || typeof token !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Password reset token is required.'
      });
    }

    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.'
      });
    }

    // Hash incoming raw token with SHA-256 to compare against database
    const hashedToken = crypto.createHash('sha256').update(token.trim()).digest('hex');

    // Find user with matching, non-expired token
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() }
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Password reset token is invalid or has expired. Please request a new link.'
      });
    }

    // Hash the new password using bcrypt (matching existing User model genSalt(10))
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update password and invalidate the token immediately (single-use)
    await User.findByIdAndUpdate(
      user._id,
      {
        $set: {
          password: hashedPassword,
          resetPasswordToken: null,
          resetPasswordExpires: null
        }
      },
      { runValidators: false }
    );

    console.log(`[AUTH reset-password] Password reset successful for user: ${user.email}`);

    return res.status(200).json({
      success: true,
      message: 'Your password has been reset successfully! You can now log in with your new password.'
    });
  } catch (error) {
    console.error('[AUTH reset-password] Global handler caught error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error occurred while resetting password.'
    });
  }
};

// @desc    Send a diagnostic test email via Brevo (protected by x-admin-key)
// @route   POST /api/auth/test-email
// @access  Admin Key
const testEmail = async (req, res) => {
  try {
    const configuredAdminKey = process.env.ADMIN_KEY;
    if (!configuredAdminKey) {
      return res.status(503).json({
        success: false,
        message: 'ADMIN_KEY environment variable is not configured on the server.'
      });
    }

    const providedKey = req.headers['x-admin-key'];
    if (!providedKey || typeof providedKey !== 'string') {
      return res.status(401).json({
        success: false,
        message: 'Missing x-admin-key header.'
      });
    }

    const expectedBuf = Buffer.from(configuredAdminKey);
    const providedBuf = Buffer.from(providedKey);
    if (
      expectedBuf.length !== providedBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, providedBuf)
    ) {
      return res.status(401).json({
        success: false,
        message: 'Invalid x-admin-key header.'
      });
    }

    const { to, email } = req.body || {};
    const targetEmail = String(to || email || '').trim();
    if (!targetEmail || !/^\S+@\S+\.\S+$/.test(targetEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid recipient email in body field "to" or "email".'
      });
    }

    const subject = 'NutriGenie Brevo Test Email';
    const text = `This is a diagnostic test email from NutriGenie sent at ${new Date().toISOString()}.`;
    const html = `<p>This is a diagnostic test email from <strong>NutriGenie</strong>.</p><p>Sent at: ${new Date().toISOString()}</p>`;

    const result = await emailService.sendEmail(targetEmail, subject, text, html);
    return res.status(result.success ? 200 : 500).json({
      to: targetEmail,
      ...result
    });
  } catch (error) {
    console.error('[AUTH test-email] Error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Internal server error while sending test email.'
    });
  }
};

module.exports = {
  register,
  login,
  getProfile,
  updateProfile,
  sendOtp,
  verifyOtp,
  verifyEmail,
  resendVerificationCode,
  forgotPassword,
  resetPassword,
  testEmail
};