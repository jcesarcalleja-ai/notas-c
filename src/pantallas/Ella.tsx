import { useApp, useRecordado } from '../app/contexto.ts';
import { mayuscula } from '../datos/nombres.ts';
import { CATEGORIAS, type Ficha, type Tipo } from '../datos/tipos.ts';
import { Selector, Vacio } from '../ui/comunes.tsx';
import { Cabecera, Fila } from './piezas.tsx';

const SECCIONES = [
  ['gusto', 'Gustos'],
  ['no_gusto', 'No gustos'],
  ['talla', 'Tallas'],
  ['cuidado', 'Cuidados'],
  ['persona', 'Personas'],
  ['nota', 'Notas'],
] as const;
type Seccion = (typeof SECCIONES)[number][0];

const VACIOS: Record<Seccion, string> = {
  gusto: 'Esa canción, ese postre, esa flor. Apúntalo antes de que se olvide.',
  no_gusto: 'Saber lo que no le gusta ahorra muchos disgustos.',
  talla: 'Camiseta, pantalón, zapatos, anillo: tenlas a mano cuando haga falta.',
  cuidado: 'Alergias, manías o lo que le sienta bien en un mal día.',
  persona: 'La gente importante de su vida, para no perderse con los nombres.',
  nota: 'Todo lo que no encaja en otro sitio.',
};

const porTitulo = (a: Ficha, b: Ficha) => Number(!!b.favorito) - Number(!!a.favorito) || a.titulo.localeCompare(b.titulo, 'es');

const orden = (c: string) => {
  const i = CATEGORIAS.indexOf(c as (typeof CATEGORIAS)[number]);
  return i < 0 ? CATEGORIAS.length - 1.5 : i;
};

export function Ella() {
  const { contenido, abrir } = useApp();
  const [seccion, setSeccion] = useRecordado<Seccion>('ella', 'gusto');
  const [categoria, setCategoria] = useRecordado('ella-categoria', '');
  const conCategorias = seccion === 'gusto' || seccion === 'no_gusto';
  const deSeccion = contenido.fichas.filter((f) => f.tipo === (seccion as Tipo)).sort(porTitulo);

  const grupos = new Map<string, Ficha[]>();
  if (conCategorias) {
    for (const f of deSeccion) {
      const c = f.categoria || 'otros';
      grupos.set(c, [...(grupos.get(c) ?? []), f]);
    }
  }
  const categorias = [...grupos.keys()].sort((a, b) => orden(a) - orden(b));
  const elegida = categorias.includes(categoria) ? categoria : '';

  return (
    <>
      <Cabecera titulo={contenido.perfil.nombre || 'Ella'} sobre="Ella" />
      <Selector etiqueta="Apartado" clase="pestanillas tres" opciones={SECCIONES} valor={seccion} cambiar={setSeccion} />
      {categorias.length > 1 && (
        <div className="filtros">
          <select aria-label="Categoría" value={elegida} onChange={(e) => setCategoria(e.target.value)}>
            <option value="">Todas las categorías</option>
            {categorias.map((c) => (
              <option key={c} value={c}>
                {mayuscula(c)} ({grupos.get(c)!.length})
              </option>
            ))}
          </select>
        </div>
      )}

      {!deSeccion.length ? (
        <Vacio icono="ella" titulo="Aún no hay nada aquí" texto={VACIOS[seccion]}>
          <button type="button" className="boton principal" onClick={() => abrir({ v: 'captura', tipo: seccion })}>
            Apuntar
          </button>
        </Vacio>
      ) : conCategorias ? (
        <div className="columnas">
          {categorias
            .filter((c) => !elegida || c === elegida)
            .map((c) => (
              <section className="grupo" key={c}>
                <h2>{mayuscula(c)}</h2>
                <ul className="lista rayada">
                  {grupos.get(c)!.map((f) => (
                    <Fila key={f.id} f={f} />
                  ))}
                </ul>
              </section>
            ))}
        </div>
      ) : (
        <ul className="lista rayada en-columnas">
          {deSeccion.map((f) => (
            <Fila key={f.id} f={f} />
          ))}
        </ul>
      )}
    </>
  );
}
