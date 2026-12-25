// HTML and plain-text bodies for every email NutriGenie sends.
//
// Email apps support far less than browsers, so this uses tables, inline styles, solid colors
// and system fonts only. There are no images, so nothing is missing when an app blocks them.

const COLORS = {
  page: '#E9EEEC',
  card: '#FFFFFF',
  panel: '#EFF4F1',
  line: '#D5DED9',
  ink: '#10241B',
  soft: '#465B50',
  green: '#14593B',
  turmeric: '#F5BE2E'
};

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

const escapeHtml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || 'there';

// ── Building blocks. Text passed to these is escaped here. ──────────────────

const paragraph = (text) =>
  `<p style="margin:0 0 16px; font-size:16px; line-height:25px; color:${COLORS.ink};">${escapeHtml(text)}</p>`;

const note = (text) =>
  `<p style="margin:0 0 12px; font-size:14px; line-height:21px; color:${COLORS.soft};">${escapeHtml(text)}</p>`;

const divider = () =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding:8px 0 20px;"><div style="border-top:1px solid ${COLORS.line}; font-size:0; line-height:0;">&nbsp;</div></td></tr></table>`;

const codeBox = (code) => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;">
  <tr>
    <td align="center" bgcolor="${COLORS.panel}" style="background-color:${COLORS.panel}; border-radius:12px; padding:26px 12px;">
      <span style="font-size:38px; line-height:44px; font-weight:700; letter-spacing:8px; padding-left:8px; color:${COLORS.green};">${escapeHtml(code)}</span>
    </td>
  </tr>
</table>`;

const button = (label, url) => `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 28px;">
  <tr>
    <td align="center" bgcolor="${COLORS.green}" style="background-color:${COLORS.green}; border-radius:10px;">
      <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" style="display:inline-block; padding:14px 28px; font-family:${FONT}; font-size:16px; line-height:20px; font-weight:700; color:#FFFFFF; text-decoration:none; border-radius:10px;">${escapeHtml(label)}</a>
    </td>
  </tr>
</table>`;

const linkFallback = (url) => `
<p style="margin:0 0 12px; font-size:14px; line-height:21px; color:${COLORS.soft};">If the button doesn't work, copy this link into your browser:<br>
<a href="${escapeHtml(url)}" style="color:${COLORS.green}; text-decoration:underline; word-break:break-all;">${escapeHtml(url)}</a></p>`;

const details = (rows) => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px; border-top:1px solid ${COLORS.line};">
  ${rows
    .map(
      ([label, value]) => `<tr>
    <td width="110" valign="top" style="padding:10px 12px 10px 0; border-bottom:1px solid ${COLORS.line}; font-size:14px; line-height:21px; color:${COLORS.soft};">${escapeHtml(label)}</td>
    <td valign="top" style="padding:10px 0; border-bottom:1px solid ${COLORS.line}; font-size:14px; line-height:21px; font-weight:600; color:${COLORS.ink};">${escapeHtml(value)}</td>
  </tr>`
    )
    .join('')}
</table>`;

// `preview` is the line inboxes show next to the subject. It is hidden in the email itself.
const layout = ({ title, preview, body, reason }) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escapeHtml(title)}</title>
<style>
  @media only screen and (max-width:480px) {
    .ng-pad { padding-left:24px !important; padding-right:24px !important; }
    .ng-title { font-size:25px !important; line-height:31px !important; }
  }
</style>
</head>
<body style="margin:0; padding:0; background-color:${COLORS.page}; font-family:${FONT}; -webkit-text-size-adjust:100%;">
<div style="display:none; max-height:0; overflow:hidden; opacity:0; font-size:1px; line-height:1px; color:${COLORS.page};">${escapeHtml(preview)}${'&#847;&zwnj;&nbsp;'.repeat(60)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${COLORS.page}" style="background-color:${COLORS.page};">
  <tr>
    <td align="center" style="padding:32px 12px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px; background-color:${COLORS.card}; border-radius:16px; overflow:hidden;">
        <tr>
          <td class="ng-pad" bgcolor="${COLORS.turmeric}" style="background-color:${COLORS.turmeric}; padding:20px 40px;">
            <span style="font-size:20px; line-height:26px; font-weight:800; letter-spacing:-0.3px; color:${COLORS.ink};">NutriGenie</span>
          </td>
        </tr>
        <tr>
          <td class="ng-pad" style="padding:36px 40px 24px; font-family:${FONT};">
            <h1 class="ng-title" style="margin:0 0 20px; font-size:29px; line-height:35px; font-weight:800; letter-spacing:-0.5px; color:${COLORS.ink};">${escapeHtml(title)}</h1>
            ${body}
          </td>
        </tr>
      </table>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
        <tr>
          <td class="ng-pad" style="padding:20px 40px 0; font-family:${FONT}; font-size:13px; line-height:20px; color:${COLORS.soft};">
            ${escapeHtml(reason)} This is an automated message, so replies aren't read.
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;

const plainText = (lines) => [...lines, 'NutriGenie'].join('\n\n');

// ── Emails. Each returns { subject, text, html }. ───────────────────────────

const verificationCode = ({ name, code, minutes }) => ({
  subject: 'Your NutriGenie verification code',
  text: plainText([
    `Hello ${firstName(name)},`,
    'Enter this code in NutriGenie to confirm your email address:',
    code,
    `It works for ${minutes} minutes. If you ask for a new code, this one stops working.`,
    "Didn't sign up for NutriGenie? You can ignore this email. Never share this code with anyone."
  ]),
  html: layout({
    title: 'Confirm your email',
    preview: `${code} is your code. It works for ${minutes} minutes.`,
    body: [
      paragraph(`Hello ${firstName(name)},`),
      paragraph('Enter this code in NutriGenie to confirm your email address:'),
      codeBox(code),
      paragraph(`It works for ${minutes} minutes. If you ask for a new code, this one stops working.`),
      divider(),
      note("Didn't sign up for NutriGenie? You can ignore this email. Never share this code with anyone.")
    ].join('\n'),
    reason: 'You got this email because this address was used to sign up for NutriGenie.'
  })
});

const passwordReset = ({ name, url }) => ({
  subject: 'Reset your NutriGenie password',
  text: plainText([
    `Hello ${firstName(name)},`,
    'We got a request to reset the password for your account. Open this link to choose a new one:',
    url,
    'The link works for 1 hour.',
    "Didn't ask for this? You can ignore this email and your password will stay the same."
  ]),
  html: layout({
    title: 'Reset your password',
    preview: 'Choose a new password. The link works for 1 hour.',
    body: [
      paragraph(`Hello ${firstName(name)},`),
      paragraph('We got a request to reset the password for your account. Choose a new one here. The link works for 1 hour.'),
      button('Choose a new password', url),
      linkFallback(url),
      divider(),
      note("Didn't ask for this? You can ignore this email and your password will stay the same.")
    ].join('\n'),
    reason: 'You got this email because someone asked to reset the password for this address.'
  })
});

const welcome = ({ name, url }) => ({
  subject: 'Welcome to NutriGenie',
  text: plainText([
    `Hello ${firstName(name)},`,
    'Your account is ready. Your dashboard has your daily calorie target and the meals planned for today:',
    url
  ]),
  html: layout({
    title: 'Your account is ready',
    preview: "See your daily target and today's meals.",
    body: [
      paragraph(`Hello ${firstName(name)},`),
      paragraph('Your dashboard has your daily calorie target and the meals planned for today.'),
      button('Open my dashboard', url)
    ].join('\n'),
    reason: 'You got this email because you signed up for NutriGenie.'
  })
});

const newLogin = ({ name, rows, url }) => ({
  subject: 'New login to your NutriGenie account',
  text: plainText([
    `Hello ${firstName(name)},`,
    'Someone just logged in to your account:',
    rows.map(([label, value]) => `${label}: ${value}`).join('\n'),
    `If this was you, there is nothing to do. If it wasn't, reset your password now: ${url}`
  ]),
  html: layout({
    title: 'New login to your account',
    preview: "If this wasn't you, reset your password.",
    body: [
      paragraph(`Hello ${firstName(name)},`),
      paragraph('Someone just logged in to your account:'),
      details(rows),
      paragraph("If this was you, there is nothing to do. If it wasn't, reset your password now."),
      button('Reset my password', url)
    ].join('\n'),
    reason: 'You got this email because of a login to your NutriGenie account.'
  })
});

const deliveryTest = ({ sentAt }) => ({
  subject: 'NutriGenie test email',
  text: plainText(['Email delivery is working.', `Sent at ${sentAt}`]),
  html: layout({
    title: 'Email delivery is working',
    preview: `Sent at ${sentAt}`,
    body: [paragraph('This is a test email from NutriGenie.'), details([['Sent at', sentAt]])].join('\n'),
    reason: 'You got this email because a NutriGenie admin sent a test to this address.'
  })
});

module.exports = { verificationCode, passwordReset, welcome, newLogin, deliveryTest };
