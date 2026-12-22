import { describe, expect, it } from 'vitest';
import { buscar, indexar } from '../src/datos/buscar.ts';
import { ficha } from './ejemplos.ts';

const fichas = [
  ficha('a', { titulo: 'Música de cámara', categoria: 'música' }),
  ficha('b', { tipo: 'restaurante', titulo: 'La Higuera Azul', ciudad: 'Puerto Lanza', cocina: 'japonesa', estado: 'hecho' }),
  ficha('c', { titulo: 'Flores secas', etiquetas: ['salón'], origen: [{ fuente: 'whatsapp', cita: 'me chiflan las peonías', autor: 'ella' }] }),
];
const ids = (q: string) => buscar(indexar(fichas), q).map((f) => f.id);

describe('búsqueda', () => {
  it.each([
    ['MUSICA', ['a']],
    ['música', ['a']],
    ['peonias', ['c']],
    ['salon', ['c']],
    ['japon lanza', ['b']],
    ['visitado', ['b']],
    ['restaurante', ['b']],
    ['higuera inexistente', []],
    ['   ', []],
  ])('«%s»', (q, esperado) => {
    expect(ids(q)).toEqual(esperado);
  });

  it('pone delante las coincidencias en el título', () => {
    const lista = [ficha('x', { titulo: 'Otra cosa', detalle: 'con canela' }), ficha('y', { titulo: 'Canela en rama' })];
    expect(buscar(indexar(lista), 'canela').map((f) => f.id)).toEqual(['y', 'x']);
  });

  it('responde rápido con 2.000 fichas', () => {
    const muchas = Array.from({ length: 2000 }, (_, i) =>
      ficha(String(i), { titulo: `Detalle número ${i}`, detalle: 'Un texto algo más largo para que pese. '.repeat(4) }),
    );
    const indice = indexar(muchas);
    const inicio = performance.now();
    for (let i = 0; i < 20; i++) buscar(indice, 'numero 19');
    expect((performance.now() - inicio) / 20).toBeLessThan(60);
  });
});
