import { esFechaValida } from '../datos/validar.ts';

export type PartesFecha = { dia: string; mes: string; anio: string };

export function partesDe(fecha?: string): PartesFecha {
  const p = fecha?.split('-') ?? [];
  if (p.length === 3) return { anio: p[0]!, mes: p[1]!, dia: p[2]! };
  return { anio: '', mes: p[0] ?? '', dia: p[1] ?? '' };
}

/** AAAA-MM-DD, MM-DD without a year, '' when empty, or null if it is not a real date. */
export function componerFecha({ dia, mes, anio }: PartesFecha): string | null {
  if (!dia && !mes && !anio) return '';
  const fecha = `${anio ? `${anio}-` : ''}${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`;
  return esFechaValida(fecha) ? fecha : null;
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export function CamposFecha({ valor, cambiar }: { valor: PartesFecha; cambiar: (v: PartesFecha) => void }) {
  return (
    <fieldset className="campos-fecha">
      <legend>Fecha</legend>
      <select aria-label="Día" value={valor.dia} onChange={(e) => cambiar({ ...valor, dia: e.target.value })}>
        <option value="">Día</option>
        {Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0')).map((d) => (
          <option key={d} value={d}>
            {Number(d)}
          </option>
        ))}
      </select>
      <select aria-label="Mes" value={valor.mes} onChange={(e) => cambiar({ ...valor, mes: e.target.value })}>
        <option value="">Mes</option>
        {MESES.map((m, i) => (
          <option key={m} value={String(i + 1).padStart(2, '0')}>
            {m}
          </option>
        ))}
      </select>
      <input
        aria-label="Año (opcional)"
        placeholder="Año"
        inputMode="numeric"
        maxLength={4}
        value={valor.anio}
        onChange={(e) => cambiar({ ...valor, anio: e.target.value.replace(/\D/g, '') })}
      />
    </fieldset>
  );
}
