function normalizeBase(raw: string | undefined): string {
  const v = (raw ?? '/api').trim()
  return v.replace(/\/$/, '') || '/api'
}

/** Dev: `/api/*` → Express on port 5000 (see `vite.config.ts`) */
export const apiBase = normalizeBase(import.meta.env.VITE_API_BASE)

export const cloudinaryCloudName = (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME ?? '').trim()
export const cloudinaryUploadPreset = (
  import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET ?? ''
).trim()
