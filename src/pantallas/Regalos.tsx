import { useApp, useRecordado } from '../app/contexto.ts';
import { estadoDe, formatearPrecio } from '../datos/nombres.ts';
import { OCASIONES, type Ficha } from '../datos/tipos.ts';
import { Selector, Vacio } from '../ui/comunes.tsx';
import { Icono } from '../ui/Icono.tsx';
import { Cabecera, Marcas } from './piezas.tsx';

const ESTADOS = [
  ['idea', 'Ideas'],
  ['comprado', 'Comprados'],
  ['regalado', 'Regalados'],
  ['descartado', 'Descartados'],
] as const;
type Estado = (typeof ESTADOS)[number][0];

const VACIOS: Record<Estado, [string, string]> = {
  idea: ['Sin ideas por ahora', 'Cuando diga que le gustaría algo, apúntalo aquí.'],
  comprado: ['Nada comprado sin entregar', 'Lo que compres y aún no hayas dado aparecerá aquí.'],
  regalado: ['Todavía no hay regalos hechos', 'Aquí quedará lo ya regalado, para no repetir.'],
  descartado: ['Nada descartado', 'Las ideas que dejes de lado se guardan aquí.'],
};

function Etiqueta({ f }: { f: Ficha }) {
  const { abrir } = useApp();
  return (
    <li>
      <button type="button" className="etiqueta" onClick={() => abrir({ v: 'ficha', id: f.id })}>
        <span className="etiqueta-texto">
          {f.ocasion && <span className="fila-tipo">{f.ocasion}</span>}
          <span className="etiqueta-titulo">{f.titulo}</span>
          {f.detalle && <span className="fila-detalle">{f.detalle}</span>}
          <Marcas f={f} />
        </span>
        <span className="etiqueta-precio">
          {f.precio != null ? formatearPrecio(f.precio) : ''}
          {f.enlace && <Icono n="enlace" t={16} />}
        </span>
      </button>
    </li>
  );
}

export function Regalos() {
  const { contenido, abrir } = useApp();
  const [estado, setEstado] = useRecordado<Estado>('regalos', 'idea');
  const [ocasion, setOcasion] = useRecordado('regalos-ocasion', '');
  const regalos = contenido.fichas.filter((f) => f.tipo === 'regalo');
  const gastado = regalos
    .filter((f) => estadoDe(f) === 'comprado' || estadoDe(f) === 'regalado')
    .reduce((s, f) => s + (f.precio ?? 0), 0);
  const delEstado = regalos.filter((f) => estadoDe(f) === estado);
  const presentes = new Set(delEstado.flatMap((f) => f.ocasion ?? []));
  const ocasiones = [...OCASIONES.filter((o) => presentes.delete(o)), ...presentes];
  const elegida = ocasiones.includes(ocasion) ? ocasion : '';
  const visibles = delEstado
    .filter((f) => !elegida || f.ocasion === elegida)
    .sort((a, b) => Number(!!b.favorito) - Number(!!a.favorito) || b.modificado.localeCompare(a.modificado));

  return (
    <>
      <Cabecera titulo="Regalos">
        <p className="total">
          <span>Total gastado</span>
          <strong>{formatearPrecio(gastado)}</strong>
        </p>
      </Cabecera>
      <Selector etiqueta="Estado" clase="pestanillas" opciones={ESTADOS} valor={estado} cambiar={setEstado} />
      {ocasiones.length > 1 && (
        <Selector
          etiqueta="Ocasión"
          clase="fichitas"
          opciones={[['', 'Todas'], ...ocasiones.map((o) => [o, o] as const)]}
          valor={elegida}
          cambiar={setOcasion}
        />
      )}
      {estado === 'regalado' && delEstado.length > 0 && <p className="suave entradilla">Lo que ya le has regalado, para no repetir.</p>}
      {visibles.length ? (
        <ul className="rejilla">
          {visibles.map((f) => (
            <Etiqueta key={f.id} f={f} />
          ))}
        </ul>
      ) : (
        <Vacio icono="regalos" titulo={VACIOS[estado][0]} texto={VACIOS[estado][1]}>
          {estado === 'idea' && (
            <button type="button" className="boton principal" onClick={() => abrir({ v: 'captura', tipo: 'regalo' })}>
              Apuntar una idea
            </button>
          )}
        </Vacio>
      )}
    </>
  );
}
