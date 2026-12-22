import { useEffect, useState } from 'react';
import { useApp } from '../app/contexto.ts';
import { PasosInstalar, instalada } from '../app/Entrada.tsx';
import { aplicarTema, temaGuardado, type Tema } from '../app/tema.ts';
import { formatearFecha } from '../datos/fechas.ts';
import { Hoja, Selector } from '../ui/comunes.tsx';
import { Icono } from '../ui/Icono.tsx';

const TEMAS = [
  ['', 'Como el sistema'],
  ['claro', 'Claro'],
  ['oscuro', 'Oscuro'],
] as const;

export function HojaAjustes({ activa }: { activa: boolean }) {
  const { contenido, abrir, cerrar, bloquear } = useApp();
  const [tema, setTema] = useState<Tema>(temaGuardado);
  const [persistente, setPersistente] = useState<boolean>();

  useEffect(() => {
    void navigator.storage?.persisted?.().then(setPersistente);
  }, []);

  const { ultimaCopia } = contenido.ajustes;
  const dudas = contenido.fichas.filter((f) => f.porConfirmar).length;

  return (
    <Hoja titulo="Ajustes" alCerrar={cerrar} activa={activa} clase="lateral">
      <section className="ajuste">
        <h3>Apariencia</h3>
        <Selector
          etiqueta="Tema"
          opciones={TEMAS}
          valor={tema}
          cambiar={(t) => {
            setTema(t);
            aplicarTema(t);
          }}
        />
      </section>

      {dudas > 0 && (
        <section className="ajuste">
          <h3>Por confirmar</h3>
          <p className="suave">Datos de los que no hay seguridad. Repásalos cuando quieras.</p>
          <button type="button" className="boton ancho" onClick={() => abrir({ v: 'revisar' })}>
            Repasar {dudas} {dudas === 1 ? 'ficha' : 'fichas'}
          </button>
        </section>
      )}

      <section className="ajuste">
        <h3>Copias y archivos</h3>
        <p className="suave">{ultimaCopia ? `Última copia: ${formatearFecha(ultimaCopia)}.` : 'Todavía no has hecho ninguna copia.'}</p>
        <button type="button" className="boton ancho" onClick={() => abrir({ v: 'exportar' })}>
          <Icono n="bajar" t={20} /> Hacer una copia de seguridad
        </button>
        <button type="button" className="boton ancho" onClick={() => abrir({ v: 'importar' })}>
          <Icono n="subir" t={20} /> Importar un archivo
        </button>
      </section>

      <section className="ajuste">
        <h3>Seguridad</h3>
        <button type="button" className="boton ancho" onClick={() => abrir({ v: 'pin' })}>
          <Icono n="candado" t={20} /> Cambiar PIN
        </button>
        <button type="button" className="boton ancho" onClick={bloquear}>
          Bloquear ahora
        </button>
        <p className="suave">
          Se bloquea sola tras un minuto en segundo plano. Un PIN olvidado no se puede recuperar sin una copia de seguridad.
        </p>
      </section>

      <section className="ajuste">
        <h3>Este dispositivo</h3>
        <p className="suave">
          {contenido.fichas.length} {contenido.fichas.length === 1 ? 'ficha guardada' : 'fichas guardadas'}, cifradas.{' '}
          {persistente === true && 'El navegador ha marcado los datos como permanentes.'}
          {persistente === false && 'El navegador podría borrar los datos si falta espacio: haz copias de vez en cuando.'}
        </p>
        {!instalada() && (
          <>
            <p>Para usarla como una app en el iPhone:</p>
            <PasosInstalar />
            <p className="suave">La app instalada no comparte datos con Safari: haz una copia aquí e impórtala allí.</p>
          </>
        )}
      </section>
    </Hoja>
  );
}
