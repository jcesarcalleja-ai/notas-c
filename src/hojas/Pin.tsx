import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useApp } from '../app/contexto.ts';
import { ErrorPin, cambiarPin, esperaRestante } from '../datos/boveda.ts';
import { Hoja } from '../ui/comunes.tsx';
import { Icono } from '../ui/Icono.tsx';

const LARGO = 6;

export const textoEspera = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`;
};

/** Seconds left before another PIN attempt is allowed. */
export function useEspera(): [number, (ms: number) => void] {
  const [hasta, setHasta] = useState(0);
  const [resta, setResta] = useState(0);
  const esperar = useCallback((ms: number) => {
    setHasta(ms > 0 ? performance.now() + ms : 0);
    setResta(Math.max(0, ms));
  }, []);
  useEffect(() => {
    void esperaRestante().then(esperar);
  }, [esperar]);
  useEffect(() => {
    if (!hasta) return;
    const reloj = setInterval(() => {
      const queda = Math.max(0, hasta - performance.now());
      setResta(queda);
      if (!queda) setHasta(0);
    }, 250);
    return () => clearInterval(reloj);
  }, [hasta]);
  return [resta, esperar];
}

export function Teclado(props: {
  titulo: string;
  texto?: ReactNode;
  error?: string;
  bloqueado?: boolean;
  alCompletar: (pin: string) => void | Promise<void>;
}) {
  const { bloqueado, alCompletar } = props;
  const [pin, setPin] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const actual = useRef('');
  const parado = bloqueado || ocupado;

  const pulsar = useCallback(
    (tecla: string) => {
      if (parado) return;
      const nuevo = tecla === 'borrar' ? actual.current.slice(0, -1) : (actual.current + tecla).slice(0, LARGO);
      actual.current = nuevo;
      setPin(nuevo);
      if (nuevo.length < LARGO) return;
      setOcupado(true);
      // Let the sixth dot paint before the key derivation starts.
      setTimeout(async () => {
        try {
          await alCompletar(nuevo);
        } finally {
          actual.current = '';
          setPin('');
          setOcupado(false);
        }
      }, 60);
    },
    [parado, alCompletar],
  );

  // Attached before paint, so no key typed on a visible keypad is lost.
  useLayoutEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^\d$/.test(e.key)) pulsar(e.key);
      else if (e.key === 'Backspace') pulsar('borrar');
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [pulsar]);

  return (
    <div className="pin">
      <h1>{props.titulo}</h1>
      {props.texto && <div className="pin-texto">{props.texto}</div>}
      <div className={props.error ? 'puntos mal' : 'puntos'} aria-hidden="true">
        {Array.from({ length: LARGO }, (_, i) => (
          <span key={i} className={i < pin.length ? 'lleno' : ''} />
        ))}
      </div>
      <p className="visualmente-oculto" aria-live="polite">
        {pin.length} de {LARGO} cifras
      </p>
      <p className="pin-estado" role="alert">
        {ocupado ? 'Un momento…' : props.error}
      </p>
      <div className="teclado" role="group" aria-label="Teclado numérico">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'borrar'].map((t) =>
          t === '' ? (
            <span key="hueco" />
          ) : (
            <button
              key={t}
              type="button"
              className={t === 'borrar' ? 'tecla tecla-borrar' : 'tecla'}
              aria-label={t === 'borrar' ? 'Borrar la última cifra' : t}
              disabled={parado}
              onClick={() => pulsar(t)}
            >
              {t === 'borrar' ? <Icono n="retroceso" t={28} /> : t}
            </button>
          ),
        )}
      </div>
    </div>
  );
}

/** Asks for a new PIN twice. */
export function PinNuevo({ alElegir, texto }: { alElegir: (pin: string) => void | Promise<void>; texto?: ReactNode }) {
  const [primero, setPrimero] = useState('');
  const [error, setError] = useState('');

  return primero ? (
    <Teclado
      key="repetir"
      titulo="Repite el PIN"
      texto={texto}
      alCompletar={async (pin) => {
        if (pin !== primero) setError('No coinciden. Empieza otra vez.');
        else {
          try {
            return await alElegir(pin);
          } catch {
            setError('No se ha podido guardar el PIN. Prueba otra vez.');
          }
        }
        setPrimero('');
      }}
    />
  ) : (
    <Teclado
      key="primero"
      titulo="Elige un PIN"
      texto={texto}
      error={error}
      alCompletar={(pin) => {
        setError('');
        setPrimero(pin);
      }}
    />
  );
}

export function HojaPin({ activa }: { activa: boolean }) {
  const { cerrar, avisar } = useApp();
  const [actual, setActual] = useState('');
  const [error, setError] = useState('');
  const [espera, esperar] = useEspera();

  const cambiar = async (nuevo: string) => {
    try {
      await cambiarPin(actual, nuevo);
      cerrar();
      avisar({ texto: 'PIN cambiado' });
    } catch (e) {
      setActual('');
      if (e instanceof ErrorPin) {
        esperar(e.espera);
        setError('El PIN actual no era correcto.');
      } else setError('No se ha podido cambiar el PIN.');
    }
  };

  return (
    <Hoja titulo="Cambiar PIN" alCerrar={cerrar} activa={activa} clase="centrada">
      {actual ? (
        <PinNuevo alElegir={cambiar} />
      ) : (
        <Teclado
          titulo="PIN actual"
          bloqueado={espera > 0}
          error={espera > 0 ? `${error} Espera ${textoEspera(espera)}.` : error}
          alCompletar={(pin) => {
            setError('');
            setActual(pin);
          }}
        />
      )}
    </Hoja>
  );
}
