/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE?: string
  readonly VITE_CLOUDINARY_CLOUD_NAME?: string
  readonly VITE_CLOUDINARY_UPLOAD_PRESET?: string
  /** 포트원 V2 Store ID (콘솔 연동 정보 우측 상단, store- 로 시작) */
  readonly VITE_PORTONE_STORE_ID?: string
  /** 채널 「쇼핑몰데모」 channelKey (inicis_v2) */
  readonly VITE_PORTONE_CHANNEL_KEY?: string
  /** PG상점아이디 표시용 (예: INIpayTest) */
  readonly VITE_PORTONE_INICIS_MID?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
