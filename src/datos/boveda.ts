// Local encrypted vault. A random data key is wrapped twice: with a key derived
// from the PIN and then with a non-extractable device key, so a copy of the
// database alone is not enough to try PINs elsewhere.
import { escribir, leer } from './almacen.ts';
import { ITERACIONES, aleatorio, cifrar, derivarClave, descifrar, type Bytes } from './cripto.ts';
import { contenidoVacio, type Contenido } from './fusion.ts';

type Cofre = { sal: Bytes; iteraciones: number; ivPin: Bytes; ivEquipo: Bytes; envuelta: Bytes };
type Datos = { rev: number; iv: Bytes; cifrado: Bytes };
type Intentos = { fallos: number; hasta: number };

export type Sesion = { clave: CryptoKey; contenido: Contenido; rev: number };

export class ErrorPin extends Error {
  readonly espera: number;
  constructor(mensaje: string, espera: number) {
    super(mensaje);
    this.espera = espera;
  }
}

const ESPERAS = [0, 0, 0, 5, 30, 60, 300, 900, 1800];

export function retardo(fallos: number): number {
  return (ESPERAS[Math.min(fallos, ESPERAS.length - 1)] ?? 0) * 1000;
}

const exclusivo = <T>(fn: () => Promise<T>): Promise<T> => navigator.locks.request('notas-c', fn) as Promise<T>;

export async function existeBoveda(): Promise<boolean> {
  return (await leer('cofre')) !== undefined;
}

export async function esperaRestante(): Promise<number> {
  const i = await leer<Intentos>('intentos');
  // Capped so a clock that moved backwards cannot lock the owner out for longer than one delay.
  return i ? Math.max(0, Math.min(i.hasta - Date.now(), retardo(i.fallos))) : 0;
}

async function envolver(pin: string, equipo: CryptoKey, bruta: Bytes): Promise<Cofre> {
  const sal = aleatorio(16);
  const porPin = await cifrar(await derivarClave(pin, sal, ITERACIONES), bruta);
  const porEquipo = await cifrar(equipo, porPin.datos);
  return { sal, iteraciones: ITERACIONES, ivPin: porPin.iv, ivEquipo: porEquipo.iv, envuelta: porEquipo.datos };
}

/** Returns the raw data key, counting the attempt before trying so a reload cannot skip the delay. */
async function desenvolver(pin: string): Promise<Bytes> {
  const espera = await esperaRestante();
  if (espera > 0) throw new ErrorPin('Demasiados intentos. Espera un momento.', espera);
  const cofre = await leer<Cofre>('cofre');
  const equipo = await leer<CryptoKey>('equipo');
  if (!cofre || !equipo) throw new Error('No se encuentran los datos en este dispositivo.');
  const fallos = ((await leer<Intentos>('intentos'))?.fallos ?? 0) + 1;
  const porPin = await descifrar(equipo, cofre.ivEquipo, cofre.envuelta);
  const clavePin = await derivarClave(pin, cofre.sal, cofre.iteraciones);
  await escribir({ intentos: { fallos, hasta: Date.now() + retardo(fallos) } });
  let bruta: Bytes;
  try {
    bruta = await descifrar(clavePin, cofre.ivPin, porPin);
  } catch {
    throw new ErrorPin('PIN incorrecto.', retardo(fallos));
  }
  await escribir({ intentos: undefined });
  return bruta;
}

const claveDeDatos = (bruta: Bytes) => crypto.subtle.importKey('raw', bruta, 'AES-GCM', false, ['encrypt', 'decrypt']);

async function sellar(clave: CryptoKey, contenido: Contenido, rev: number): Promise<Datos> {
  const { iv, datos } = await cifrar(clave, new TextEncoder().encode(JSON.stringify(contenido)));
  return { rev, iv, cifrado: datos };
}

async function cargar(clave: CryptoKey): Promise<Sesion> {
  const d = await leer<Datos>('datos');
  if (!d) throw new Error('No se encuentran los datos en este dispositivo.');
  const claro = await descifrar(clave, d.iv, d.cifrado);
  return { clave, rev: d.rev, contenido: JSON.parse(new TextDecoder().decode(claro)) as Contenido };
}

export function crearBoveda(pin: string): Promise<Sesion> {
  return exclusivo(async () => {
    if (await existeBoveda()) throw new Error('Ya hay un PIN creado. Recarga la página.');
    const equipo = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    const bruta = aleatorio(32);
    const clave = await claveDeDatos(bruta);
    const contenido = contenidoVacio();
    await escribir({
      equipo,
      cofre: await envolver(pin, equipo, bruta),
      datos: await sellar(clave, contenido, 1),
      intentos: undefined,
    });
    bruta.fill(0);
    return { clave, contenido, rev: 1 };
  });
}

export function abrirBoveda(pin: string): Promise<Sesion> {
  return exclusivo(async () => {
    const bruta = await desenvolver(pin);
    const clave = await claveDeDatos(bruta);
    bruta.fill(0);
    return cargar(clave);
  });
}

export function cambiarPin(actual: string, nuevo: string): Promise<void> {
  return exclusivo(async () => {
    const bruta = await desenvolver(actual);
    const equipo = await leer<CryptoKey>('equipo');
    await escribir({ cofre: await envolver(nuevo, equipo!, bruta) });
    bruta.fill(0);
  });
}

/** Applies a change on top of the latest stored content (another tab may have written). */
export function guardar(sesion: Sesion, cambio: (c: Contenido) => Contenido): Promise<Sesion> {
  return exclusivo(async () => {
    const d = await leer<Datos>('datos');
    const base = d && d.rev !== sesion.rev ? await cargar(sesion.clave) : sesion;
    const contenido = cambio(base.contenido);
    if (contenido === base.contenido) return base;
    const rev = base.rev + 1;
    await escribir({ datos: await sellar(base.clave, contenido, rev) });
    return { clave: base.clave, contenido, rev };
  });
}
