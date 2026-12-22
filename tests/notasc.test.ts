import { execFileSync } from 'node:child_process';
import { createCipheriv, createDecipheriv, pbkdf2Sync, randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { afterAll, describe, expect, it } from 'vitest';
import { ErrorContrasena, cifrarPaquete, descifrarArchivo } from '../src/datos/notasc.ts';
import { ErrorDatos } from '../src/datos/validar.ts';
import { CONTRASENA, ficha, paquete } from './ejemplos.ts';

const ejemplo = paquete([ficha('a', { titulo: 'Café con canela', detalle: 'Sin azúcar, ñam' })]);

/** The format as written in the contract, implemented separately with node:crypto. */
function cifrarSegunContrato(json: string, contrasena: string, iteraciones = 600_000): string {
  const sal = randomBytes(16);
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', pbkdf2Sync(contrasena.normalize('NFC'), sal, iteraciones, 32, 'sha256'), iv);
  const datos = Buffer.concat([c.update(gzipSync(json)), c.final(), c.getAuthTag()]);
  return JSON.stringify({
    formato: 'notas-c-cifrado',
    version: 1,
    kdf: 'PBKDF2-SHA256',
    iteraciones,
    sal: sal.toString('base64'),
    iv: iv.toString('base64'),
    datos: datos.toString('base64'),
  });
}

function descifrarSegunContrato(archivo: string, contrasena: string): unknown {
  const s = JSON.parse(archivo) as Record<string, string> & { iteraciones: number };
  const datos = Buffer.from(s.datos!, 'base64');
  const clave = pbkdf2Sync(contrasena.normalize('NFC'), Buffer.from(s.sal!, 'base64'), s.iteraciones, 32, 'sha256');
  const d = createDecipheriv('aes-256-gcm', clave, Buffer.from(s.iv!, 'base64'));
  d.setAuthTag(datos.subarray(-16));
  return JSON.parse(gunzipSync(Buffer.concat([d.update(datos.subarray(0, -16)), d.final()])).toString('utf8'));
}

describe('archivo .notasc', () => {
  it('va y vuelve sin perder nada y no deja texto en claro', async () => {
    const archivo = await cifrarPaquete(ejemplo, CONTRASENA);
    expect(archivo).not.toContain('canela');
    expect(await descifrarArchivo(archivo, CONTRASENA)).toEqual(ejemplo);
  });

  it('usa una sal y un iv distintos cada vez', async () => {
    const [a, b] = await Promise.all([cifrarPaquete(ejemplo, CONTRASENA), cifrarPaquete(ejemplo, CONTRASENA)]);
    expect(JSON.parse(a).sal).not.toBe(JSON.parse(b).sal);
    expect(JSON.parse(a).iv).not.toBe(JSON.parse(b).iv);
  });

  it('distingue la contraseña incorrecta', async () => {
    const archivo = await cifrarPaquete(ejemplo, CONTRASENA);
    await expect(descifrarArchivo(archivo, 'otra contraseña')).rejects.toBeInstanceOf(ErrorContrasena);
  });

  it('acepta la contraseña escrita con las tildes compuestas o descompuestas', async () => {
    const archivo = await cifrarPaquete(ejemplo, 'canción de otoño'.normalize('NFD'));
    await expect(descifrarArchivo(archivo, 'canción de otoño'.normalize('NFC'))).resolves.toEqual(ejemplo);
  });

  it('cumple el formato del contrato en los dos sentidos', async () => {
    await expect(descifrarArchivo(cifrarSegunContrato(JSON.stringify(ejemplo), CONTRASENA), CONTRASENA)).resolves.toEqual(ejemplo);
    expect(descifrarSegunContrato(await cifrarPaquete(ejemplo, CONTRASENA), CONTRASENA)).toEqual(ejemplo);
  });

  it.each([
    ['no es JSON', 'esto no es un archivo'],
    ['es otro JSON', '{"hola":1}'],
    ['está cortado', '{"formato":"notas-c-cifrado","version":1,"kd'],
    ['pide pocas iteraciones', cifrarSegunContrato('{}', CONTRASENA, 1000)],
    ['pide demasiadas iteraciones', cifrarSegunContrato('{}', CONTRASENA).replace('"iteraciones":600000', '"iteraciones":2000000000')],
    ['tiene la sal corta', cifrarSegunContrato('{}', CONTRASENA).replace(/"sal":"[^"]+"/, '"sal":"AAAA"')],
    ['lleva datos que no son JSON', cifrarSegunContrato('no soy json', CONTRASENA)],
    ['lleva un paquete inválido', cifrarSegunContrato('{"formato":"otro"}', CONTRASENA)],
  ])('rechaza un archivo que %s', async (_, archivo) => {
    await expect(descifrarArchivo(archivo, CONTRASENA)).rejects.toBeInstanceOf(ErrorDatos);
  });

  it('detecta datos manipulados', async () => {
    const sobre = JSON.parse(await cifrarPaquete(ejemplo, CONTRASENA));
    const bytes = Buffer.from(sobre.datos, 'base64');
    bytes[5]! ^= 1;
    sobre.datos = bytes.toString('base64');
    await expect(descifrarArchivo(JSON.stringify(sobre), CONTRASENA)).rejects.toBeInstanceOf(ErrorContrasena);
  });
});

describe('scripts/cifrar.mjs', () => {
  const carpeta = mkdtempSync(join(tmpdir(), 'notas-c-'));
  afterAll(() => rmSync(carpeta, { recursive: true, force: true }));
  const ruta = (n: string) => join(carpeta, n);
  const script = (args: string[], clave: string) =>
    execFileSync(process.execPath, ['scripts/cifrar.mjs', ...args], {
      env: { ...process.env, NOTAS_CLAVE: clave },
      stdio: 'pipe',
    });

  it('cifra lo que la app abre y abre lo que la app cifra', async () => {
    writeFileSync(ruta('entrada.json'), '﻿' + JSON.stringify(ejemplo));
    script(['cifrar', ruta('entrada.json'), ruta('paquete.notasc')], CONTRASENA);
    await expect(descifrarArchivo(readFileSync(ruta('paquete.notasc'), 'utf8'), CONTRASENA)).resolves.toEqual(ejemplo);

    writeFileSync(ruta('copia.notasc'), await cifrarPaquete(ejemplo, CONTRASENA));
    script(['descifrar', ruta('copia.notasc'), ruta('salida.json')], CONTRASENA);
    expect(JSON.parse(readFileSync(ruta('salida.json'), 'utf8'))).toEqual(ejemplo);
  });

  it('falla sin escribir nada con la contraseña incorrecta', async () => {
    writeFileSync(ruta('otra.notasc'), await cifrarPaquete(ejemplo, CONTRASENA));
    expect(() => script(['descifrar', ruta('otra.notasc'), ruta('no.json')], 'contraseña equivocada')).toThrow(/Contraseña incorrecta/);
    expect(() => readFileSync(ruta('no.json'))).toThrow();
  });
});
