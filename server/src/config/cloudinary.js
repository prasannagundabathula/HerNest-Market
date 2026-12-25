const cloudinary = require('cloudinary').v2;
const fs = require('fs');
const path = require('path');
const env = require('./env');

const isConfigured = Boolean(
  env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
);

if (isConfigured) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

/**
 * Upload a multer file either to Cloudinary (if credentials configured)
 * or return the local /uploads/<filename> URL for local development.
 */
async function uploadFile(file, folder = 'hernest-market') {
  if (!file) return null;

  if (isConfigured) {
    try {
      const result = await cloudinary.uploader.upload(file.path, {
        folder,
        resource_type: 'auto',
      });
      // Clean up temporary local file after uploading to Cloudinary
      if (fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
      return {
        url: result.secure_url,
        publicId: result.public_id,
        storage: 'cloudinary',
      };
    } catch (err) {
      console.error('Cloudinary upload failed, falling back to local storage:', err.message);
    }
  }

  const filename = path.basename(file.path);
  return {
    url: `/uploads/${filename}`,
    publicId: filename,
    storage: 'local',
  };
}

module.exports = { cloudinary, isConfigured, uploadFile };
