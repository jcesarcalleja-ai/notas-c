import { describe, expect, it } from 'vitest';
import { ErrorDatos, validarPaquete } from '../src/datos/validar.ts';
import { ficha, paquete } from './ejemplos.ts';

const con = (extra: Record<string, unknown>) => ({ ...paquete([]), fichas: [{ ...ficha('a'), ...extra }] });

describe('validación del archivo', () => {
  it('acepta una ficha completa', () => {
    const completa = ficha('r', {
      tipo: 'regalo', detalle: 'd', categoria: 'joyas', etiquetas: ['x'], favorito: true, estado: 'idea', ocasion: 'Reyes',
      precio: 12.5, enlace: 'https://example.com/x', fecha: '02-29', recurrente: 'anual', confianza: 'media', porConfirmar: true,
      origen: [{ fuente: 'tiktok', cita: 'c', autor: 'ella', fecha: '2026-01-01', url: 'http://example.com', miniatura: 'data:image/webp;base64,UklGRg==' }],
    });
    expect(validarPaquete(paquete([completa])).fichas).toEqual([completa]);
  });

  it.each<[string, Record<string, unknown>]>([
    ['un enlace javascript:', { enlace: 'javascript:alert(1)' }],
    ['un enlace data:', { enlace: 'data:text/html,hola' }],
    ['un enlace relativo', { enlace: '//example.com' }],
    ['un origen con javascript:', { origen: [{ fuente: 'tiktok', url: 'JavaScript:alert(1)' }] }],
    ['una miniatura remota', { origen: [{ fuente: 'tiktok', miniatura: 'https://example.com/a.png' }] }],
    ['una miniatura SVG', { origen: [{ fuente: 'tiktok', miniatura: 'data:image/svg+xml;base64,PHN2Zz4=' }] }],
    ['un tipo desconocido', { tipo: 'secreto' }],
    ['un estado que no es del tipo', { tipo: 'regalo', estado: 'pendiente' }],
    ['un título que no es texto', { titulo: { toString: 'x' } }],
    ['un título vacío', { titulo: '   ' }],
    ['un precio negativo', { precio: -1 }],
    ['un precio como texto', { precio: '10' }],
    ['una fecha inexistente', { fecha: '2027-02-29' }],
    ['un 30 de febrero', { fecha: '02-30' }],
    ['unas etiquetas que no son lista', { etiquetas: 'una' }],
    ['un texto enorme', { detalle: 'x'.repeat(10_000) }],
    ['una fecha de creación rota', { creado: 'ayer' }],
  ])('rechaza %s', (_, extra) => {
    expect(() => validarPaquete(con(extra))).toThrow(ErrorDatos);
  });

  it.each<[string, unknown]>([
    ['nada', null],
    ['una lista', []],
    ['otro formato', { ...paquete([]), formato: 'otro' }],
    ['una versión futura', { ...paquete([]), version: 2 }],
    ['sin fichas', { ...paquete([]), fichas: undefined }],
    ['ids repetidos', paquete([ficha('a'), ficha('a')])],
    ['un estado local roto', { ...paquete([]), local: { editadas: [1], borradas: [] } }],
  ])('rechaza %s', (_, valor) => {
    expect(() => validarPaquete(valor)).toThrow(ErrorDatos);
  });

  it('descarta campos desconocidos, también __proto__', () => {
    const malo = JSON.parse(
      '{"formato":"notas-c","version":1,"generado":"2026-01-01","perfil":{"nombre":""},"fichas":[{"id":"a","tipo":"nota","titulo":"t","creado":"2026-01-01","modificado":"2026-01-01","__proto__":{"admin":true},"html":"<img onerror=x>"}]}',
    );
    const [f] = validarPaquete(malo).fichas;
    expect(Object.keys(f!).sort()).toEqual(['creado', 'id', 'modificado', 'tipo', 'titulo']);
    expect((f as unknown as { admin?: boolean }).admin).toBeUndefined();
  });

  it('deja el HTML como texto literal', () => {
    expect(validarPaquete(con({ titulo: '<script>x()</script>' })).fichas[0]!.titulo).toBe('<script>x()</script>');
  });
});
