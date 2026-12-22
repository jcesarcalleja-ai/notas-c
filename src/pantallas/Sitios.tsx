import { useApp, useRecordado } from '../app/contexto.ts';
import { useMarcarHecho } from '../app/marcar.ts';
import { formatearFecha } from '../datos/fechas.ts';
import { NOMBRE_VALORACION, VER_EN, estadoDe, mayuscula, nombreEstado, textoYa } from '../datos/nombres.ts';
import type { Ficha } from '../datos/tipos.ts';
import { Selector, Vacio } from '../ui/comunes.tsx';
import { Icono } from '../ui/Icono.tsx';
import { Cabecera, Marcas } from './piezas.tsx';

export function enlaceMapa(f: Ficha): string {
  const consulta = f.mapa || [f.titulo, f.ciudad, f.pais].filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(consulta)}`;
}

/** Restaurants, plans, trips and films share the same card. */
function Tarjeta({ f }: { f: Ficha }) {
  const { abrir } = useApp();
  const marcar = useMarcarHecho();
  const fuente = f.origen?.find((o) => o.url);
  const miniatura = f.origen?.find((o) => o.miniatura)?.miniatura;
  const estado = estadoDe(f);
  const lugar = [f.cocina && mayuscula(f.cocina), f.ciudad, f.tipo === 'viaje' && f.pais].filter(Boolean).join(' · ');
  const conMapa = f.tipo === 'restaurante' || !!f.mapa;
  return (
    <li className={`sitio sitio-${f.tipo}`}>
      <button type="button" className="sitio-abrir" onClick={() => abrir({ v: 'ficha', id: f.id })}>
        {miniatura && <img src={miniatura} alt="" width="64" height="84" loading="lazy" />}
        <span className="sitio-texto">
          {lugar && <span className="fila-tipo">{lugar}</span>}
          <span className="etiqueta-titulo">{f.titulo}</span>
          {f.detalle && <span className="fila-detalle">{f.detalle}</span>}
          <span className="marcas">
            {estado !== 'pendiente' && (
              <span className={`estado estado-${estado}`}>
                {[nombreEstado(f.tipo, estado), f.hechoEl && formatearFecha(f.hechoEl), f.valoracion && NOMBRE_VALORACION[f.valoracion]].filter(Boolean).join(' · ')}
              </span>
            )}
          </span>
          <Marcas f={f} />
        </span>
      </button>
      {(conMapa || fuente) && (
        <div className="sitio-pie">
          {conMapa && (
            <a href={enlaceMapa(f)} target="_blank" rel="noopener noreferrer">
              <Icono n="mapa" t={18} /> Mapa
            </a>
          )}
          {fuente && (
            <a href={fuente.url} target="_blank" rel="noopener noreferrer">
              <Icono n="enlace" t={18} /> {VER_EN[fuente.fuente]}
            </a>
          )}
        </div>
      )}
      {estado === 'pendiente' && (
        <button type="button" className="sitio-ya" onClick={() => void marcar(f)}>
          <Icono n="hecho" t={18} /> {textoYa(f.tipo)}
        </button>
      )}
    </li>
  );
}

const FILTROS_RESTAURANTE = [
  ['pendiente', 'Pendientes'],
  ['hecho', 'Visitados'],
  ['', 'Todos'],
] as const;

const unicos = (valores: (string | undefined)[]) => [...new Set(valores.filter((v): v is string => !!v))].sort((a, b) => a.localeCompare(b, 'es'));

/** What was done most recently comes first; everything else by favourite and title. */
const ordenar = (a: Ficha, b: Ficha) => (b.hechoEl ?? '').localeCompare(a.hechoEl ?? '') || Number(!!b.favorito) - Number(!!a.favorito) || a.titulo.localeCompare(b.titulo, 'es');

export function Comer() {
  const { contenido, abrir } = useApp();
  const [estado, setEstado] = useRecordado<string>('comer', 'pendiente');
  const [ciudad, setCiudad] = useRecordado('comer-ciudad', '');
  const [cocina, setCocina] = useRecordado('comer-cocina', '');
  const todos = contenido.fichas.filter((f) => f.tipo === 'restaurante');
  const ciudades = unicos(todos.map((f) => f.ciudad));
  const cocinas = unicos(todos.map((f) => f.cocina));
  const c = ciudades.includes(ciudad) ? ciudad : '';
  const k = cocinas.includes(cocina) ? cocina : '';
  const visibles = todos
    .filter((f) => (!estado || estadoDe(f) === estado) && (!c || f.ciudad === c) && (!k || f.cocina === k))
    .sort(ordenar);

  return (
    <>
      <Cabecera titulo="Restaurantes" sobre="Dónde comer" />
      <Selector etiqueta="Estado" opciones={FILTROS_RESTAURANTE} valor={estado} cambiar={setEstado} />
      <div className="filtros">
        <select aria-label="Ciudad" value={c} onChange={(e) => setCiudad(e.target.value)}>
          <option value="">Ciudad: todas</option>
          {ciudades.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select aria-label="Cocina" value={k} onChange={(e) => setCocina(e.target.value)}>
          <option value="">Cocina: todas</option>
          {cocinas.map((x) => (
            <option key={x} value={x}>
              {mayuscula(x)}
            </option>
          ))}
        </select>
      </div>
      {visibles.length ? (
        <>
          <p className="recuento" aria-live="polite">
            {visibles.length} {visibles.length === 1 ? 'restaurante' : 'restaurantes'}
          </p>
          <ul className="rejilla">
            {visibles.map((f) => (
              <Tarjeta key={f.id} f={f} />
            ))}
          </ul>
        </>
      ) : (
        <Vacio
          icono="comer"
          titulo={todos.length ? 'Nada con esos filtros' : 'Sin restaurantes todavía'}
          texto={todos.length ? 'Prueba con otra ciudad, otra cocina u otro estado.' : 'Guarda aquí ese sitio que visteis y queréis probar.'}
        >
          {!todos.length && (
            <button type="button" className="boton principal" onClick={() => abrir({ v: 'captura', tipo: 'restaurante' })}>
              Apuntar un sitio
            </button>
          )}
        </Vacio>
      )}
    </>
  );
}

const CLASES = [
  ['plan', 'Planes'],
  ['viaje', 'Viajes'],
  ['ver', 'Para ver'],
] as const;
type Clase = (typeof CLASES)[number][0];

const TEXTOS: Record<Clase, { titulo: string; vacio: string; idea: string }> = {
  plan: { titulo: 'Planes', vacio: 'Sin planes todavía', idea: 'Un concierto, una ruta, una tarde distinta. Que no se quede en idea.' },
  viaje: { titulo: 'Viajes', vacio: 'Sin viajes todavía', idea: 'Ese lugar al que un día queréis ir.' },
  ver: { titulo: 'Pelis y series', vacio: 'Nada para ver todavía', idea: 'Esa peli o serie que tenéis a medias o que os han recomendado.' },
};

const filtrosDe = (clase: Clase) =>
  [
    ['pendiente', 'Pendientes'],
    ['hecho', clase === 'ver' ? 'Vistas' : 'Hechos'],
    ['', 'Todos'],
  ] as const;

export function Planes() {
  const { contenido, abrir } = useApp();
  const [clase, setClase] = useRecordado<Clase>('planes-clase', 'plan');
  const [estado, setEstado] = useRecordado<string>('planes', 'pendiente');
  const todos = contenido.fichas.filter((f) => f.tipo === clase);
  const visibles = todos.filter((f) => !estado || estadoDe(f) === estado).sort(ordenar);

  return (
    <>
      <Cabecera titulo={TEXTOS[clase].titulo} sobre="Para hacer juntos" />
      <Selector etiqueta="Tipo" clase="pestanillas" opciones={CLASES} valor={clase} cambiar={setClase} />
      <Selector etiqueta="Estado" opciones={filtrosDe(clase)} valor={estado} cambiar={setEstado} />
      {visibles.length ? (
        <ul className="rejilla">
          {visibles.map((f) => (
            <Tarjeta key={f.id} f={f} />
          ))}
        </ul>
      ) : (
        <Vacio
          icono="planes"
          titulo={todos.length ? 'Nada en este apartado' : TEXTOS[clase].vacio}
          texto={TEXTOS[clase].idea}
        >
          {!todos.length && (
            <button type="button" className="boton principal" onClick={() => abrir({ v: 'captura', tipo: clase })}>
              Apuntar
            </button>
          )}
        </Vacio>
      )}
    </>
  );
}
