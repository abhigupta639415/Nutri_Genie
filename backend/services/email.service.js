const axios = require('axios');
const templates = require('./emailTemplates');

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';
const DEFAULT_FRONTEND_URL = 'https://frontend-blush-nine-11.vercel.app';

const sanitizeEnvValue = (val = '') =>
  String(val)
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .trim();

const getFrontendUrl = () =>
  sanitizeEnvValue(process.env.FRONTEND_URL || DEFAULT_FRONTEND_URL).replace(/\/+$/, '');

/**
 * Sends transactional email via Brevo REST API (HTTPS on port 443).
 * Operates reliably on cloud environments (like Render) with no SMTP port restrictions.
 */
const sendEmail = async (to, subject, text, html) => {
  // Read key with fallbacks and sanitize against quotes or accidental whitespace/newlines
  const rawKey =
    process.env.BREVO_API_KEY ||
    process.env.BREVO_KEY ||
    process.env.BREVO_APIKEY ||
    process.env.SENDINBLUE_API_KEY ||
    '';
  const apiKey = sanitizeEnvValue(rawKey)
    .replace(/[\r\n\t ]/g, '')
    .trim();

  // Sender email must come ONLY from BREVO_SENDER_EMAIL (no hardcoded fallback)
  const senderEmail = sanitizeEnvValue(process.env.BREVO_SENDER_EMAIL || '');
  const senderName = sanitizeEnvValue(process.env.BREVO_SENDER_NAME || 'NutriGenie');

  if (!apiKey) {
    const errorMsg = 'BREVO_API_KEY environment variable is not configured.';
    console.error(`[EMAIL SERVICE - BREVO] Configuration error: ${errorMsg}`);
    return {
      success: false,
      code: 'MISSING_BREVO_KEY',
      error: errorMsg
    };
  }

  if (!senderEmail) {
    const errorMsg =
      'BREVO_SENDER_EMAIL environment variable is not configured. Set it to a sender verified in Brevo > Senders, Domains & IPs.';
    console.error(`[EMAIL SERVICE - BREVO] Configuration error: ${errorMsg}`);
    return {
      success: false,
      code: 'MISSING_BREVO_SENDER_EMAIL',
      error: errorMsg
    };
  }

  const keyPrefix = apiKey.substring(0, 8);
  const keySuffix = apiKey.length > 4 ? apiKey.substring(apiKey.length - 4) : '';
  const keyLength = apiKey.length;
  console.log(`[EMAIL SERVICE - BREVO] Sending email to: ${to} from: ${senderEmail}`);
  console.log(`[EMAIL SERVICE - BREVO] Using API Key: ${keyPrefix}...${keySuffix} (length: ${keyLength})`);

  if (!apiKey.startsWith('xkeysib-')) {
    console.warn(
      `[EMAIL SERVICE - BREVO] WARNING: The loaded key does NOT start with 'xkeysib-'. You might have copied an SMTP Key instead of a REST API Key from Brevo.`
    );
  }

  const emailPayload = {
    sender: {
      name: senderName,
      email: senderEmail
    },
    to: [
      {
        email: to,
        name: to.split('@')[0] || 'NutriGenie User'
      }
    ],
    subject,
    htmlContent: html,
    textContent: text
  };

  try {
    const response = await axios.post(BREVO_API_URL, emailPayload, {
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      timeout: 10000
    });

    const messageId = response.data?.messageId || response.headers?.['message-id'];
    console.log(
      `[EMAIL SERVICE - BREVO] Email sent successfully to ${to} (Status: ${response.status}, Message ID: ${messageId})`
    );
    return {
      success: true,
      status: response.status,
      data: response.data,
      messageId
    };
  } catch (error) {
    const statusCode = error.response?.status;
    const brevoData = error.response?.data;

    console.error('[EMAIL SERVICE - BREVO] Delivery failed:', {
      status: statusCode,
      body: brevoData,
      message: error.message,
      keyPreview: `${keyPrefix}... (length: ${keyLength})`
    });

    let specificMessage = brevoData?.message || error.message || 'Failed to deliver email via Brevo API';
    let specificCode = brevoData?.code || (statusCode ? `HTTP_${statusCode}` : 'BREVO_ERROR');

    // Diagnose common Brevo API issues
    if (
      statusCode === 401 ||
      specificCode === 'unauthorized' ||
      (typeof specificMessage === 'string' && specificMessage.includes('Key not found'))
    ) {
      specificCode = 'BREVO_UNAUTHORIZED';
      const isCorrectPrefix = apiKey.startsWith('xkeysib-');
      specificMessage = isCorrectPrefix
        ? `Invalid Brevo API key (starts with 'xkeysib-', length ${keyLength}). Please generate a fresh API key in Brevo (SMTP & API > API Keys tab) and update BREVO_API_KEY.`
        : `Invalid Brevo API key: the key does NOT start with 'xkeysib-'. You likely copied an SMTP Key instead of an API Key. In Brevo, go to SMTP & API > API Keys tab, generate an API Key, and update BREVO_API_KEY.`;
    } else if (
      statusCode === 400 &&
      typeof specificMessage === 'string' &&
      specificMessage.toLowerCase().includes('sender')
    ) {
      specificCode = 'BREVO_SENDER_UNVERIFIED';
      specificMessage = `Sender email "${senderEmail}" is not verified in Brevo. Log in to Brevo > Senders, Domains & IPs and verify ${senderEmail}.`;
    }

    return {
      success: false,
      status: statusCode,
      code: specificCode,
      error: specificMessage,
      details: brevoData || error.message
    };
  }
};

// Matches OTP_EXPIRY_MS in controllers/authController.js
const OTP_EXPIRY_MINUTES = 10;

async function sendverificationEmail(userEmail, userName, verificationCode) {
  const { subject, text, html } = templates.verificationCode({
    name: userName,
    code: verificationCode,
    minutes: OTP_EXPIRY_MINUTES
  });

  // Always log verification code to server console so developers/admins can retrieve it immediately from Render/terminal logs
  console.log(`🔑 [VERIFICATION CODE] Code for ${userEmail}: ${verificationCode}`);

  return await sendEmail(userEmail, subject, text, html);
}

async function sendRegisterationEmail(userEmail, userName) {
  const { subject, text, html } = templates.welcome({ name: userName, url: `${getFrontendUrl()}/dashboard` });
  return await sendEmail(userEmail, subject, text, html);
}

async function sendLoginEmail(userEmail, userName, loginDetails = {}) {
  const {
    device = 'Unknown device',
    location = 'Unknown location',
    ipAddress = 'Not available',
    time = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })
  } = loginDetails;

  const { subject, text, html } = templates.newLogin({
    name: userName,
    rows: [
      ['Time', time],
      ['Device', device],
      ['Location', location],
      ['IP address', ipAddress]
    ],
    url: `${getFrontendUrl()}/forgot-password`
  });
  return await sendEmail(userEmail, subject, text, html);
}

async function sendPasswordResetEmail(userEmail, userName, resetUrl) {
  const { subject, text, html } = templates.passwordReset({ name: userName, url: resetUrl });

  console.log(`🔑 [PASSWORD RESET] Reset link generated for ${userEmail}: ${resetUrl}`);
  return await sendEmail(userEmail, subject, text, html);
}

async function sendTestEmail(to) {
  const { subject, text, html } = templates.deliveryTest({ sentAt: new Date().toISOString() });
  return await sendEmail(to, subject, text, html);
}

// Alias sendOTPEmail to sendverificationEmail
async function sendOTPEmail(userEmail, userName, otp) {
  return await sendverificationEmail(userEmail, userName, otp);
}

module.exports = {
  sendRegisterationEmail,
  sendLoginEmail,
  sendverificationEmail,
  sendOTPEmail,
  sendPasswordResetEmail,
  sendTestEmail,
  sendEmail
};
