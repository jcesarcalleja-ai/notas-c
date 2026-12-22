import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { abrirBoveda, crearBoveda, guardar } from '../src/datos/boveda.ts';
import { borrarFicha, comoPaquete, contenidoVacio, fusionar, guardarFicha, type Contenido } from '../src/datos/fusion.ts';
import { leerPrecio } from '../src/datos/nombres.ts';
import { cifrarPaquete, descifrarArchivo } from '../src/datos/notasc.ts';
import { ErrorDatos } from '../src/datos/validar.ts';
import { CONTRASENA, ficha } from './ejemplos.ts';

const restaurar = async (c: Contenido) =>
  fusionar(contenidoVacio(), await descifrarArchivo(await cifrarPaquete(comoPaquete(c), CONTRASENA), CONTRASENA)).contenido;

describe('todo lo que la app guarda se puede restaurar', () => {
  it('admite enlaces de tienda muy largos', async () => {
    const enlace = 'https://tienda.example.com/item?spm=' + 'a'.repeat(5000);
    expect((await restaurar(guardarFicha(contenidoVacio(), ficha('a', { enlace })))).fichas[0]!.enlace).toBe(enlace);
  });

  it('no guarda lo que una copia no podría restaurar', () => {
    const etiquetas = Array.from({ length: 51 }, (_, i) => `e${i}`);
    expect(() => guardarFicha(contenidoVacio(), ficha('a', { etiquetas }))).toThrow(ErrorDatos);
    expect(() => guardarFicha(contenidoVacio(), ficha('a', { enlace: 'https://example.com/' + 'a'.repeat(9000) }))).toThrow(ErrorDatos);
  });

  it('conserva la ficha borrada en una pestaña y guardada después en otra', async () => {
    const a = await guardar(await crearBoveda('482915'), (c) => guardarFicha(c, ficha('x')));
    await guardar(await abrirBoveda('482915'), (c) => borrarFicha(c, 'x'));
    const despues = await guardar(a, (c) => guardarFicha(c, ficha('x', { titulo: 'Editada después' })));
    expect((await restaurar(despues.contenido)).fichas.map((f) => f.titulo)).toEqual(['Editada después']);
  });
});

it.each([
  ['1.200', 1200],
  ['1.200,50', 1200.5],
  ['12,5', 12.5],
  ['12.5', 12.5],
  ['24,95 €', 24.95],
])('lee el precio %s', (t, n) => expect(leerPrecio(t)).toBe(n));
