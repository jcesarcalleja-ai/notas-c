// Entirely invented sample data: a fictional person, fictional places.
import type { Ficha, Origen, Paquete, Tipo } from '../src/datos/tipos.ts';

export const CONTRASENA = 'faro de papel 2024';

const CIUDADES = ['Puerto Lanza', 'Villaserena', 'Monte Alba', 'Costa Brisa', 'San Telmo del Río'];
const COCINAS = ['italiana', 'japonesa', 'brunch', 'mexicana', 'de mercado', 'vegetariana', 'griega'];
const SUJETOS = ['La Higuera', 'El Farol', 'La Nube', 'El Molino', 'La Sardina', 'El Jardín', 'La Cuchara', 'El Tranvía', 'La Azotea'];
const APELLIDOS = ['Azul', 'Verde', 'de Sal', 'del Puerto', 'de Lino', 'del Faro', 'de la Ría', 'del Bosque', 'de Cobre', 'del Norte'];

const GUSTOS: Record<string, string[]> = {
  comida: ['Tarta de queso poco hecha', 'Mandarinas en invierno', 'Pan con tomate', 'Croquetas de setas', 'Chocolate negro con sal'],
  bebida: ['Té de jazmín', 'Café con canela', 'Limonada con hierbabuena', 'Cacao muy espeso'],
  ropa: ['Jerséis de lana gruesa', 'Calcetines de colores', 'Camisas de lino'],
  belleza: ['Bálsamo de miel', 'Esmalte color teja'],
  perfume: ['Aroma de higuera', 'Notas de bergamota'],
  joyas: ['Pendientes pequeños de plata', 'Anillos finos y lisos'],
  música: ['Guitarra acústica tranquila', 'Vinilos de segunda mano', 'Coros en directo'],
  'series y cine': ['Películas de animación hechas a mano', 'Documentales del mar'],
  libros: ['Novelas epistolares', 'Poesía en ediciones pequeñas'],
  aficiones: ['Cerámica los sábados', 'Puzles de mil piezas', 'Acuarela'],
  animales: ['Los galgos', 'Las nutrias'],
  flores: ['Peonías blancas', 'Ramos silvestres', 'Lavanda seca'],
  casa: ['Luz cálida por la noche', 'Mantas de cuadros'],
  lugares: ['Faros', 'Librerías con sillón'],
  detalles: ['Notas escritas a mano', 'Que le guarden el último bocado'],
  otros: ['Los días de niebla', 'Mapas antiguos'],
};

export function datosDeEjemplo(miniatura?: string, total = 600, hoy = new Date()): Paquete {
  let semilla = 7;
  const azar = (n: number) => (semilla = (semilla * 48271) % 2147483647) % n;
  const de = <T,>(l: readonly T[]): T => l[azar(l.length)]!;
  const iso = (dias: number) => new Date(hoy.getTime() + dias * 86_400_000).toISOString().slice(0, 10);

  const fichas: Ficha[] = [];
  const nueva = (tipo: Tipo, titulo: string, extra: Partial<Ficha> = {}) => {
    const n = fichas.length + 1;
    const cuando = new Date(Date.UTC(2025, azar(12), 1 + azar(28), 12)).toISOString();
    fichas.push({ id: `ejemplo-${n}`, tipo, titulo, creado: cuando, modificado: cuando, favorito: azar(11) === 0 || undefined, ...extra });
  };
  const cita = (texto: string): Origen[] => [{ fuente: 'whatsapp', autor: 'ella', cita: texto, fecha: iso(-20 - azar(300)) }];

  nueva('gusto', 'Peonías blancas', {
    categoria: 'flores', favorito: true, detalle: 'Mejor un ramo pequeño y sin lazo.', etiquetas: ['primavera'],
    origen: cita('es que las peonías blancas me pueden, de verdad'),
  });
  const planos = Object.entries(GUSTOS).flatMap(([categoria, l]) => l.map((t) => [categoria, t] as const));
  for (let i = 0; i < Math.round(total * 0.33); i++) {
    const [categoria, t] = planos[i % planos.length]!;
    nueva('gusto', i < planos.length ? t : `${t} (${Math.floor(i / planos.length) + 1})`, {
      categoria,
      detalle: azar(3) ? undefined : 'Lo comentó de pasada una tarde de lluvia.',
      origen: azar(3) ? undefined : cita(`me encanta ${t.toLowerCase()}, en serio`),
      porConfirmar: azar(25) === 0 || undefined,
    });
  }
  const NO = ['El cilantro', 'Las películas de sustos', 'Madrugar en festivo', 'El regaliz', 'Los globos', 'La colonia muy fuerte', 'Esperar colas'];
  for (let i = 0; i < Math.round(total * 0.1); i++) {
    nueva('no_gusto', i < NO.length ? NO[i]! : `${de(NO)} (${i})`, { categoria: de(['comida', 'series y cine', 'detalles', 'otros']) });
  }

  const REGALOS = ['Taller de cerámica', 'Cuaderno de tapas de tela', 'Lámpara de mesa de latón', 'Entradas para el coro', 'Bufanda de mohair', 'Set de acuarelas', 'Vela de higuera', 'Libro ilustrado de faros'];
  for (let i = 0; i < Math.round(total * 0.14); i++) {
    nueva('regalo', i < REGALOS.length ? REGALOS[i]! : `${de(REGALOS)} (${i})`, {
      estado: de(['idea', 'idea', 'idea', 'comprado', 'regalado', 'regalado', 'descartado']),
      ocasion: de(['Navidad', 'Reyes', 'Cumpleaños', 'Aniversario', 'Porque sí']),
      precio: azar(5) ? 8 + azar(90) + (azar(2) ? 0.95 : 0) : undefined,
      enlace: azar(3) ? undefined : 'https://example.com/regalo',
      detalle: azar(3) ? undefined : 'Visto en el escaparate de la calle de atrás.',
    });
  }
  for (let i = 0; i < Math.round(total * 0.15); i++) {
    const nombre = `${de(SUJETOS)} ${de(APELLIDOS)}`;
    const video = i % 4 === 0;
    nueva('restaurante', nombre, {
      ciudad: de(CIUDADES), cocina: de(COCINAS),
      estado: de(['pendiente', 'pendiente', 'pendiente', 'hecho', 'descartado']),
      detalle: azar(2) ? 'Tiene terraza y dicen que el postre merece la visita.' : undefined,
      origen: video
        ? [{ fuente: 'tiktok', url: 'https://example.com/video', fecha: iso(-40), autor: 'ella', cita: 'este tenemos que probarlo', miniatura }]
        : undefined,
      porConfirmar: azar(20) === 0 || undefined,
    });
  }
  const PLANES = ['Ruta al faro al atardecer', 'Cine de verano', 'Mercadillo del domingo', 'Picnic en el embalse', 'Concierto en la plaza', 'Clase de pan', 'Paseo en barca'];
  for (let i = 0; i < Math.round(total * 0.1); i++) {
    if (i === 0) nueva('regalo', 'Kit para una tarde de acuarelas', { estado: 'idea', precio: 25, compras: [{ nombre: 'Cuaderno de acuarela', precio: 10, enlace: 'https://example.com/cuaderno' }, { nombre: 'Pinceles finos', precio: 15 }] });
    if (i < 4) nueva('ver', ['La casa del faro', 'Niebla en el puerto', 'Tres veranos', 'El último tranvía'][i]!, { estado: i === 3 ? 'hecho' : 'pendiente' });
    nueva('plan', i < PLANES.length ? PLANES[i]! : `${de(PLANES)} (${i})`, {
      estado: de(['pendiente', 'pendiente', 'hecho']), ciudad: de(CIUDADES),
      detalle: azar(2) ? 'Mejor entre semana, que hay menos gente.' : undefined,
    });
  }
  for (let i = 0; i < Math.round(total * 0.035); i++) {
    nueva('viaje', `Escapada a ${de(['Isla Coral', 'Valdenieve', 'Los Almendros', 'Cabo Sereno', 'Bahía Quieta'])}`, {
      estado: de(['pendiente', 'pendiente', 'hecho']), pais: de(['España', 'Portugal', 'Italia']),
    });
  }
  nueva('fecha', 'Cumpleaños de Cleo', { fecha: `1996-${iso(12).slice(5)}`, recurrente: 'anual', favorito: true });
  nueva('fecha', 'Aniversario', { fecha: `2021-${iso(47).slice(5)}`, recurrente: 'anual' });
  nueva('fecha', 'Entrega del proyecto de cerámica', { fecha: iso(3) });
  nueva('fecha', 'Feria del libro', { fecha: iso(160) });
  nueva('fecha', 'Día del primer viaje', { fecha: '02-29', recurrente: 'anual' });
  nueva('fecha', 'Examen de conducir', { fecha: iso(-30) });
  for (const [t, d] of [['Camiseta', 'M'], ['Pantalón', '38'], ['Zapatos', '37,5'], ['Anillo', 'Talla 12, mano izquierda'], ['Abrigo', 'M holgada']]) {
    nueva('talla', t!, { detalle: d });
  }
  for (const t of ['Alergia a los kiwis', 'Con migraña: luz baja y silencio', 'Manos frías: llevar guantes', 'Si está de bajón, paseo corto']) {
    nueva('cuidado', t);
  }
  for (const [t, d] of [['Abril', 'Su hermana. Vive en Villaserena.'], ['Bruno', 'Amigo de la facultad.'], ['Nieves', 'Su abuela, la de las rosquillas.'], ['Teo', 'Compañero del taller.']]) {
    nueva('persona', t!, { detalle: d });
  }
  while (fichas.length < total) {
    nueva('nota', `Apunte suelto ${fichas.length}`, { detalle: 'Algo que dijo y que conviene no perder de vista.' });
  }
  return { formato: 'notas-c', version: 1, generado: hoy.toISOString(), perfil: { nombre: 'Cleo' }, fichas };
}
