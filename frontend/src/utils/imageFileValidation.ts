export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export function isSupportedImageFile(mimeType: string, sizeBytes: number, maxMb = 10): boolean {
  return (ALLOWED_IMAGE_TYPES as readonly string[]).includes(mimeType) && sizeBytes > 0 && sizeBytes <= maxMb * 1024 * 1024;
}
