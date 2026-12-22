import { useApp } from '../app/contexto.ts';
import { mayuscula } from '../datos/nombres.ts';
import { CATEGORIAS, type Ficha, type Tipo } from '../datos/tipos.ts';
import { Vacio } from '../ui/comunes.tsx';
import { Cabecera, Fila, Grupo, Seccion, ordenar } from './piezas.tsx';

const EMOJI: Record<string, string> = {
  comida: '🍝', bebida: '☕️', ropa: '👗', belleza: '💄', perfume: '🌸', joyas: '💍', música: '🎧', 'series y cine': '🍿',
  libros: '📚', aficiones: '🎨', animales: '🐴', flores: '💐', casa: '🏡', lugares: '📍', detalles: '💌', otros: '✨',
};
const DATOS = [
  ['cuidado', 'Para cuidarla', '🫶'],
  ['talla', 'Tallas', '📏'],
  ['persona', 'Su gente', '👯'],
  ['nota', 'Notas', '📝'],
] as const;

const esGusto = (f: Ficha) => f.tipo === 'gusto' || f.tipo === 'no_gusto';
const categoriaDe = (f: Ficha) => f.categoria || 'otros';
const deTipo = (t: Tipo) => (f: Ficha) => f.tipo === t;
const SECCIONES = [
  ['Le gusta', deTipo('gusto')],
  ['No le gusta', deTipo('no_gusto')],
] as const;

export function Ella() {
  const { contenido, abrir } = useApp();
  const gustos = contenido.fichas.filter(esGusto);
  const propias = [...new Set(gustos.map(categoriaDe))].filter((c) => !(CATEGORIAS as readonly string[]).includes(c)).sort();
  const categorias = [...CATEGORIAS, ...propias];
  const mejores = gustos.filter((f) => f.tipo === 'gusto' && f.favorito).sort(ordenar).slice(0, 4);

  return (
    <>
      <Cabecera titulo={contenido.perfil.nombre || 'Ella'} />
      {!gustos.length && (
        <Vacio icono="ella" titulo="Aún no hay nada aquí" texto="Esa canción, ese postre, esa flor. Apúntalo antes de que se olvide.">
          <button type="button" className="boton principal" onClick={() => abrir({ v: 'captura', tipo: 'gusto' })}>
            Apuntar
          </button>
        </Vacio>
      )}
      {mejores.length > 0 && (
        <Seccion titulo="Con esto aciertas">
          <ul className="tarjeta">
            {mejores.map((f) => (
              <Fila key={f.id} f={f} />
            ))}
          </ul>
        </Seccion>
      )}
      {gustos.length > 0 && (
        <Seccion titulo="Gustos por tema">
          <ul className="tarjeta">
            {categorias.map((c) => (
              <Grupo
                key={c}
                emoji={EMOJI[c] ?? '✨'}
                lista={{ titulo: mayuscula(c), ver: (f) => esGusto(f) && categoriaDe(f) === c, secciones: SECCIONES }}
              />
            ))}
          </ul>
        </Seccion>
      )}
      {contenido.fichas.some((f) => DATOS.some(([t]) => t === f.tipo)) && (
        <Seccion titulo="Sobre ella">
          <ul className="tarjeta">
            {DATOS.map(([tipo, titulo, emoji]) => (
              <Grupo key={tipo} emoji={emoji} lista={{ titulo, ver: deTipo(tipo), secciones: [[titulo, () => true]] }} />
            ))}
          </ul>
        </Seccion>
      )}
    </>
  );
}
