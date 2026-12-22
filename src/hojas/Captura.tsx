import { useRef, useState, type FormEvent } from 'react';
import { useApp } from '../app/contexto.ts';
import { aIso } from '../datos/fechas.ts';
import { guardarFicha } from '../datos/fusion.ts';
import { NOMBRE_TIPO } from '../datos/nombres.ts';
import { estadosDe, type Ficha, type Tipo } from '../datos/tipos.ts';
import { Hoja, Selector } from '../ui/comunes.tsx';
import { CamposFecha, componerFecha, partesDe } from './CamposFecha.tsx';

const ORDEN: Tipo[] = ['gusto', 'no_gusto', 'regalo', 'restaurante', 'plan', 'viaje', 'ver', 'fecha', 'cuidado', 'talla', 'persona', 'nota'];
const LARGO_TITULO = 60;

function repartirTexto(texto: string): { titulo: string; detalle?: string } {
  const limpio = texto.replace(/\s+/g, ' ').trim();
  if (limpio.length <= LARGO_TITULO) return { titulo: limpio };
  const corte = limpio.lastIndexOf(' ', LARGO_TITULO);
  return { titulo: `${limpio.slice(0, corte > 20 ? corte : LARGO_TITULO)}…`, detalle: limpio };
}

export function HojaCaptura({ tipo: inicial, activa }: { tipo?: Tipo; activa: boolean }) {
  const { hoy, mutar, abrir, cerrar, avisar } = useApp();
  const [texto, setTexto] = useState('');
  const [tipo, setTipo] = useState<Tipo>(inicial ?? 'gusto');
  const [fecha, setFecha] = useState(() => partesDe());
  const [anual, setAnual] = useState(true);
  const [error, setError] = useState('');
  const enviado = useRef(false);

  const guardar = async (e?: FormEvent) => {
    e?.preventDefault();
    if (enviado.current) return;
    if (!texto.trim()) return setError('Escribe algo primero.');
    const dia = tipo === 'fecha' ? componerFecha(fecha) : '';
    if (tipo === 'fecha' && !dia) return setError('Indica el día y el mes.');
    const ahora = new Date().toISOString();
    const ficha: Ficha = {
      id: `app-${crypto.randomUUID()}`,
      tipo,
      ...repartirTexto(texto),
      origen: [{ fuente: 'manual', autor: 'yo', fecha: aIso(hoy) }],
      creado: ahora,
      modificado: ahora,
    };
    const estado = estadosDe(tipo)[0];
    if (estado) ficha.estado = estado;
    if (dia) {
      ficha.fecha = dia;
      if (anual || dia.length === 5) ficha.recurrente = 'anual';
    }
    enviado.current = true; // a double tap must not create two entries
    if (!(await mutar((c) => guardarFicha(c, ficha)))) {
      enviado.current = false;
      return;
    }
    cerrar();
    avisar({ texto: `Guardado en «${NOMBRE_TIPO[tipo]}»`, accion: { etiqueta: 'Ver', hacer: () => abrir({ v: 'ficha', id: ficha.id }) } });
  };

  return (
    <Hoja
      titulo="Apuntar"
      alCerrar={cerrar}
      activa={activa}
      clase="centrada"
      accion={
        <button type="submit" form="captura" className="boton principal compacto">
          Guardar
        </button>
      }
    >
      <form id="captura" onSubmit={guardar} noValidate>
        <textarea
          data-foco
          className="renglones"
          aria-label="Lo que quieres recordar"
          placeholder="Le encantaría ver los almendros en flor…"
          rows={4}
          maxLength={5000}
          enterKeyHint="done"
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setError('');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) void guardar(e);
          }}
        />
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <Selector etiqueta="Tipo" clase="fichitas grandes" opciones={ORDEN.map((t) => [t, NOMBRE_TIPO[t]] as const)} valor={tipo} cambiar={setTipo} />
        {tipo === 'fecha' && (
          <>
            <CamposFecha valor={fecha} cambiar={setFecha} />
            <label className="casilla">
              <input type="checkbox" checked={anual} onChange={(e) => setAnual(e.target.checked)} />
              Se repite cada año
            </label>
          </>
        )}
      </form>
    </Hoja>
  );
}
