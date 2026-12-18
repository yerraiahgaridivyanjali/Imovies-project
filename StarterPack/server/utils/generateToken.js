import jwt from 'jsonwebtoken';

const generateToken = (id, role = 'customer') => {
  const secret = process.env.JWT_SECRET || 'dev_fallback_jwt_secret_change_in_prod';
  return jwt.sign({ id, role }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
};

export default generateToken;
