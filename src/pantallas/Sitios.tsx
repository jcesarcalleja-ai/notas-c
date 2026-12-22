import { useApp } from '../app/contexto.ts';
import { estadoDe } from '../datos/nombres.ts';
import type { Ficha, Tipo } from '../datos/tipos.ts';
import { Vacio } from '../ui/comunes.tsx';
import { Cabecera, Fila, Grupo, Seccion, ordenar, repetidos } from './piezas.tsx';

const MEJORES = 5;
/** Cities with fewer entries than this share one group. */
const CIUDAD_PROPIA = 3;

export function enlaceMapa(f: Ficha): string {
  const consulta = f.mapa || [f.titulo, f.ciudad, f.pais].filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(consulta)}`;
}

const en = (tipo: Tipo, estado: string) => (f: Ficha) => f.tipo === tipo && estadoDe(f) === estado;

function ciudadesDe(fichas: Ficha[]): string[] {
  const cuenta = new Map<string, number>();
  for (const f of fichas) if (f.ciudad) cuenta.set(f.ciudad, (cuenta.get(f.ciudad) ?? 0) + 1);
  return [...cuenta].filter(([, n]) => n >= CIUDAD_PROPIA).sort((a, b) => b[1] - a[1]).map(([c]) => c);
}

export function Comer() {
  const { contenido, abrir } = useApp();
  const porProbar = en('restaurante', 'pendiente');
  const pendientes = contenido.fichas.filter(porProbar);
  const mejores = repetidos(pendientes).slice(0, MEJORES);
  const ciudades = ciudadesDe(pendientes);

  return (
    <>
      <Cabecera titulo="Comer" nota={pendientes.length ? `${pendientes.length} sitios por probar` : undefined} />
      {!contenido.fichas.some((f) => f.tipo === 'restaurante') && (
        <Vacio icono="comer" titulo="Sin restaurantes todavía" texto="Guarda aquí ese sitio que visteis y queréis probar.">
          <button type="button" className="boton principal" onClick={() => abrir({ v: 'captura', tipo: 'restaurante' })}>
            Apuntar un sitio
          </button>
        </Vacio>
      )}
      {pendientes.length > 0 && (
        <Seccion titulo="Elige ciudad">
          <ul className="tarjeta">
            {ciudades.map((c) => (
              <Grupo key={c} emoji="📍" lista={{ titulo: c, ver: (f) => porProbar(f) && f.ciudad === c, por: (f) => f.cocina, sinCiudad: true }} />
            ))}
            <Grupo
              emoji="🗺️"
              lista={{ titulo: ciudades.length ? 'Otros sitios' : 'Todos', ver: (f) => porProbar(f) && !ciudades.includes(f.ciudad ?? ''), por: (f) => f.pais }}
            />
          </ul>
        </Seccion>
      )}
      {mejores.length > 0 && (
        <Seccion titulo="Los que más te ha mandado">
          <ul className="tarjeta">
            {mejores.map((f) => (
              <Fila key={f.id} f={f} />
            ))}
          </ul>
        </Seccion>
      )}
      {contenido.fichas.some(en('restaurante', 'hecho')) && (
        <Seccion titulo="Hecho">
          <ul className="tarjeta">
            <Grupo emoji="✅" lista={{ titulo: 'Ya habéis ido', ver: en('restaurante', 'hecho'), por: (f) => f.ciudad }} />
          </ul>
        </Seccion>
      )}
    </>
  );
}

export function Planes() {
  const { contenido, abrir } = useApp();
  const plan = en('plan', 'pendiente');
  const planes = contenido.fichas.filter(plan).sort(ordenar);
  const ciudades = ciudadesDe(planes);
  const hechas = (f: Ficha) => (f.tipo === 'plan' || f.tipo === 'viaje' || f.tipo === 'ver') && estadoDe(f) === 'hecho';
  const hayAlgo = contenido.fichas.some((f) => f.tipo === 'plan' || f.tipo === 'viaje' || f.tipo === 'ver');

  return (
    <>
      <Cabecera titulo="Planes" />
      {!hayAlgo && (
        <Vacio icono="planes" titulo="Sin planes todavía" texto="Un concierto, una ruta, una peli a medias. Que no se quede en idea.">
          <button type="button" className="boton principal" onClick={() => abrir({ v: 'captura', tipo: 'plan' })}>
            Apuntar
          </button>
        </Vacio>
      )}
      {hayAlgo && (
        <Seccion titulo="¿Qué os apetece?">
          <ul className="tarjeta">
            <Grupo emoji="🏠" lista={{ titulo: 'En casa o donde sea', ver: (f) => plan(f) && !f.ciudad }} />
            {ciudades.map((c) => (
              <Grupo key={c} emoji="📍" lista={{ titulo: `En ${c}`, ver: (f) => plan(f) && f.ciudad === c, sinCiudad: true }} />
            ))}
            <Grupo emoji="🗺️" lista={{ titulo: 'En otros sitios', ver: (f) => plan(f) && !!f.ciudad && !ciudades.includes(f.ciudad) }} />
            <Grupo emoji="✈️" lista={{ titulo: 'Viajes', ver: en('viaje', 'pendiente'), por: (f) => f.pais }} />
            <Grupo emoji="🍿" lista={{ titulo: 'Pelis y series', ver: en('ver', 'pendiente') }} />
          </ul>
        </Seccion>
      )}
      {planes.length > 0 && (
        <Seccion titulo="Para empezar">
          <ul className="tarjeta">
            {planes.slice(0, MEJORES).map((f) => (
              <Fila key={f.id} f={f} />
            ))}
          </ul>
        </Seccion>
      )}
      {contenido.fichas.some(hechas) && (
        <Seccion titulo="Hecho">
          <ul className="tarjeta">
            <Grupo emoji="✅" lista={{ titulo: 'Ya lo habéis hecho', ver: hechas }} />
          </ul>
        </Seccion>
      )}
    </>
  );
}
