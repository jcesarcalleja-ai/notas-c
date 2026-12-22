import { useApp } from '../app/contexto.ts';
import { ordenarFechas, type FechaProxima } from '../datos/fechas.ts';
import { Vacio } from '../ui/comunes.tsx';
import { Icono } from '../ui/Icono.tsx';
import { Almanaque, Cabecera, CuentaAtras, Marcas, textoFecha } from './piezas.tsx';

function Entrada({ x, pasada }: { x: FechaProxima; pasada?: boolean }) {
  const { abrir } = useApp();
  return (
    <li className={pasada ? 'entrada pasada' : 'entrada'}>
      <button type="button" className="entrada-abrir" onClick={() => abrir({ v: 'ficha', id: x.ficha.id })}>
        <Almanaque dia={x.o.dia} />
        <span className="destacada-texto">
          <span className="etiqueta-titulo">{x.ficha.titulo}</span>
          <span className="fila-detalle">{textoFecha(x)}</span>
          <Marcas f={x.ficha} />
        </span>
        <CuentaAtras dias={x.o.dias} />
      </button>
      {!pasada && (
        <button type="button" className="entrada-calendario" onClick={() => abrir({ v: 'calendario', id: x.ficha.id })}>
          <Icono n="calendarioMas" t={18} /> Añadir a mi calendario
        </button>
      )}
    </li>
  );
}

export function Fechas() {
  const { contenido, hoy, abrir } = useApp();
  const { proximas, pasadas } = ordenarFechas(contenido.fichas, hoy);
  return (
    <>
      <Cabecera titulo="Fechas" sobre="Que no se pase ninguna" />
      {proximas.length === 0 && (
        <Vacio icono="fechas" titulo="Sin fechas a la vista" texto="Cumpleaños, aniversarios, esa entrega importante. Apúntalas y aquí verás cuánto falta.">
          <button type="button" className="boton principal" onClick={() => abrir({ v: 'captura', tipo: 'fecha' })}>
            Apuntar una fecha
          </button>
        </Vacio>
      )}
      <ul className="rejilla fechas">
        {proximas.map((x) => (
          <Entrada key={x.ficha.id} x={x} />
        ))}
      </ul>
      {pasadas.length > 0 && (
        <section className="grupo">
          <h2>Ya pasaron</h2>
          <ul className="rejilla fechas">
            {pasadas.map((x) => (
              <Entrada key={x.ficha.id} x={x} pasada />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
