import { useRef } from 'react';
import { useApp } from '../app/contexto.ts';
import { useAlternarHecho } from '../app/marcar.ts';
import { aIso, cuentaAtras, formatearDia, formatearFecha, ocurrencia } from '../datos/fechas.ts';
import { borrarFicha, guardarFicha, recuperarFicha } from '../datos/fusion.ts';
import { NOMBRE_TIPO, NOMBRE_VALORACION, VER_EN, estadoDe, formatearPrecio, mayuscula, nombreEstado, textoYa } from '../datos/nombres.ts';
import { VALORACIONES, estadosDe, type Ficha as TFicha, type Origen } from '../datos/tipos.ts';
import { sePuedeMarcar } from '../pantallas/piezas.tsx';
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
  const alternar = useAlternarHecho();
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

  const hecho = sePuedeMarcar(f) && estadoDe(f) === 'hecho';
  const video = f.origen?.find((o) => o.url && (o.fuente === 'tiktok' || o.fuente === 'instagram'));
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
            <p>No es seguro que esto sea así.</p>
            <button type="button" className="boton" onClick={() => cambiar({ porConfirmar: false })}>
              <Icono n="hecho" t={18} /> Confirmar
            </button>
          </div>
        )}
        {f.detalle && <p className="ficha-detalle">{f.detalle}</p>}

        <div className="acciones">
          {(f.tipo === 'restaurante' || f.mapa) && (
            <a className="accion" href={enlaceMapa(f)} target="_blank" rel="noopener noreferrer">
              <Icono n="mapa" t={24} /> Mapa
            </a>
          )}
          {video && (
            <a className="accion" href={video.url} target="_blank" rel="noopener noreferrer">
              <Icono n="ver" t={24} /> {FUENTE[video.fuente]}
            </a>
          )}
          {f.enlace && (
            <a className="accion" href={f.enlace} target="_blank" rel="noopener noreferrer">
              <Icono n="enlace" t={24} /> Enlace
            </a>
          )}
          {f.fecha && (
            <button type="button" className="accion" onClick={() => abrir({ v: 'calendario', id })}>
              <Icono n="calendarioMas" t={24} /> Calendario
            </button>
          )}
        </div>

        {f.compras && f.compras.length > 0 && (
          <section className="compras">
            <h4>Qué comprar</h4>
            <ul className="tarjeta">
              {f.compras.map((c) => (
                <li key={c.nombre} className="fila compra">
                  <span className="fila-texto">
                    <span>{c.nombre}</span>
                    {c.precio != null && <span className="fila-datos">{formatearPrecio(c.precio)}</span>}
                  </span>
                  {c.enlace && (
                    <a className="boton compacto" href={c.enlace} target="_blank" rel="noopener noreferrer" aria-label={`Ver en la tienda: ${c.nombre}`}>
                      Ver
                    </a>
                  )}
                </li>
              ))}
            </ul>
            <p className="suave">Precios del {formatearFecha(f.creado)}: pueden cambiar.</p>
          </section>
        )}

        {f.tipo === 'regalo' && (
          <Selector
            etiqueta="Estado"
            opciones={estadosDe(f.tipo).map((e) => [e, nombreEstado(f.tipo, e)] as const)}
            valor={estadoDe(f)}
            cambiar={(estado) => void cambiar({ estado })}
          />
        )}
        {sePuedeMarcar(f) && (
          <button type="button" className={hecho ? 'boton ancho' : 'boton principal ancho'} onClick={() => void alternar(f)}>
            {!hecho && <Icono n="hecho" t={20} />} {hecho ? 'Volver a pendiente' : textoYa(f.tipo)}
          </button>
        )}
        {hecho && (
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
