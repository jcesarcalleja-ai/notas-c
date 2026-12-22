import { useApp } from '../app/contexto.ts';
import { guardarFicha } from '../datos/fusion.ts';
import { NOMBRE_TIPO } from '../datos/nombres.ts';
import { Hoja, Vacio } from '../ui/comunes.tsx';
import { Icono } from '../ui/Icono.tsx';

export function HojaRevisar({ activa }: { activa: boolean }) {
  const { contenido, mutar, abrir, cerrar } = useApp();
  const dudas = contenido.fichas.filter((f) => f.porConfirmar);

  const confirmar = (id: string) =>
    mutar((c) => {
      const f = c.fichas.find((x) => x.id === id);
      return f ? guardarFicha(c, { ...f, porConfirmar: false, modificado: new Date().toISOString() }) : c;
    });

  return (
    <Hoja titulo="Por confirmar" alCerrar={cerrar} activa={activa} clase="lateral">
      {dudas.length ? (
        <ul className="lista rayada">
          {dudas.map((f) => (
            <li key={f.id} className="con-accion">
              <button type="button" className="fila" onClick={() => abrir({ v: 'ficha', id: f.id })}>
                <span className="fila-texto">
                  <span className="fila-tipo">{NOMBRE_TIPO[f.tipo]}</span>
                  <span className="fila-titulo">{f.titulo}</span>
                  {f.detalle && <span className="fila-detalle">{f.detalle}</span>}
                </span>
              </button>
              <button type="button" className="boton-icono" aria-label={`Confirmar: ${f.titulo}`} onClick={() => confirmar(f.id)}>
                <Icono n="hecho" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <Vacio icono="hecho" titulo="Todo repasado" texto="No queda nada por confirmar." />
      )}
    </Hoja>
  );
}
