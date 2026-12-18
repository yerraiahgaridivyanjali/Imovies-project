import nodemailer from 'nodemailer';

const PLACEHOLDERS = ['your_email@gmail.com', 'your_email_app_password'];

export const isEmailConfigured = () => {
  const { EMAIL_HOST, EMAIL_USER, EMAIL_PASS } = process.env;
  if (!EMAIL_HOST || !EMAIL_USER || !EMAIL_PASS) {
    return false;
  }
  if (PLACEHOLDERS.includes(EMAIL_USER) || PLACEHOLDERS.includes(EMAIL_PASS)) {
    return false;
  }
  return true;
};

export const createTransporter = () => {
  if (!isEmailConfigured()) {
    return null;
  }

  const port = Number(process.env.EMAIL_PORT) || 587;
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port,
    secure: port === 465,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
};
