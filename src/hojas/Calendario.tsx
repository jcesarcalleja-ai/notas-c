import { useState } from 'react';
import { useApp } from '../app/contexto.ts';
import { formatearDia, ocurrencia } from '../datos/fechas.ts';
import { TITULO_DISCRETO, crearIcs } from '../datos/ics.ts';
import { mayuscula } from '../datos/nombres.ts';
import { Campo, Hoja } from '../ui/comunes.tsx';
import { entregar } from '../ui/entregar.ts';
import { Icono } from '../ui/Icono.tsx';

export function HojaCalendario({ id, activa }: { id: string; activa: boolean }) {
  const { contenido, cerrar, avisar } = useApp();
  const [titulo, setTitulo] = useState(TITULO_DISCRETO);
  const f = contenido.fichas.find((x) => x.id === id);
  if (!f?.fecha) return null;
  const o = ocurrencia(f.fecha, f.recurrente);

  const anadir = async (compartir: boolean) => {
    if (await entregar('recordatorio.ics', crearIcs(f, titulo), 'text/calendar', compartir)) {
      cerrar();
      avisar({ texto: 'Archivo de calendario creado' });
    }
  };

  return (
    <Hoja titulo="Al calendario" alCerrar={cerrar} activa={activa} clase="centrada">
      <p className="ficha-titulo pequeno">{f.titulo}</p>
      <p className="suave">
        {mayuscula(formatearDia(o.dia, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}
        {o.anual && ' · se repite cada año'}
      </p>
      <Campo etiqueta="Nombre del evento" ayuda="Es lo único que verá quien mire tu calendario: no se añade ningún detalle.">
        <input value={titulo} maxLength={100} onChange={(e) => setTitulo(e.target.value)} />
      </Campo>
      <p>Con avisos 30 días, 7 días y 1 día antes, a las 9:00.</p>
      <button type="button" className="boton principal ancho" onClick={() => anadir(true)}>
        <Icono n="calendarioMas" t={20} /> Añadir a mi calendario
      </button>
      <p className="suave">Se crea un archivo de calendario: ábrelo o compártelo con tu app de calendario para guardarlo.</p>
      <button type="button" className="boton-texto" onClick={() => anadir(false)}>
        ¿No sale Calendario? Abrir el archivo
      </button>
    </Hoja>
  );
}
