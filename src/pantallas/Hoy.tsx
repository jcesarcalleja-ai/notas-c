import { useState } from 'react';
import { useApp } from '../app/contexto.ts';
import { useMarcarHecho } from '../app/marcar.ts';
import { aUtc, diaLocal, formatearDia, ordenarFechas } from '../datos/fechas.ts';
import { NOMBRE_TIPO, estadoDe, formatearPrecio, mayuscula, nombreEstado, textoYa } from '../datos/nombres.ts';
import { Vacio } from '../ui/comunes.tsx';
import { Icono } from '../ui/Icono.tsx';
import { Almanaque, CuentaAtras, textoFecha } from './piezas.tsx';

const DIAS_ENTRE_COPIAS = 30;

const azar = () => Math.floor(Math.random() * 1_000_000);
const elegir = <T,>(lista: T[], n: number): T | undefined => lista[n % lista.length];

export function Hoy() {
  const { contenido, hoy, abrir, irA } = useApp();
  const { fichas, ajustes } = contenido;
  const marcar = useMarcarHecho();
  const [giroPlan, setGiroPlan] = useState(azar);
  const [giroGusto, setGiroGusto] = useState(azar);

  const { proximas } = ordenarFechas(fichas, hoy);
  const [primera, ...resto] = proximas;
  const pendientes = fichas.filter((f) => (f.tipo === 'restaurante' || f.tipo === 'plan') && estadoDe(f) === 'pendiente');
  const plan = elegir(pendientes, giroPlan);
  const gusto = elegir(fichas.filter((f) => f.tipo === 'gusto'), giroGusto);
  const cita = gusto?.origen?.find((o) => o.cita);
  const regalos = fichas
    .filter((f) => f.tipo === 'regalo' && (estadoDe(f) === 'comprado' || estadoDe(f) === 'idea'))
    .sort((a, b) => Number(estadoDe(b) === 'comprado') - Number(estadoDe(a) === 'comprado') || Number(!!b.favorito) - Number(!!a.favorito));
  const dudas = fichas.filter((f) => f.porConfirmar).length;
  const ultima = ajustes.ultimaCopia ?? ajustes.desde;
  const tocaCopia = fichas.length > 0 && (aUtc(hoy) - aUtc(diaLocal(new Date(ultima)))) / 86_400_000 >= DIAS_ENTRE_COPIAS;

  const titulo = (
    <header className="cabecera">
      <p className="sobretitulo">{mayuscula(formatearDia(hoy, { weekday: 'long', day: 'numeric', month: 'long' }))}</p>
      <h1>Hoy</h1>
    </header>
  );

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

      <div className="hoy">
        <section className="bloque" aria-labelledby="h-fechas">
          <div className="bloque-titulo">
            <h2 id="h-fechas">Se acerca</h2>
            <button type="button" className="boton-texto" onClick={() => irA('fechas')}>
              Todas las fechas
            </button>
          </div>
          {primera ? (
            <>
              <button type="button" className="destacada" onClick={() => abrir({ v: 'ficha', id: primera.ficha.id })}>
                <Almanaque dia={primera.o.dia} />
                <span className="destacada-texto">
                  <span className="destacada-titulo">{primera.ficha.titulo}</span>
                  <span className="suave">{textoFecha(primera)}</span>
                </span>
                <CuentaAtras dias={primera.o.dias} />
              </button>
              <ul className="lista">
                {resto.slice(0, 3).map((x) => (
                  <li key={x.ficha.id}>
                    <button type="button" className="fila" onClick={() => abrir({ v: 'ficha', id: x.ficha.id })}>
                      <span className="fila-texto">
                        <span className="fila-titulo">{x.ficha.titulo}</span>
                        <span className="fila-detalle">{textoFecha(x)}</span>
                      </span>
                      <CuentaAtras dias={x.o.dias} />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="hueco">No hay fechas apuntadas todavía.</p>
          )}
        </section>

        <section className="bloque" aria-labelledby="h-plan">
          <div className="bloque-titulo">
            <h2 id="h-plan">¿Y si…?</h2>
            {pendientes.length > 1 && (
              <button type="button" className="boton-texto" onClick={() => setGiroPlan(giroPlan + 1)}>
                <Icono n="otra" t={18} /> Otra idea
              </button>
            )}
          </div>
          {plan ? (
            <>
              <button type="button" className="sugerencia" key={plan.id} onClick={() => abrir({ v: 'ficha', id: plan.id })}>
                <span className="fila-tipo">{NOMBRE_TIPO[plan.tipo]} pendiente</span>
                <span className="sugerencia-titulo">{plan.titulo}</span>
                <span className="suave">{[plan.cocina && mayuscula(plan.cocina), plan.ciudad, plan.detalle].filter(Boolean).join(' · ')}</span>
              </button>
              <button type="button" className="boton-texto" onClick={() => void marcar(plan)}>
                <Icono n="hecho" t={18} /> {textoYa(plan.tipo)}
              </button>
            </>
          ) : (
            <p className="hueco">Cuando apuntes planes o restaurantes, aquí saldrá uno al azar.</p>
          )}
        </section>

        {gusto && (
          <section className="bloque" aria-labelledby="h-gusto">
            <div className="bloque-titulo">
              <h2 id="h-gusto">Para tener presente</h2>
              <button type="button" className="boton-texto" onClick={() => setGiroGusto(giroGusto + 1)}>
                <Icono n="otra" t={18} /> Otro
              </button>
            </div>
            <button type="button" className="recorte" key={gusto.id} onClick={() => abrir({ v: 'ficha', id: gusto.id })}>
              <span className="fila-tipo">Le gusta</span>
              <span className="sugerencia-titulo">{gusto.titulo}</span>
              {cita ? <q>{cita.cita}</q> : gusto.detalle && <span className="suave">{gusto.detalle}</span>}
            </button>
          </section>
        )}

        <section className="bloque" aria-labelledby="h-regalos">
          <div className="bloque-titulo">
            <h2 id="h-regalos">Regalos en marcha</h2>
            <button type="button" className="boton-texto" onClick={() => irA('regalos')}>
              Ver todos
            </button>
          </div>
          {regalos.length ? (
            <ul className="lista">
              {regalos.slice(0, 4).map((f) => (
                <li key={f.id}>
                  <button type="button" className="fila" onClick={() => abrir({ v: 'ficha', id: f.id })}>
                    <span className="fila-texto">
                      <span className="fila-titulo">{f.titulo}</span>
                      <span className="fila-detalle">
                        {[nombreEstado(f.tipo, estadoDe(f)), f.ocasion, f.precio != null && formatearPrecio(f.precio)].filter(Boolean).join(' · ')}
                      </span>
                    </span>
                    <Icono n="siguiente" t={18} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="hueco">No hay regalos en marcha.</p>
          )}
        </section>
      </div>

      {dudas > 0 && (
        <button type="button" className="franja-dudas" onClick={() => abrir({ v: 'revisar' })}>
          <span className="sello">Por confirmar</span>
          <span>
            {dudas} {dudas === 1 ? 'ficha por repasar' : 'fichas por repasar'}
          </span>
          <Icono n="siguiente" t={18} />
        </button>
      )}
    </>
  );
}
