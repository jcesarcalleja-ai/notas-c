import { useApp } from '../app/contexto.ts';
import { estadoDe, formatearPrecio, mayuscula } from '../datos/nombres.ts';
import type { Ficha } from '../datos/tipos.ts';
import { Vacio } from '../ui/comunes.tsx';
import { Cabecera, Fila, Grupo, Seccion, esPropuesta, ordenar } from './piezas.tsx';

const EMOJI: Record<string, string> = {
  ropa: '👗', belleza: '💄', joyas: '💍', detalles: '💌', comida: '🍫', aficiones: '🎨', música: '🎧', libros: '📚', casa: '🏡', perfume: '🌸', flores: '💐',
};
const MEJORES = 6;

const enEstado = (e: string) => (f: Ficha) => f.tipo === 'regalo' && estadoDe(f) === e;
const temaDe = (f: Ficha) => f.categoria || 'otros';

export function Regalos() {
  const { contenido, abrir } = useApp();
  const regalos = contenido.fichas.filter((f) => f.tipo === 'regalo');
  const propuestas = regalos.filter(esPropuesta);
  const ideas = regalos.filter((f) => enEstado('idea')(f) && !esPropuesta(f)).sort(ordenar);
  const comprados = regalos.filter(enEstado('comprado')).sort(ordenar);
  const gastado = regalos.filter((f) => !enEstado('idea')(f) && !enEstado('descartado')(f)).reduce((s, f) => s + (f.precio ?? 0), 0);
  const cuantas = (t: string) => ideas.filter((f) => temaDe(f) === t).length;
  const temas = [...new Set(ideas.map(temaDe))].sort((a, b) => Number(a === 'otros') - Number(b === 'otros') || cuantas(b) - cuantas(a));

  return (
    <>
      <Cabecera titulo="Regalos" nota={gastado > 0 ? `Total gastado: ${formatearPrecio(gastado)}` : undefined} />
      {!regalos.length && (
        <Vacio icono="regalos" titulo="Sin ideas por ahora" texto="Cuando diga que le gustaría algo, apúntalo aquí.">
          <button type="button" className="boton principal" onClick={() => abrir({ v: 'captura', tipo: 'regalo' })}>
            Apuntar una idea
          </button>
        </Vacio>
      )}
      {propuestas.length > 0 && (
        <Seccion titulo="Propuestas listas">
          <ul className="tarjeta">
            {propuestas.map((f) => (
              <Fila key={f.id} f={f} />
            ))}
          </ul>
        </Seccion>
      )}
      {comprados.length > 0 && (
        <Seccion titulo="Comprado, sin entregar">
          <ul className="tarjeta">
            {comprados.map((f) => (
              <Fila key={f.id} f={f} />
            ))}
          </ul>
        </Seccion>
      )}
      {ideas.length > 0 && (
        <Seccion titulo="Mejores ideas">
          <ul className="tarjeta">
            {ideas.slice(0, MEJORES).map((f) => (
              <Fila key={f.id} f={f} />
            ))}
          </ul>
        </Seccion>
      )}
      {ideas.length > MEJORES && (
        <Seccion titulo="Todas las ideas">
          <ul className="tarjeta">
            {temas.map((t) => (
              <Grupo key={t} emoji={EMOJI[t] ?? '🎁'} lista={{ titulo: mayuscula(t), ver: (f) => enEstado('idea')(f) && !esPropuesta(f) && temaDe(f) === t }} />
            ))}
          </ul>
        </Seccion>
      )}
      {regalos.some((f) => enEstado('regalado')(f) || enEstado('descartado')(f)) && (
        <Seccion titulo="Para no repetir">
          <ul className="tarjeta">
            <Grupo emoji="✅" lista={{ titulo: 'Ya regalado', ver: enEstado('regalado') }} />
            <Grupo emoji="🚫" lista={{ titulo: 'Mejor no: ya lo tiene', ver: enEstado('descartado') }} />
          </ul>
        </Seccion>
      )}
    </>
  );
}
