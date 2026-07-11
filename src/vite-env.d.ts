/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** MapTiler API 키 (선택 — 없으면 세피아 배경 fallback) */
  readonly VITE_MAPTILER_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
