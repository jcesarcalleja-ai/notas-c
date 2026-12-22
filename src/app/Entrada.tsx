import { useState } from 'react';
import { ErrorPin, abrirBoveda, type Sesion } from '../datos/boveda.ts';
import type { Contenido } from '../datos/fusion.ts';
import { FormularioImportar } from '../hojas/Importar.tsx';
import { PinNuevo, Teclado, textoEspera, useEspera } from '../hojas/Pin.tsx';
import { Icono } from '../ui/Icono.tsx';

export const instalada = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

export function PasosInstalar() {
  return (
    <ol className="pasos">
      <li>
        <Icono n="compartir" />
        <span>
          En Safari, toca <strong>Compartir</strong>.
        </span>
      </li>
      <li>
        <Icono n="cuadroMas" />
        <span>
          Elige <strong>Añadir a pantalla de inicio</strong>.
        </span>
      </li>
      <li>
        <Icono n="libreta" />
        <span>Abre Notas C desde su icono.</span>
      </li>
    </ol>
  );
}

export function Bienvenida({ alSeguir }: { alSeguir: () => void }) {
  const yaInstalada = instalada();
  return (
    <main className="portada">
      <span className="portada-sello">
        <Icono n="libreta" t={40} />
      </span>
      <h1>Notas C</h1>
      <p className="portada-lema">Una libreta privada para no olvidar lo importante.</p>
      {yaInstalada ? (
        <p className="tarjeta-aviso">Ya la tienes instalada. Todo lo que guardes se queda cifrado en este dispositivo.</p>
      ) : (
        <section className="tarjeta-aviso" aria-labelledby="instalar">
          <h2 id="instalar">En el iPhone, instálala primero</h2>
          <PasosInstalar />
          <p>
            <strong>Importa tu archivo dentro de la app ya instalada.</strong> El iPhone guarda por separado los datos de Safari y
            los de la app: lo que importes aquí no aparecerá allí.
          </p>
        </section>
      )}
      <button type="button" className="boton principal ancho" onClick={alSeguir}>
        {yaInstalada ? 'Empezar' : 'Seguir aquí'}
      </button>
    </main>
  );
}

export function CrearPin({ alElegir }: { alElegir: (pin: string) => Promise<void> }) {
  return (
    <main className="portada">
      <PinNuevo
        alElegir={alElegir}
        texto={<p>Seis cifras. Si lo olvidas no se puede recuperar: solo podrás volver a tus notas con una copia de seguridad.</p>}
      />
    </main>
  );
}

export function PrimerArchivo(props: { mutar: (c: (x: Contenido) => Contenido) => Promise<boolean>; alTerminar: () => void }) {
  return (
    <main className="portada">
      <h1>¿Tienes un archivo?</h1>
      <p className="portada-lema">Importa tu archivo .notasc o empieza con la libreta vacía.</p>
      <div className="tarjeta-aviso">
        <FormularioImportar mutar={props.mutar} alTerminar={props.alTerminar} />
      </div>
      <button type="button" className="boton-texto" onClick={props.alTerminar}>
        Empezar vacía
      </button>
    </main>
  );
}

export function Bloqueo({ alAbrir }: { alAbrir: (s: Sesion) => void }) {
  const [error, setError] = useState('');
  const [espera, esperar] = useEspera();

  const probar = async (pin: string) => {
    setError('');
    try {
      alAbrir(await abrirBoveda(pin));
    } catch (e) {
      if (e instanceof ErrorPin) esperar(e.espera);
      setError(e instanceof Error ? e.message : 'No se ha podido abrir.');
    }
  };

  return (
    <main className="portada">
      <span className="portada-sello pequeno">
        <Icono n="libreta" t={28} />
      </span>
      <Teclado
        titulo="Notas C"
        texto={<p>Escribe tu PIN.</p>}
        bloqueado={espera > 0}
        error={espera > 0 ? `${error} Prueba dentro de ${textoEspera(espera)}.` : error}
        alCompletar={probar}
      />
      <details className="olvido">
        <summary>He olvidado el PIN</summary>
        <p>
          No se puede recuperar. Si tienes una copia de seguridad y sabes su contraseña, borra Notas C de este dispositivo, vuelve a
          abrirla e importa la copia. En el iPhone, quita la app de la pantalla de inicio. En un ordenador, borra los datos del
          sitio: también se borran los de otras webs de la misma dirección. Sin copia, las notas no se pueden recuperar.
        </p>
      </details>
    </main>
  );
}
