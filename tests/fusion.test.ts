import { describe, expect, it } from 'vitest';
import { borrarFicha, comoPaquete, contenidoVacio, fusionar, guardarFicha, recuperarFicha } from '../src/datos/fusion.ts';
import { ficha, paquete } from './ejemplos.ts';

const base = () => fusionar(contenidoVacio(), paquete([ficha('a'), ficha('b'), ficha('c')])).contenido;
const titulos = (c: ReturnType<typeof base>) => Object.fromEntries(c.fichas.map((f) => [f.id, f.titulo]));

const nuevoPaquete = paquete([
  ficha('a', { titulo: 'A del paquete', modificado: '2026-03-01T00:00:00.000Z' }),
  ficha('b', { titulo: 'B del paquete' }),
  ficha('c', { titulo: 'C del paquete' }),
  ficha('d', { titulo: 'D nueva' }),
]);

describe('fusión al importar', () => {
  it('añade lo nuevo y actualiza lo no tocado', () => {
    const { contenido, resumen } = fusionar(base(), nuevoPaquete);
    expect(titulos(contenido)).toEqual({ a: 'A del paquete', b: 'B del paquete', c: 'C del paquete', d: 'D nueva' });
    expect(resumen).toEqual({ nuevas: 1, actualizadas: 3, conservadas: 0, iguales: 0, borradas: 0 });
    expect(contenido.perfil.nombre).toBe('Cleo');
  });

  it('lo editado y lo borrado en la app ganan', () => {
    let c = guardarFicha(base(), ficha('a', { titulo: 'A mía' }));
    c = borrarFicha(c, 'b');
    const { contenido, resumen } = fusionar(c, nuevoPaquete);
    expect(titulos(contenido)).toEqual({ a: 'A mía', c: 'C del paquete', d: 'D nueva' });
    expect(resumen).toEqual({ nuevas: 1, actualizadas: 1, conservadas: 2, iguales: 0, borradas: 0 });
  });

  it('reimportar el mismo archivo no cambia nada', () => {
    const primera = fusionar(guardarFicha(base(), ficha('a', { titulo: 'A mía' })), nuevoPaquete).contenido;
    const segunda = fusionar(primera, nuevoPaquete).contenido;
    expect(segunda).toEqual(primera);
  });

  it('conserva lo creado en la app que no viene en el paquete', () => {
    const c = guardarFicha(base(), ficha('mia', { titulo: 'Solo mía' }));
    expect(titulos(fusionar(c, nuevoPaquete).contenido).mia).toBe('Solo mía');
  });

  it('se puede deshacer un borrado y después vuelve a actualizarse', () => {
    const antes = base();
    const recuperada = recuperarFicha(borrarFicha(antes, 'b'), antes.fichas[1]!);
    expect(recuperada.local.borradas).toEqual([]);
    expect(titulos(fusionar(recuperada, nuevoPaquete).contenido).b).toBe('B del paquete');
  });
});

describe('copias de seguridad', () => {
  const trabajado = () => {
    let c = fusionar(base(), nuevoPaquete).contenido;
    c = guardarFicha(c, ficha('a', { titulo: 'A mía', modificado: '2026-04-01T00:00:00.000Z' }));
    return borrarFicha(c, 'b');
  };

  it('restaura en un dispositivo vacío sin perder ediciones ni borrados', () => {
    const original = trabajado();
    const restaurado = fusionar(contenidoVacio(), comoPaquete(original)).contenido;
    expect(restaurado.fichas).toEqual(original.fichas);
    expect(restaurado.local).toEqual(original.local);
    // Deleted and edited entries stay that way when the original package arrives again.
    expect(titulos(fusionar(restaurado, nuevoPaquete).contenido)).toEqual(titulos(original));
  });

  it('sus borrados y ediciones ganan a lo no tocado', () => {
    const { contenido, resumen } = fusionar(fusionar(base(), nuevoPaquete).contenido, comoPaquete(trabajado()));
    expect(titulos(contenido)).toEqual({ a: 'A mía', c: 'C del paquete', d: 'D nueva' });
    expect(resumen.borradas).toBe(1);
  });

  it('una copia antigua no pisa una edición posterior', () => {
    const copia = comoPaquete(trabajado());
    const despues = guardarFicha(trabajado(), ficha('a', { titulo: 'A más nueva', modificado: '2026-05-01T00:00:00.000Z' }));
    expect(titulos(fusionar(despues, copia).contenido).a).toBe('A más nueva');
  });

  it('el borrado de una copia no elimina lo editado aquí', () => {
    const c = guardarFicha(base(), ficha('b', { titulo: 'B mía' }));
    expect(titulos(fusionar(c, comoPaquete(trabajado())).contenido).b).toBe('B mía');
  });
});
