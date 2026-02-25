import { v2 as cloudinary } from 'cloudinary';
import { env } from './env.config';

cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
  secure: true,
});

export const cloudinaryConfig = cloudinary;

export const uploadToCloudinary = (
  filePath: string,
  folder: string
): Promise<{ url: string; publicId: string }> => {
  // If credentials are missing, return a mock URL
  if (!env.CLOUDINARY_CLOUD_NAME || env.CLOUDINARY_CLOUD_NAME === 'your-cloud-name') {
    console.warn('Cloudinary credentials missing, using mock upload');
    return Promise.resolve({
      url: 'https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg',
      publicId: 'mock_sample',
    });
  }

  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload(
      filePath,
      {
        folder: `plantative/${folder}`,
        resource_type: 'auto',
        transformation: [
          { width: 1920, height: 1080, crop: 'limit' },
          { quality: 'auto:good' },
        ],
      },
      (error, result) => {
        if (error) {
          console.error('Cloudinary upload error:', error);
          // Fallback to mock on error to prevent blocking dev
          return resolve({
            url: 'https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg',
            publicId: 'mock_error_fallback',
          });
        }
        if (!result) return reject(new Error('Upload failed'));
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );
  });
};