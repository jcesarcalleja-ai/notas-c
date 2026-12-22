import { useState, type FormEvent } from 'react';
import { useApp } from '../app/contexto.ts';
import { aIso } from '../datos/fechas.ts';
import { comoPaquete } from '../datos/fusion.ts';
import { MIN_CONTRASENA, cifrarPaquete } from '../datos/notasc.ts';
import { Campo, Hoja } from '../ui/comunes.tsx';
import { entregar } from '../ui/entregar.ts';
import { Icono } from '../ui/Icono.tsx';

export function HojaExportar({ activa }: { activa: boolean }) {
  const { contenido, hoy, mutar, cerrar, avisar } = useApp();
  const [una, setUna] = useState('');
  const [otra, setOtra] = useState('');
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [copia, setCopia] = useState('');

  const crear = async (e: FormEvent) => {
    e.preventDefault();
    if ([...una.normalize('NFC')].length < MIN_CONTRASENA) return setError(`La contraseña necesita al menos ${MIN_CONTRASENA} caracteres.`);
    if (una.normalize('NFC') !== otra.normalize('NFC')) return setError('Las dos contraseñas no coinciden.');
    setError('');
    setOcupado(true);
    try {
      setCopia(await cifrarPaquete(comoPaquete(contenido), una));
    } catch {
      setError('No se ha podido crear la copia.');
    } finally {
      setOcupado(false);
    }
  };

  // Separate tap: the share sheet must open straight from a user gesture.
  const guardar = async () => {
    if (!(await entregar(`notas-c-copia-${aIso(hoy)}.notasc`, copia, 'application/json'))) return;
    await mutar((c) => ({ ...c, ajustes: { ...c.ajustes, ultimaCopia: new Date().toISOString() } }));
    cerrar();
    avisar({ texto: 'Copia guardada' });
  };

  return (
    <Hoja titulo="Copia de seguridad" alCerrar={cerrar} activa={activa} clase="centrada">
      {copia ? (
        <>
          <p className="ficha-titulo pequeno">La copia está lista</p>
          <p>Guárdala fuera de este dispositivo, por ejemplo en Archivos, en tu nube o en tu ordenador.</p>
          <button type="button" className="boton principal ancho" onClick={guardar}>
            <Icono n="bajar" t={20} /> Guardar copia
          </button>
        </>
      ) : (
        <form onSubmit={crear} noValidate>
          <p>La copia se cifra con una contraseña que eliges ahora. Sin ella no se puede abrir, así que apúntala en un sitio seguro.</p>
          <Campo etiqueta="Contraseña de la copia" ayuda={`Al menos ${MIN_CONTRASENA} caracteres. Una frase corta va muy bien.`}>
            <input type="password" autoComplete="new-password" autoCapitalize="none" value={una} onChange={(e) => setUna(e.target.value)} />
          </Campo>
          <Campo etiqueta="Repite la contraseña">
            <input type="password" autoComplete="new-password" autoCapitalize="none" value={otra} onChange={(e) => setOtra(e.target.value)} />
          </Campo>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="boton principal ancho" disabled={ocupado}>
            {ocupado ? 'Cifrando…' : 'Crear copia'}
          </button>
        </form>
      )}
    </Hoja>
  );
}
