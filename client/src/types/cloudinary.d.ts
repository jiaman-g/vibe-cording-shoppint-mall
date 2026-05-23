export type CloudinaryUploadInfo = {
  secure_url?: string
  public_id?: string
  original_filename?: string
}

export type CloudinaryUploadResult = {
  event: string
  info?: CloudinaryUploadInfo
}

export type CloudinaryUploadWidget = {
  open: (source?: string) => void
  close: () => void
}

declare global {
  interface Window {
    cloudinary?: {
      createUploadWidget: (
        options: Record<string, unknown>,
        callback: (error: unknown, result: CloudinaryUploadResult) => void,
      ) => CloudinaryUploadWidget
    }
  }
}

export {}
