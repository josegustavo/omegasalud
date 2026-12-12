// Qué tienda se compila. Cada tienda vive en stores/<nombre>/.
// Se elige con la variable STORE (por defecto la primera tienda: omegasalud).
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const storeName = process.env.STORE || 'omegasalud';
export const storeDir = `./stores/${storeName}`;
export const storeDirAbs = fileURLToPath(new URL(`./stores/${storeName}/`, import.meta.url));

if (!/^[a-z0-9-]+$/.test(storeName) || !existsSync(storeDirAbs)) {
  throw new Error(`La tienda "${storeName}" no existe en stores/. Revisa la variable STORE.`);
}
