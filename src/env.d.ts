interface ImportMetaEnv {
  readonly VITE_OUTBOUND_API_BASE_URL?: string;
  readonly VITE_OUTBOUND_USE_MOCK?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
