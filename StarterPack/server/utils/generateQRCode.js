import crypto from 'crypto';
import QRCode from 'qrcode';

const getQRSecret = () => {
  return process.env.QR_SECRET || process.env.JWT_SECRET || 'dev_fallback_qr_secret_change_in_prod';
};

/**
 * Generates a compact, tamper-evident signed QR token:
 * IMV1.<base64url-json>.<hmac-sha256-hex-16bytes>
 */
export const createSignedQRPayload = (booking) => {
  const payloadObj = {
    b: booking.bookingCode,
    s: String(booking.show?._id || booking.show),
    u: String(booking.user?._id || booking.user),
    seats: booking.seatNumbers
  };

  const encoded = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getQRSecret())
    .update(encoded)
    .digest('base64url');

  return `IMV1.${encoded}.${sig}`;
};

/**
 * Parses and cryptographically verifies a scanned QR payload or accepts a plain bookingCode lookup.
 */
export const verifyQRPayload = (scannedInput) => {
  const raw = String(scannedInput || '').trim();
  if (!raw) {
    return { validFormat: false, isSignedToken: false, validSignature: false, bookingCode: null };
  }

  if (raw.startsWith('IMV1.')) {
    const parts = raw.split('.');
    if (parts.length !== 3) {
      return { validFormat: false, isSignedToken: true, validSignature: false, bookingCode: null };
    }

    const [, encoded, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', getQRSecret())
      .update(encoded)
      .digest('base64url');

    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    const providedBuf = Buffer.from(sig, 'utf8');

    const signatureValid =
      expectedBuf.length === providedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, providedBuf);

    if (!signatureValid) {
      return { validFormat: true, isSignedToken: true, validSignature: false, bookingCode: null };
    }

    try {
      const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
      return {
        validFormat: true,
        isSignedToken: true,
        validSignature: true,
        bookingCode: decoded.b,
        showId: decoded.s,
        seats: decoded.seats
      };
    } catch {
      return { validFormat: false, isSignedToken: true, validSignature: false, bookingCode: null };
    }
  }

  // Fallback for manual booking code entry (e.g., IMV-20261216-XXXXXX)
  return {
    validFormat: /^IMV-[A-Z0-9-]+$/i.test(raw),
    isSignedToken: false,
    validSignature: false,
    bookingCode: raw.toUpperCase()
  };
};

export const generateQRCodeDataURL = async (text) => {
  return await QRCode.toDataURL(text, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 280,
    color: {
      dark: '#0f172a',
      light: '#ffffff'
    }
  });
};

export const generateQRCodeBuffer = async (text) => {
  return await QRCode.toBuffer(text, {
    errorCorrectionLevel: 'M',
    margin: 1,
    width: 220,
    color: {
      dark: '#0f172a',
      light: '#ffffff'
    }
  });
};
