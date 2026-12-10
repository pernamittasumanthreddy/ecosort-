export function formatCaptureSource(src: 'upload' | 'camera'): string {
  return src === 'camera' ? 'Live Camera' : 'File Upload';
}
