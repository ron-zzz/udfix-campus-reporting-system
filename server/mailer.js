// Sends the second-step sign-in codes through SMTP (Gmail with an app password by
// default). Supabase sends invites and password resets itself, through the same Gmail
// account configured in its SMTP settings.
import nodemailer from 'nodemailer';

let transport;

export const isMailConfigured = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);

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

export async function sendSignInCode(to, code) {
  const minutes = 10;
  await getTransport().sendMail({
    from: { name: process.env.SMTP_FROM_NAME || 'UD-Fix', address: process.env.SMTP_USER },
    to,
    subject: `${code} is your UD-Fix sign-in code`,
    text: `Your UD-Fix sign-in code is ${code}.\n\n`
      + `It expires in ${minutes} minutes. If you didn't just sign in, someone may know your password: `
      + 'sign in and change it on your Profile page.\n',
    html: `<p>Your UD-Fix sign-in code is:</p>`
      + `<p style="font-size:28px;font-weight:bold;letter-spacing:6px;margin:16px 0">${code}</p>`
      + `<p>It expires in ${minutes} minutes. If you didn't just sign in, someone may know your password: `
      + 'sign in and change it on your Profile page.</p>',
  });
}
