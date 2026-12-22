import { aIso, aUtc, diaLocal, ocurrencia, type Dia } from './fechas.ts';
import type { Ficha } from './tipos.ts';

export const TITULO_DISCRETO = 'Recordatorio C';

const escapar = (t: string) => t.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n');

/** RFC 5545 line folding: at most 75 octets per line, without splitting characters. */
function plegar(linea: string): string {
  const utf8 = new TextEncoder();
  let salida = '';
  let octetos = 0;
  for (const c of linea) {
    const n = utf8.encode(c).length;
    if (octetos + n > 75) {
      salida += '\r\n ';
      octetos = 1;
    }
    salida += c;
    octetos += n;
  }
  return salida;
}

// The UID must be stable (so re-adding updates the event) but must not reveal the entry id.
function huella(t: string): string {
  let h = 0xcbf29ce484222325n;
  for (const c of t) h = BigInt.asUintN(64, (h ^ BigInt(c.codePointAt(0)!)) * 0x100000001b3n);
  return h.toString(16).padStart(16, '0');
}

const compacta = (d: Dia) => aIso(d).replaceAll('-', '');

export function crearIcs(ficha: Ficha, titulo: string, ahora = new Date()): string {
  if (!ficha.fecha) throw new Error('La ficha no tiene fecha.');
  const { dia, anual } = ocurrencia(ficha.fecha, ficha.recurrente, diaLocal(ahora));
  const siguiente = new Date(aUtc(dia) + 86_400_000);
  const fin = { a: siguiente.getUTCFullYear(), m: siguiente.getUTCMonth() + 1, d: siguiente.getUTCDate() };
  const resumen = escapar(titulo.trim() || TITULO_DISCRETO);
  // Triggers count back from midnight of the event day, so each alarm rings at 09:00.
  const alarmas = ['-P29DT15H', '-P6DT15H', '-PT15H'].flatMap((cuando) => [
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${resumen}`,
    `TRIGGER:${cuando}`,
    'END:VALARM',
  ]);
  const lineas = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Notas C//ES',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${huella(ficha.id)}@notas-c`,
    `DTSTAMP:${ahora.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`,
    `DTSTART;VALUE=DATE:${compacta(dia)}`,
    `DTEND;VALUE=DATE:${compacta(fin)}`,
    // "Last day of February" is the 29th in leap years and the 28th otherwise.
    ...(anual ? [ficha.fecha.endsWith('02-29') ? 'RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1' : 'RRULE:FREQ=YEARLY'] : []),
    `SUMMARY:${resumen}`,
    'TRANSP:TRANSPARENT',
    ...alarmas,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lineas.map(plegar).join('\r\n') + '\r\n';
}
