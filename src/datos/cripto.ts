// Shared by the app and by scripts/cifrar.mjs (Node runs this file directly).
export type Bytes = Uint8Array<ArrayBuffer>;

export const ITERACIONES = 600_000;

const utf8 = new TextEncoder();

export function aleatorio(n: number): Bytes {
  return crypto.getRandomValues(new Uint8Array(n));
}

export function aBase64(bytes: Uint8Array): string {
  let binario = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binario);
}

export function deBase64(texto: string): Bytes {
  const binario = atob(texto);
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
  return bytes;
}

export async function derivarClave(secreto: string, sal: Bytes, iteraciones: number): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey('raw', utf8.encode(secreto.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: iteraciones },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function cifrar(clave: CryptoKey, datos: Bytes): Promise<{ iv: Bytes; datos: Bytes }> {
  const iv = aleatorio(12);
  return { iv, datos: new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, clave, datos)) };
}

export async function descifrar(clave: CryptoKey, iv: Bytes, datos: Bytes): Promise<Bytes> {
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, clave, datos));
}
