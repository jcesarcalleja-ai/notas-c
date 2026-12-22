import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { leer } from '../src/datos/almacen.ts';
import { ErrorPin, abrirBoveda, cambiarPin, crearBoveda, esperaRestante, existeBoveda, guardar } from '../src/datos/boveda.ts';
import { guardarFicha } from '../src/datos/fusion.ts';
import { ficha } from './ejemplos.ts';

const PIN = '482915';

async function vaciar() {
  const db = await new Promise<IDBDatabase>((ok) => {
    const p = indexedDB.open('notas-c', 1);
    p.onupgradeneeded = () => p.result.createObjectStore('kv');
    p.onsuccess = () => ok(p.result);
  });
  await new Promise((ok) => {
    const tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').clear();
    tx.oncomplete = ok;
  });
  db.close();
}

async function fallar(veces: number) {
  for (let i = 0; i < veces; i++) {
    await abrirBoveda('000000').catch(() => undefined);
    vi.advanceTimersByTime(await esperaRestante());
  }
}

describe('bóveda del dispositivo', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    await vaciar();
  });
  afterEach(() => vi.useRealTimers());

  it('guarda cifrado y lo recupera con el PIN', async () => {
    const s = await crearBoveda(PIN);
    await guardar(s, (c) => guardarFicha(c, ficha('a', { titulo: 'Secreto muy reconocible' })));
    expect((await abrirBoveda(PIN)).contenido.fichas[0]!.titulo).toBe('Secreto muy reconocible');

    const enDisco = JSON.stringify(
      await Promise.all(['cofre', 'datos', 'intentos'].map((k) => leer(k))),
      (_, v) => (v instanceof Uint8Array ? Buffer.from(v).toString('latin1') : v),
    );
    expect(enDisco).not.toContain('reconocible');
    expect(enDisco).not.toContain(PIN);
  });

  it('la clave del dispositivo no se puede extraer', async () => {
    await crearBoveda(PIN);
    const equipo = (await leer<CryptoKey>('equipo'))!;
    expect(equipo.extractable).toBe(false);
    await expect(crypto.subtle.exportKey('raw', equipo)).rejects.toThrow();
  });

  it('retrasa cada vez más, aunque se recargue, y nunca borra nada', async () => {
    await crearBoveda(PIN);
    await fallar(2);
    expect(await esperaRestante()).toBe(0);
    await abrirBoveda('000000').catch(() => undefined);
    const tercera = await esperaRestante();
    expect(tercera).toBeGreaterThan(0);

    // A reload keeps nothing in memory: the delay comes from the database.
    vi.resetModules();
    const recargada = await import('../src/datos/boveda.ts');
    expect(await recargada.esperaRestante()).toBe(tercera);
    await expect(recargada.abrirBoveda(PIN)).rejects.toMatchObject({ espera: tercera });

    vi.advanceTimersByTime(tercera);
    await abrirBoveda('000000').catch(() => undefined);
    expect(await esperaRestante()).toBeGreaterThan(tercera);

    vi.advanceTimersByTime(await esperaRestante());
    await expect(abrirBoveda(PIN)).resolves.toBeDefined();
    expect(await esperaRestante()).toBe(0);
    expect(await existeBoveda()).toBe(true);
  });

  it('cambia el PIN sin tocar los datos', async () => {
    const s = await crearBoveda(PIN);
    await guardar(s, (c) => guardarFicha(c, ficha('a')));
    await expect(cambiarPin('111111', '222222')).rejects.toBeInstanceOf(ErrorPin);
    await cambiarPin(PIN, '222222');
    await expect(abrirBoveda(PIN)).rejects.toBeInstanceOf(ErrorPin);
    expect((await abrirBoveda('222222')).contenido.fichas).toHaveLength(1);
  });

  it('no pisa lo que se guardó desde otra pestaña', async () => {
    const una = await crearBoveda(PIN);
    const otra = await abrirBoveda(PIN);
    await guardar(una, (c) => guardarFicha(c, ficha('a')));
    await guardar(otra, (c) => guardarFicha(c, ficha('b')));
    expect((await abrirBoveda(PIN)).contenido.fichas.map((f) => f.id)).toEqual(['a', 'b']);
  });

  it('no crea una segunda bóveda encima de la primera', async () => {
    await crearBoveda(PIN);
    await expect(crearBoveda('999999')).rejects.toThrow();
    await expect(abrirBoveda(PIN)).resolves.toBeDefined();
  });
});
