// Sends sign-in codes through SMTP (Gmail with an app password by default): the
// second-step codes and the codes for signing in without the password. Supabase sends
// invites and password resets itself, through the same Gmail account configured in its
// SMTP settings.
import nodemailer from 'nodemailer';

let transport;

export const isMailConfigured = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);

// ab••••@dlsud.edu.ph: enough for the person to recognise their address.
export function maskEmail(email) {
  const [name, domain] = String(email).split('@');
  return `${name.slice(0, 2)}${'•'.repeat(Math.max(1, name.length - 2))}@${domain}`;
}

function getTransport() {
  if (!transport) {
    const port = Number(process.env.SMTP_PORT) || 465;
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transport;
}

// `note` is plain text, shown under the code.
async function sendCode(to, code, intro, note) {
  await getTransport().sendMail({
    from: { name: process.env.SMTP_FROM_NAME || 'UD-Fix', address: process.env.SMTP_USER },
    to,
    subject: `${code} is your UD-Fix sign-in code`,
    text: `${intro} ${code}.\n\n${note}\n`,
    html: `<p>${intro}</p>`
      + `<p style="font-size:28px;font-weight:bold;letter-spacing:6px;margin:16px 0">${code}</p>`
      + `<p>${note}</p>`,
  });
}

const CODE_MINUTES = 10;

export async function sendSignInCode(to, code) {
  await sendCode(
    to,
    code,
    'Your UD-Fix sign-in code is',
    `It expires in ${CODE_MINUTES} minutes. If you didn't just sign in, someone may know your password: `
      + 'sign in and change it on your Profile page.',
  );
}

// For signing in without the password. Its lifetime is Supabase's "Email OTP Expiration"
// setting, which should be 600 seconds to match.
export async function sendLoginCode(to, code) {
  await sendCode(
    to,
    code,
    'Your UD-Fix code for signing in without your password is',
    `It works once and expires in ${CODE_MINUTES} minutes. If you didn't ask for it, you can ignore this email: `
      + 'no one can sign in without the code.',
  );
}
