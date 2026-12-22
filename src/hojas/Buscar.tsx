import { useDeferredValue, useMemo, useState } from 'react';
import { useApp } from '../app/contexto.ts';
import { buscar, indexar } from '../datos/buscar.ts';
import { Hoja, Vacio } from '../ui/comunes.tsx';
import { Fila } from '../pantallas/piezas.tsx';

const MAXIMO = 100;

export function HojaBuscar({ activa }: { activa: boolean }) {
  const { contenido, cerrar } = useApp();
  const [consulta, setConsulta] = useState('');
  const diferida = useDeferredValue(consulta);
  const indice = useMemo(() => indexar(contenido.fichas), [contenido.fichas]);
  const resultados = useMemo(() => buscar(indice, diferida), [indice, diferida]);

  return (
    <Hoja titulo="Buscar" alCerrar={cerrar} activa={activa} clase="buscador">
      <input
        data-foco
        type="search"
        aria-label="Buscar en todas las notas"
        placeholder="Perfume, japonés, cumpleaños…"
        autoComplete="off"
        autoCapitalize="none"
        enterKeyHint="search"
        value={consulta}
        onChange={(e) => setConsulta(e.target.value)}
      />
      {!diferida.trim() ? (
        <p className="hueco">Busca en todo: títulos, detalles, citas, ciudades, etiquetas…</p>
      ) : resultados.length ? (
        <>
          <p className="recuento" aria-live="polite">
            {resultados.length} {resultados.length === 1 ? 'resultado' : 'resultados'}
          </p>
          <ul className="lista rayada">
            {resultados.slice(0, MAXIMO).map((f) => (
              <Fila key={f.id} f={f} conTipo />
            ))}
          </ul>
          {resultados.length > MAXIMO && <p className="hueco">Hay más. Añade otra palabra para afinar.</p>}
        </>
      ) : (
        <Vacio icono="buscar" titulo="Nada por aquí" texto={`No hay nada que coincida con «${diferida.trim()}».`} />
      )}
    </Hoja>
  );
}
