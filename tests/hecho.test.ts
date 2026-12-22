import { describe, expect, it } from 'vitest';
import { contenidoVacio, guardarFicha } from '../src/datos/fusion.ts';
import { textoYa } from '../src/datos/nombres.ts';
import { ErrorDatos, validarFicha } from '../src/datos/validar.ts';
import { ficha } from './ejemplos.ts';

describe('marcar como hecho', () => {
  it('guarda el día y la valoración', () => {
    const c = guardarFicha(contenidoVacio(), ficha('a', { tipo: 'plan', estado: 'hecho', hechoEl: '2026-03-04', valoracion: 'repetir' }));
    expect(c.fichas[0]).toMatchObject({ estado: 'hecho', hechoEl: '2026-03-04', valoracion: 'repetir' });
  });

  it('al volver a pendiente olvida el día y la valoración', () => {
    const f = validarFicha(ficha('a', { tipo: 'ver', estado: 'pendiente', hechoEl: '2026-03-04', valoracion: 'bien' }));
    expect(f).not.toHaveProperty('hechoEl');
    expect(f).not.toHaveProperty('valoracion');
  });

  it.each(['03-04', '2026-02-30', 'ayer'])('rechaza el día %s', (hechoEl) => {
    expect(() => validarFicha(ficha('a', { tipo: 'plan', estado: 'hecho', hechoEl }))).toThrow(ErrorDatos);
  });

  it('usa las palabras de cada tipo', () => {
    expect([textoYa('restaurante'), textoYa('viaje'), textoYa('plan'), textoYa('ver')]).toEqual([
      'Ya hemos ido', 'Ya hemos ido', 'Ya lo hemos hecho', 'Ya lo hemos visto',
    ]);
  });
});

describe('propuestas de regalo', () => {
  const compras = [{ nombre: 'Cuaderno', precio: 9.5, enlace: 'https://example.com/c' }, { nombre: 'Lápices' }];

  it('conserva la lista de la compra', () => {
    expect(validarFicha(ficha('a', { tipo: 'regalo', compras })).compras).toEqual(compras);
  });

  it.each([[{ nombre: 'x', enlace: 'javascript:alert(1)' }], [{ nombre: 'x', precio: -1 }], [{ precio: 3 }]])('rechaza %j', (mala) => {
    expect(() => validarFicha(ficha('a', { tipo: 'regalo', compras: [mala as never] }))).toThrow(ErrorDatos);
  });
});
