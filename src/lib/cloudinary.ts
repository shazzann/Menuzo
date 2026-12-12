const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

export interface UploadResponse {
  secure_url: string;
  public_id: string;
  [key: string]: any;
}

/**
 * Uploads an image file to Cloudinary using an unsigned upload preset.
 * 
 * @param file The image file to upload
 * @returns The secure URL and public ID of the uploaded image
 */
export async function uploadImageToCloudinary(file: File): Promise<UploadResponse> {
  if (!cloudName || !uploadPreset) {
    throw new Error('Missing Cloudinary environment variables');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error?.message || 'Failed to upload image to Cloudinary');
  }

const data = await response.json();
  return data as UploadResponse;
}

// Deleting from Cloudinary needs the API secret. That secret must never be a VITE_ variable,
// because every VITE_ value is shipped to browsers. Delete images from a server instead.
