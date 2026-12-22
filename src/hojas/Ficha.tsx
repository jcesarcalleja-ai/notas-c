import { useRef } from 'react';
import { useApp } from '../app/contexto.ts';
import { useMarcarHecho } from '../app/marcar.ts';
import { aIso, cuentaAtras, formatearDia, formatearFecha, ocurrencia } from '../datos/fechas.ts';
import { borrarFicha, guardarFicha, recuperarFicha } from '../datos/fusion.ts';
import { NOMBRE_TIPO, NOMBRE_VALORACION, VER_EN, estadoDe, formatearPrecio, mayuscula, nombreEstado, textoYa } from '../datos/nombres.ts';
import { VALORACIONES, estadosDe, type Ficha as TFicha, type Origen } from '../datos/tipos.ts';
import { enlaceMapa } from '../pantallas/Sitios.tsx';
import { Campo, Hoja, Selector } from '../ui/comunes.tsx';
import { Icono } from '../ui/Icono.tsx';

const FUENTE = { whatsapp: 'WhatsApp', tiktok: 'TikTok', instagram: 'Instagram', manual: 'Apuntado a mano' } as const;

function Procedencia({ o }: { o: Origen }) {
  const pie = [o.autor && (o.autor === 'ella' ? 'Ella' : 'Tú'), o.fecha && formatearFecha(o.fecha), FUENTE[o.fuente]].filter(Boolean).join(' · ');
  return (
    <li className="procedencia">
      {o.miniatura && <img src={o.miniatura} alt="Miniatura del vídeo" width="72" height="96" />}
      <div>
        {o.cita && <blockquote>«{o.cita}»</blockquote>}
        <p className="suave">{pie}</p>
        {o.url && (
          <a href={o.url} target="_blank" rel="noopener noreferrer">
            <Icono n="enlace" t={16} /> {VER_EN[o.fuente]}
          </a>
        )}
      </div>
    </li>
  );
}

function textoDeFecha(f: TFicha): string {
  const o = ocurrencia(f.fecha!, f.recurrente);
  const conAnio = /^\d{4}-/.test(f.fecha!);
  const [a, m, d] = conAnio ? f.fecha!.split('-').map(Number) : [o.dia.a, ...f.fecha!.split('-').map(Number)];
  const base = formatearDia({ a: a!, m: m!, d: d! }, { day: 'numeric', month: 'long', year: conAnio ? 'numeric' : undefined });
  return `${base}${o.anual ? ', cada año' : ''} · ${cuentaAtras(o.dias).toLowerCase()}`;
}

export function HojaFicha({ id, activa }: { id: string; activa: boolean }) {
  const { contenido, hoy, mutar, abrir, cerrar, avisar } = useApp();
  const marcar = useMarcarHecho();
  const f = contenido.fichas.find((x) => x.id === id);
  const borrando = useRef(false);
  if (!f) {
    return (
      <Hoja titulo="Ficha" alCerrar={cerrar} activa={activa} clase="lateral" volver>
        <p className="hueco">Esta ficha ya no existe.</p>
      </Hoja>
    );
  }

  const cambiar = (parcial: Partial<TFicha>) =>
    mutar((c) => {
      const actual = c.fichas.find((x) => x.id === id);
      return actual ? guardarFicha(c, { ...actual, ...parcial, modificado: new Date().toISOString() }) : c;
    });

  const borrar = async () => {
    if (borrando.current) return;
    borrando.current = true;
    if (!(await mutar((c) => borrarFicha(c, id)))) {
      borrando.current = false;
      return;
    }
    cerrar();
    avisar({ texto: 'Ficha borrada', accion: { etiqueta: 'Deshacer', hacer: () => void mutar((c) => recuperarFicha(c, f)) } });
  };

  const estados = estadosDe(f.tipo);
  const datos: [string, string | undefined][] = [
    ['Fecha', f.fecha && textoDeFecha(f)],
    ['Ocasión', f.ocasion],
    ['Precio', f.precio != null ? formatearPrecio(f.precio) : undefined],
    ['Cocina', f.cocina && mayuscula(f.cocina)],
    ['Ciudad', f.ciudad],
    ['País', f.pais],
    ['Categoría', f.categoria && mayuscula(f.categoria)],
    ['Etiquetas', f.etiquetas?.join(', ')],
  ];
  const visibles = datos.filter(([, v]) => v);

  return (
    <Hoja
      titulo={NOMBRE_TIPO[f.tipo]}
      alCerrar={cerrar}
      activa={activa}
      clase="lateral"
      volver
      accion={
        <>
          <button
            type="button"
            className={f.favorito ? 'boton-icono favorito' : 'boton-icono'}
            aria-pressed={!!f.favorito}
            aria-label="Favorito"
            onClick={() => cambiar({ favorito: !f.favorito })}
          >
            <Icono n="estrella" relleno={f.favorito} />
          </button>
          <button type="button" className="boton-icono" aria-label="Editar" onClick={() => abrir({ v: 'editar', id })}>
            <Icono n="editar" />
          </button>
        </>
      }
    >
      <article className="ficha">
        <h3 className="ficha-titulo">{f.titulo}</h3>
        {f.porConfirmar && (
          <div className="duda">
            <span className="sello">Por confirmar</span>
            <p>No es seguro que esto sea así.</p>
            <button type="button" className="boton" onClick={() => cambiar({ porConfirmar: false })}>
              <Icono n="hecho" t={18} /> Confirmar
            </button>
          </div>
        )}
        {f.detalle && <p className="ficha-detalle">{f.detalle}</p>}

        {estados.length > 0 && (
          <Selector
            etiqueta="Estado"
            opciones={estados.map((e) => [e, nombreEstado(f.tipo, e)] as const)}
            valor={estadoDe(f)}
            cambiar={(estado) => void cambiar(estado === 'hecho' ? { estado, hechoEl: f.hechoEl ?? aIso(hoy) } : { estado })}
          />
        )}

        {f.tipo !== 'regalo' && estados.length > 0 && estadoDe(f) === 'pendiente' && (
          <button type="button" className="boton principal ancho" onClick={() => void marcar(f)}>
            <Icono n="hecho" t={20} /> {textoYa(f.tipo)}
          </button>
        )}
        {f.estado === 'hecho' && (
          <section className="hecho" aria-label="Cómo fue">
            <Campo etiqueta="¿Qué día?">
              <input
                type="date"
                value={f.hechoEl ?? ''}
                max={aIso(hoy)}
                onChange={(e) => void cambiar({ hechoEl: e.target.value || undefined })}
              />
            </Campo>
            <Selector
              etiqueta="¿Qué tal?"
              opciones={VALORACIONES.map((v) => [v, NOMBRE_VALORACION[v]] as const)}
              valor={f.valoracion ?? ('' as never)}
              cambiar={(v) => void cambiar({ valoracion: v === f.valoracion ? undefined : v })}
            />
          </section>
        )}

        {visibles.length > 0 && (
          <dl className="datos">
            {visibles.map(([nombre, valor]) => (
              <div key={nombre}>
                <dt>{nombre}</dt>
                <dd>{valor}</dd>
              </div>
            ))}
          </dl>
        )}

        <div className="botonera">
          {(f.tipo === 'restaurante' || f.mapa) && (
            <a className="boton" href={enlaceMapa(f)} target="_blank" rel="noopener noreferrer">
              <Icono n="mapa" t={18} /> Abrir en Google Maps
            </a>
          )}
          {f.enlace && (
            <a className="boton" href={f.enlace} target="_blank" rel="noopener noreferrer">
              <Icono n="enlace" t={18} /> Abrir enlace
            </a>
          )}
          {f.fecha && (
            <button type="button" className="boton" onClick={() => abrir({ v: 'calendario', id })}>
              <Icono n="calendarioMas" t={18} /> Añadir a mi calendario
            </button>
          )}
        </div>

        {f.origen && f.origen.length > 0 && (
          <section>
            <h4>De dónde sale</h4>
            <ul className="procedencias">
              {f.origen.map((o, i) => (
                <Procedencia key={i} o={o} />
              ))}
            </ul>
          </section>
        )}

        <footer className="ficha-pie">
          <p className="suave">
            Apuntada el {formatearFecha(f.creado)}
            {f.modificado !== f.creado && ` · cambiada el ${formatearFecha(f.modificado)}`}
          </p>
          <button type="button" className="boton peligro" onClick={borrar}>
            <Icono n="papelera" t={18} /> Borrar
          </button>
        </footer>
      </article>
    </Hoja>
  );
}
