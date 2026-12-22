import { useState } from 'react';
import { useApp } from '../app/contexto.ts';
import { aUtc, diaLocal, formatearDia, ordenarFechas } from '../datos/fechas.ts';
import { estadoDe, mayuscula } from '../datos/nombres.ts';
import { Vacio } from '../ui/comunes.tsx';
import { Icono } from '../ui/Icono.tsx';
import { Cabecera, Fila, FilaFecha, Seccion, esPropuesta } from './piezas.tsx';

const DIAS_ENTRE_COPIAS = 30;

const azar = () => Math.floor(Math.random() * 1_000_000);
const elegir = <T,>(lista: T[], n: number): T | undefined => lista[n % lista.length];

function Otra({ alPulsar }: { alPulsar: () => void }) {
  return (
    <button type="button" className="boton-texto" onClick={alPulsar}>
      Otra
    </button>
  );
}

export function Hoy() {
  const { contenido, hoy, abrir, irA } = useApp();
  const { fichas, ajustes } = contenido;
  const [giroPlan, setGiroPlan] = useState(azar);
  const [giroPropuesta, setGiroPropuesta] = useState(azar);
  const [giroGusto, setGiroGusto] = useState(azar);

  const { proximas } = ordenarFechas(fichas, hoy);
  const pendientes = fichas.filter((f) => (f.tipo === 'restaurante' || f.tipo === 'plan') && estadoDe(f) === 'pendiente');
  const plan = elegir(pendientes, giroPlan);
  const propuestas = fichas.filter(esPropuesta);
  const propuesta = elegir(propuestas, giroPropuesta);
  const gusto = elegir(fichas.filter((f) => f.tipo === 'gusto'), giroGusto);
  const ultima = ajustes.ultimaCopia ?? ajustes.desde;
  const tocaCopia = fichas.length > 0 && (aUtc(hoy) - aUtc(diaLocal(new Date(ultima)))) / 86_400_000 >= DIAS_ENTRE_COPIAS;

  const titulo = <Cabecera titulo="Inicio" nota={mayuscula(formatearDia(hoy, { weekday: 'long', day: 'numeric', month: 'long' }))} />;

  if (!fichas.length) {
    return (
      <>
        {titulo}
        <Vacio icono="libreta" titulo="La libreta está en blanco" texto="Apunta el primer detalle o importa el archivo que ya tengas.">
          <div className="botonera centrada">
            <button type="button" className="boton principal" onClick={() => abrir({ v: 'captura' })}>
              Apuntar algo
            </button>
            <button type="button" className="boton" onClick={() => abrir({ v: 'importar' })}>
              Importar archivo
            </button>
          </div>
        </Vacio>
      </>
    );
  }

  return (
    <>
      {titulo}
      {tocaCopia && (
        <aside className="nota-copia">
          <Icono n="aviso" />
          <p>
            <strong>Toca hacer una copia.</strong> {ajustes.ultimaCopia ? 'La última tiene más de un mes.' : 'Todavía no has hecho ninguna.'}
          </p>
          <button type="button" className="boton principal" onClick={() => abrir({ v: 'exportar' })}>
            Hacer copia
          </button>
        </aside>
      )}

      <button type="button" className="buscar-todo" onClick={() => abrir({ v: 'buscar' })}>
        <Icono n="buscar" t={20} /> Buscar en todo
      </button>

      {proximas.length > 0 && (
        <Seccion
          titulo="Próximas fechas"
          accion={
            <button type="button" className="boton-texto" aria-label="Ver todas las fechas" onClick={() => irA('fechas')}>
              Ver todas
            </button>
          }
        >
          <ul className="tarjeta">
            {proximas.slice(0, 4).map((x) => (
              <FilaFecha key={x.ficha.id} x={x} />
            ))}
          </ul>
        </Seccion>
      )}
      {propuesta && (
        <Seccion titulo="Un regalo que te propongo" accion={propuestas.length > 1 && <Otra alPulsar={() => setGiroPropuesta(giroPropuesta + 1)} />}>
          <ul className="tarjeta">
            <Fila f={propuesta} entera />
          </ul>
        </Seccion>
      )}
      {plan && (
        <Seccion titulo="Una idea para hacer" accion={pendientes.length > 1 && <Otra alPulsar={() => setGiroPlan(giroPlan + 1)} />}>
          <ul className="tarjeta">
            <Fila f={plan} />
          </ul>
        </Seccion>
      )}
      {gusto && (
        <Seccion titulo="Recuerda que le gusta" accion={<Otra alPulsar={() => setGiroGusto(giroGusto + 1)} />}>
          <ul className="tarjeta">
            <Fila f={gusto} entera />
          </ul>
        </Seccion>
      )}
    </>
  );
}
