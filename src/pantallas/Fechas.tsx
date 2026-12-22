import { useApp } from '../app/contexto.ts';
import { ordenarFechas } from '../datos/fechas.ts';
import { Vacio } from '../ui/comunes.tsx';
import { Icono } from '../ui/Icono.tsx';
import { Cabecera, FilaFecha, Seccion } from './piezas.tsx';

export function Fechas() {
  const { contenido, hoy, abrir, irA } = useApp();
  const { proximas, pasadas } = ordenarFechas(contenido.fichas, hoy);
  return (
    <>
      <button type="button" className="boton-texto volver" onClick={() => irA('hoy')}>
        <Icono n="atras" t={18} /> Inicio
      </button>
      <Cabecera titulo="Fechas" />
      {proximas.length === 0 ? (
        <Vacio icono="fechas" titulo="Sin fechas a la vista" texto="Cumpleaños, aniversarios, esa entrega importante. Apúntalas y aquí verás cuánto falta.">
          <button type="button" className="boton principal" onClick={() => abrir({ v: 'captura', tipo: 'fecha' })}>
            Apuntar una fecha
          </button>
        </Vacio>
      ) : (
        <ul className="tarjeta">
          {proximas.map((x) => (
            <FilaFecha key={x.ficha.id} x={x} conCalendario />
          ))}
        </ul>
      )}
      {pasadas.length > 0 && (
        <Seccion titulo="Ya pasaron">
          <ul className="tarjeta">
            {pasadas.map((x) => (
              <FilaFecha key={x.ficha.id} x={x} />
            ))}
          </ul>
        </Seccion>
      )}
    </>
  );
}
