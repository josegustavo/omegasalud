/// <reference path="../.astro/types.d.ts" />

declare module '*.yml' {
    const value: any;
    export default value;
}

interface ImportMetaEnv {
  /** Tienda activa (stores/<STORE>). */
  readonly STORE: string;
}
