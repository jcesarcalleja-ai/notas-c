import { useState } from 'react';
import { useApp, type Lista } from '../app/contexto.ts';
import { mayuscula } from '../datos/nombres.ts';
import type { Ficha } from '../datos/tipos.ts';
import { Fila, Seccion, ordenar } from '../pantallas/piezas.tsx';
import { Hoja, Selector, Vacio } from '../ui/comunes.tsx';

export function HojaLista({ lista, activa }: { lista: Lista; activa: boolean }) {
  const { contenido, cerrar } = useApp();
  const [filtro, setFiltro] = useState('');
  const { titulo, ver, por, secciones, sinCiudad } = lista;
  const todas = contenido.fichas.filter(ver).sort(ordenar);

  // Only values shared by at least two entries are worth a filter.
  const cuantas = new Map<string, number>();
  if (por) for (const f of todas) if (por(f)) cuantas.set(por(f)!, (cuantas.get(por(f)!) ?? 0) + 1);
  const opciones = [...cuantas].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]);
  const elegido = opciones.some(([v]) => v === filtro) ? filtro : '';
  const visibles = elegido ? todas.filter((f) => por!(f) === elegido) : todas;

  const pintar = (fichas: Ficha[]) => (
    <ul className="tarjeta">
      {fichas.map((f) => (
        <Fila key={f.id} f={f} sinCiudad={sinCiudad} entera={!!secciones} />
      ))}
    </ul>
  );

  return (
    <Hoja titulo={titulo} alCerrar={cerrar} activa={activa} clase="lateral" volver>
      {opciones.length > 1 && (
        <Selector
          etiqueta="Filtrar"
          clase="chips"
          opciones={[['', `Todo ${todas.length}`], ...opciones.map(([v, n]) => [v, `${mayuscula(v)} ${n}`] as const)]}
          valor={elegido}
          cambiar={setFiltro}
        />
      )}
      {!visibles.length ? (
        <Vacio icono="hecho" titulo="No queda nada aquí" texto="Lo que ya habéis hecho está en su propio apartado." />
      ) : secciones ? (
        secciones.map(([nombre, es]) => {
          const suyas = visibles.filter(es);
          return suyas.length ? (
            <Seccion key={nombre} titulo={nombre}>
              {pintar(suyas)}
            </Seccion>
          ) : null;
        })
      ) : (
        pintar(visibles)
      )}
    </Hoja>
  );
}
