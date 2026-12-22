// The .notasc file format. Shared by the app and by scripts/cifrar.mjs.
import { ITERACIONES, aBase64, aleatorio, cifrar, deBase64, derivarClave, descifrar, type Bytes } from './cripto.ts';
import { ErrorDatos, validarPaquete } from './validar.ts';
import type { Paquete } from './tipos.ts';

export const MIN_CONTRASENA = 10;
export const MAX_ARCHIVO = 60 * 1024 * 1024;
const MAX_DESCOMPRIMIDO = 150 * 1024 * 1024;
const MAX_ITERACIONES = 5_000_000;

export class ErrorContrasena extends Error {}

const DANADO = 'El archivo está dañado o no es un archivo de Notas C.';

async function pasar(datos: Bytes, filtro: CompressionStream | DecompressionStream, max: number): Promise<Bytes> {
  const lector = new Blob([datos]).stream().pipeThrough(filtro).getReader();
  const trozos: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    total += value.length;
    if (total > max) {
      await lector.cancel();
      throw new ErrorDatos('El archivo es demasiado grande.');
    }
    trozos.push(value);
  }
  const salida = new Uint8Array(total);
  let pos = 0;
  for (const t of trozos) {
    salida.set(t, pos);
    pos += t.length;
  }
  return salida;
}

export async function cifrarPaquete(paquete: Paquete, contrasena: string): Promise<string> {
  const sal = aleatorio(16);
  const clave = await derivarClave(contrasena, sal, ITERACIONES);
  const claro = new TextEncoder().encode(JSON.stringify(paquete));
  const { iv, datos } = await cifrar(clave, await pasar(claro, new CompressionStream('gzip'), Infinity));
  return JSON.stringify({
    formato: 'notas-c-cifrado',
    version: 1,
    kdf: 'PBKDF2-SHA256',
    iteraciones: ITERACIONES,
    sal: aBase64(sal),
    iv: aBase64(iv),
    datos: aBase64(datos),
  });
}

function leerSobre(archivo: string) {
  let sobre: Record<string, unknown>;
  let sal: Bytes, iv: Bytes, datos: Bytes;
  try {
    sobre = JSON.parse(archivo) as Record<string, unknown>;
    if (sobre.formato !== 'notas-c-cifrado' || sobre.kdf !== 'PBKDF2-SHA256') throw new Error();
    sal = deBase64(sobre.sal as string);
    iv = deBase64(sobre.iv as string);
    datos = deBase64(sobre.datos as string);
  } catch {
    throw new ErrorDatos(DANADO);
  }
  if (sobre.version !== 1) throw new ErrorDatos('El archivo es de una versión más nueva. Actualiza la app.');
  const iteraciones = sobre.iteraciones as number;
  if (!Number.isInteger(iteraciones) || iteraciones < ITERACIONES || iteraciones > MAX_ITERACIONES) {
    throw new ErrorDatos(DANADO);
  }
  if (sal.length !== 16 || iv.length !== 12 || datos.length <= 16) throw new ErrorDatos(DANADO);
  return { sal, iv, datos, iteraciones };
}

/** Decrypts and fully validates a .notasc file; nothing is returned unless everything is valid. */
export async function descifrarArchivo(archivo: string, contrasena: string): Promise<Paquete> {
  if (archivo.length > MAX_ARCHIVO) throw new ErrorDatos('El archivo es demasiado grande.');
  const { sal, iv, datos, iteraciones } = leerSobre(archivo);
  const clave = await derivarClave(contrasena, sal, iteraciones);
  let comprimido: Bytes;
  try {
    comprimido = await descifrar(clave, iv, datos);
  } catch {
    throw new ErrorContrasena('Contraseña incorrecta. Si es la correcta, el archivo está dañado.');
  }
  let json: unknown;
  try {
    const claro = await pasar(comprimido, new DecompressionStream('gzip'), MAX_DESCOMPRIMIDO);
    json = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(claro));
  } catch (e) {
    if (e instanceof ErrorDatos) throw e;
    throw new ErrorDatos(DANADO);
  }
  return validarPaquete(json);
}
