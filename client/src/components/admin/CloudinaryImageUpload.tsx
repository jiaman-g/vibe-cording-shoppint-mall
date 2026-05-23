import { useCallback, useRef } from 'react'
import { cloudinaryCloudName, cloudinaryUploadPreset } from '@/config/env'
import { useCloudinaryScript } from '@/hooks/useCloudinaryScript'
import type { CloudinaryUploadWidget } from '@/types/cloudinary'

type CloudinaryImageUploadProps = {
  imageUrl: string | null
  onImageChange: (url: string | null) => void
  disabled?: boolean
}

export default function CloudinaryImageUpload({
  imageUrl,
  onImageChange,
  disabled = false,
}: CloudinaryImageUploadProps) {
  const scriptReady = useCloudinaryScript()
  const widgetRef = useRef<CloudinaryUploadWidget | null>(null)

  const configured = Boolean(cloudinaryCloudName && cloudinaryUploadPreset)

  const openWidget = useCallback(() => {
    if (!configured || !scriptReady || !window.cloudinary) return

    if (!widgetRef.current) {
      widgetRef.current = window.cloudinary.createUploadWidget(
        {
          cloudName: cloudinaryCloudName,
          uploadPreset: cloudinaryUploadPreset,
          sources: ['local', 'url', 'camera'],
          multiple: false,
          folder: 'shoping-mall/products',
          clientAllowedFormats: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
          maxFileSize: 5_000_000,
          cropping: true,
          croppingAspectRatio: 1,
          showSkipCropButton: true,
        },
        (_error, result) => {
          if (result?.event === 'success' && result.info?.secure_url) {
            onImageChange(result.info.secure_url)
          }
        },
      )
    }

    widgetRef.current.open()
  }, [configured, onImageChange, scriptReady])

  if (!configured) {
    return (
      <p className="admin-product-cloudinary-hint" role="status">
        Cloudinary 설정이 필요합니다. <code>client/.env</code>에{' '}
        <code>VITE_CLOUDINARY_CLOUD_NAME</code>, <code>VITE_CLOUDINARY_UPLOAD_PRESET</code>을
        추가해 주세요.
      </p>
    )
  }

  return (
    <div className="admin-product-image-upload">
      <div className="admin-product-file">
        <button
          type="button"
          className="admin-product-file-btn"
          onClick={openWidget}
          disabled={disabled || !scriptReady}
        >
          {scriptReady ? '이미지 업로드' : '위젯 로딩 중…'}
        </button>
        <span className="admin-product-file-name">
          {imageUrl ? '업로드 완료' : '선택된 이미지 없음'}
        </span>
      </div>

      {imageUrl ? (
        <div className="admin-product-preview-wrap">
          <img src={imageUrl} alt="상품 미리보기" className="admin-product-preview" />
          <button
            type="button"
            className="admin-product-preview-remove"
            onClick={() => onImageChange(null)}
            disabled={disabled}
          >
            이미지 제거
          </button>
        </div>
      ) : (
        <div className="admin-product-preview-placeholder" aria-hidden>
          업로드한 이미지가 여기에 표시됩니다
        </div>
      )}
    </div>
  )
}
