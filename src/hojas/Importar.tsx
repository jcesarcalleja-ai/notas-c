import { useState, type FormEvent } from 'react';
import { fusionar, type Contenido, type Resumen } from '../datos/fusion.ts';
import { ErrorContrasena, MAX_ARCHIVO, descifrarArchivo } from '../datos/notasc.ts';
import { ErrorDatos } from '../datos/validar.ts';
import { Campo } from '../ui/comunes.tsx';
import { Icono } from '../ui/Icono.tsx';

export function FormularioImportar(props: {
  mutar: (cambio: (c: Contenido) => Contenido) => Promise<boolean>;
  alTerminar: () => void;
}) {
  const [archivo, setArchivo] = useState<File>();
  const [contrasena, setContrasena] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const [resumen, setResumen] = useState<Resumen>();

  const importar = async (e: FormEvent) => {
    e.preventDefault();
    if (!archivo) return setError('Elige primero el archivo.');
    if (!contrasena) return setError('Escribe la contraseña del archivo.');
    if (archivo.size > MAX_ARCHIVO) return setError('El archivo es demasiado grande.');
    setError('');
    setOcupado(true);
    try {
      const paquete = await descifrarArchivo(await archivo.text(), contrasena);
      let cuenta: Resumen | undefined;
      const guardado = await props.mutar((c) => {
        const r = fusionar(c, paquete);
        cuenta = r.resumen;
        return r.contenido;
      });
      if (guardado) setResumen(cuenta);
      else setError('No se ha podido guardar. No se ha cambiado nada.');
    } catch (e) {
      if (e instanceof ErrorContrasena || e instanceof ErrorDatos) setError(e.message);
      else setError('No se ha podido leer el archivo.');
    } finally {
      setOcupado(false);
    }
  };

  if (resumen) {
    const lineas: [string, number][] = [
      ['Nuevas', resumen.nuevas],
      ['Actualizadas', resumen.actualizadas],
      ['Conservadas como las tenías', resumen.conservadas],
      ['Sin cambios', resumen.iguales],
      ['Borradas según la copia', resumen.borradas],
    ];
    return (
      <div role="status">
        <p className="ficha-titulo pequeno">Archivo importado</p>
        <dl className="resumen">
          {lineas
            .filter(([nombre, n]) => n > 0 || nombre === 'Nuevas' || nombre === 'Actualizadas' || nombre === 'Conservadas como las tenías')
            .map(([nombre, n]) => (
              <div key={nombre}>
                <dt>{nombre}</dt>
                <dd>{n}</dd>
              </div>
            ))}
        </dl>
        <button type="button" className="boton principal ancho" onClick={props.alTerminar}>
          Listo
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={importar} noValidate>
      {/* No `accept`: iOS greys out unknown extensions. */}
      <label className="elegir-archivo">
        <Icono n="subir" t={26} />
        <span>{archivo ? archivo.name : 'Elegir archivo .notasc'}</span>
        <input
          type="file"
          aria-label="Archivo .notasc"
          onChange={(e) => {
            setArchivo(e.target.files?.[0]);
            setError('');
          }}
        />
      </label>
      <Campo etiqueta="Contraseña del archivo">
        <input
          type="password"
          autoComplete="off"
          autoCapitalize="none"
          value={contrasena}
          onChange={(e) => setContrasena(e.target.value)}
        />
      </Campo>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="boton principal ancho" disabled={ocupado}>
        {ocupado ? 'Descifrando…' : 'Importar'}
      </button>
      <p className="suave">Lo que hayas editado o borrado aquí se respeta. Importar dos veces el mismo archivo no cambia nada.</p>
    </form>
  );
}
