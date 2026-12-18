import { v2 as cloudinary } from 'cloudinary';

const PLACEHOLDER_VALUES = [
  'your_cloudinary_cloud_name',
  'your_cloudinary_api_key',
  'your_cloudinary_api_secret'
];

export const isCloudinaryConfigured = () => {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    return false;
  }
  if (
    PLACEHOLDER_VALUES.includes(CLOUDINARY_CLOUD_NAME) ||
    PLACEHOLDER_VALUES.includes(CLOUDINARY_API_KEY) ||
    PLACEHOLDER_VALUES.includes(CLOUDINARY_API_SECRET)
  ) {
    return false;
  }
  return true;
};

const configureCloudinary = () => {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });
};

export const uploadImageBuffer = (buffer, folder = 'imovies/movies') => {
  if (!isCloudinaryConfigured()) {
    const error = new Error('Cloudinary is not configured in environment variables');
    error.statusCode = 503;
    throw error;
  }

  configureCloudinary();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ quality: 'auto', fetch_format: 'auto' }]
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id
        });
      }
    );

    stream.end(buffer);
  });
};

export const deleteImage = async (publicId) => {
  if (!publicId || !isCloudinaryConfigured()) {
    return null;
  }
  configureCloudinary();
  try {
    return await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.error('Cloudinary image deletion error:', error.message);
    return null;
  }
};

export default cloudinary;
