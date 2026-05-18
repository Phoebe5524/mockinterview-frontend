/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_INTERVIEW_DURATION_MINUTES?: string;
  readonly VITE_ENABLE_SUNDAY_CHECK?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
