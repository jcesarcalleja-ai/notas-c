import { useRef, useState, type FormEvent } from 'react';
import { useApp } from '../app/contexto.ts';
import { guardarFicha } from '../datos/fusion.ts';
import { NOMBRE_TIPO, estadoDe, leerPrecio, mayuscula, nombreEstado } from '../datos/nombres.ts';
import { CATEGORIAS, OCASIONES, TIPOS, estadosDe, type Ficha, type Tipo } from '../datos/tipos.ts';
import { ErrorDatos, esEnlaceSeguro, validarFicha } from '../datos/validar.ts';
import { Campo, Hoja } from '../ui/comunes.tsx';
import { CamposFecha, componerFecha, partesDe } from './CamposFecha.tsx';

export function HojaEditar({ id, activa }: { id: string; activa: boolean }) {
  const { contenido } = useApp();
  const f = contenido.fichas.find((x) => x.id === id);
  return f ? <Formulario f={f} activa={activa} /> : null;
}

function Formulario({ f, activa }: { f: Ficha; activa: boolean }) {
  const { mutar, cerrar } = useApp();
  const [v, setV] = useState(() => ({
    tipo: f.tipo,
    titulo: f.titulo,
    detalle: f.detalle ?? '',
    categoria: f.categoria ?? '',
    estado: estadosDe(f.tipo).length ? estadoDe(f) : (f.estado ?? ''),
    ocasion: f.ocasion ?? '',
    precio: f.precio != null ? String(f.precio).replace('.', ',') : '',
    enlace: f.enlace ?? '',
    ciudad: f.ciudad ?? '',
    pais: f.pais ?? '',
    cocina: f.cocina ?? '',
    mapa: f.mapa ?? '',
    etiquetas: f.etiquetas?.join(', ') ?? '',
  }));
  const [fecha, setFecha] = useState(() => partesDe(f.fecha));
  const [anual, setAnual] = useState(f.recurrente === 'anual' || (!!f.fecha && f.fecha.length === 5) || (!f.fecha && f.tipo === 'fecha'));
  const [error, setError] = useState('');
  const enviado = useRef(false);

  const poner = (campo: keyof typeof v) => ({
    value: v[campo],
    onChange: (e: { target: { value: string } }) => setV({ ...v, [campo]: e.target.value }),
  });

  const sitio = v.tipo === 'restaurante' || v.tipo === 'plan' || v.tipo === 'viaje';
  const estados = estadosDe(v.tipo);
  const conFecha = v.tipo === 'fecha' || !!f.fecha;

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    if (enviado.current) return;
    const titulo = v.titulo.trim();
    const enlace = v.enlace.trim();
    const precio = v.precio.trim() ? leerPrecio(v.precio) : undefined;
    const dia = componerFecha(fecha);
    if (!titulo) return setError('Ponle un título.');
    if (enlace && !esEnlaceSeguro(enlace)) return setError('El enlace tiene que empezar por https:// o http://');
    if (precio !== undefined && !(precio >= 0 && precio <= 1e9)) return setError('El precio no es un número válido.');
    if (dia === null || (v.tipo === 'fecha' && !dia)) return setError('Revisa la fecha: falta el día o el mes, o no existe.');

    const nueva: Ficha = { ...f, tipo: v.tipo, titulo, modificado: new Date().toISOString() };
    for (const campo of ['detalle', 'categoria', 'ocasion', 'ciudad', 'pais', 'cocina', 'mapa'] as const) {
      const valor = v[campo].trim();
      if (valor) nueva[campo] = valor;
      else delete nueva[campo];
    }
    if (estados.length) nueva.estado = estados.includes(v.estado) ? v.estado : estados[0];
    else delete nueva.estado;
    if (enlace) nueva.enlace = enlace;
    else delete nueva.enlace;
    if (precio !== undefined) nueva.precio = precio;
    else delete nueva.precio;
    const etiquetas = v.etiquetas.split(',').map((x) => x.trim().slice(0, 80)).filter(Boolean);
    if (etiquetas.length) nueva.etiquetas = etiquetas;
    else delete nueva.etiquetas;
    delete nueva.fecha;
    delete nueva.recurrente;
    if (dia) {
      nueva.fecha = dia;
      if (anual || dia.length === 5) nueva.recurrente = 'anual';
    }
    try {
      validarFicha(nueva);
    } catch (err) {
      return setError(err instanceof ErrorDatos ? err.message : 'Hay algún dato que no se puede guardar.');
    }
    enviado.current = true; // a second submit would close the sheet underneath too
    if (await mutar((c) => guardarFicha(c, nueva))) cerrar();
    else enviado.current = false;
  };

  return (
    <Hoja
      titulo="Editar"
      alCerrar={cerrar}
      activa={activa}
      clase="lateral"
      accion={
        <button type="submit" form="editar" className="boton principal compacto">
          Guardar
        </button>
      }
    >
      <form id="editar" onSubmit={guardar} noValidate>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <Campo etiqueta="Tipo">
          <select value={v.tipo} onChange={(e) => setV({ ...v, tipo: e.target.value as Tipo })}>
            {TIPOS.map((t) => (
              <option key={t} value={t}>
                {NOMBRE_TIPO[t]}
              </option>
            ))}
          </select>
        </Campo>
        <Campo etiqueta="Título">
          <input {...poner('titulo')} maxLength={300} autoComplete="off" />
        </Campo>
        <Campo etiqueta="Detalle">
          <textarea {...poner('detalle')} rows={3} maxLength={5000} />
        </Campo>
        {(v.tipo === 'gusto' || v.tipo === 'no_gusto') && (
          <Campo etiqueta="Categoría">
            <select {...poner('categoria')}>
              <option value="">Sin categoría</option>
              {[...new Set([...CATEGORIAS, ...(f.categoria ? [f.categoria] : [])])].map((c) => (
                <option key={c} value={c}>
                  {mayuscula(c)}
                </option>
              ))}
            </select>
          </Campo>
        )}
        {estados.length > 0 && (
          <Campo etiqueta="Estado">
            <select {...poner('estado')}>
              {estados.map((x) => (
                <option key={x} value={x}>
                  {nombreEstado(v.tipo, x)}
                </option>
              ))}
            </select>
          </Campo>
        )}
        {v.tipo === 'regalo' && (
          <div className="dos">
            <Campo etiqueta="Ocasión">
              <input {...poner('ocasion')} list="ocasiones" maxLength={80} />
              <datalist id="ocasiones">
                {OCASIONES.map((o) => (
                  <option key={o} value={o} />
                ))}
              </datalist>
            </Campo>
            <Campo etiqueta="Precio (€)">
              <input {...poner('precio')} inputMode="decimal" />
            </Campo>
          </div>
        )}
        {v.tipo === 'restaurante' && (
          <Campo etiqueta="Cocina">
            <input {...poner('cocina')} maxLength={120} />
          </Campo>
        )}
        {sitio && (
          <>
            <div className="dos">
              <Campo etiqueta="Ciudad">
                <input {...poner('ciudad')} maxLength={120} />
              </Campo>
              <Campo etiqueta="País">
                <input {...poner('pais')} maxLength={120} />
              </Campo>
            </div>
            <Campo etiqueta="Buscar en el mapa como" ayuda="Si lo dejas vacío se busca por el título y la ciudad.">
              <input {...poner('mapa')} maxLength={500} />
            </Campo>
          </>
        )}
        {(sitio || v.tipo === 'regalo' || f.enlace) && (
          <Campo etiqueta="Enlace">
            <input {...poner('enlace')} type="url" inputMode="url" placeholder="https://" autoCapitalize="none" />
          </Campo>
        )}
        {conFecha && (
          <>
            <CamposFecha valor={fecha} cambiar={setFecha} />
            <label className="casilla">
              <input type="checkbox" checked={anual} onChange={(e) => setAnual(e.target.checked)} />
              Se repite cada año
            </label>
          </>
        )}
        <Campo etiqueta="Etiquetas" ayuda="Separadas por comas.">
          <input {...poner('etiquetas')} />
        </Campo>
      </form>
    </Hoja>
  );
}
