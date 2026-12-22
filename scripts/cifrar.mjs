// Converts a JSON package to .notasc and back, with the same code as the app.
// Needs Node 24+ (it imports the TypeScript sources directly).
//   NOTAS_CLAVE=... node scripts/cifrar.mjs cifrar paquete.json paquete.notasc
//   NOTAS_CLAVE=... node scripts/cifrar.mjs descifrar paquete.notasc paquete.json
import { readFile, writeFile } from 'node:fs/promises';
import { MIN_CONTRASENA, cifrarPaquete, descifrarArchivo } from '../src/datos/notasc.ts';
import { validarPaquete } from '../src/datos/validar.ts';

function salir(mensaje) {
  console.error(mensaje);
  process.exit(1);
}

const [orden, entrada, salida] = process.argv.slice(2);
if (!['cifrar', 'descifrar'].includes(orden) || !entrada || !salida) {
  salir('Uso: node scripts/cifrar.mjs cifrar|descifrar <entrada> <salida>  (contraseña en la variable NOTAS_CLAVE)');
}
const contrasena = process.env.NOTAS_CLAVE;
if (!contrasena) salir('Falta la variable de entorno NOTAS_CLAVE.');

try {
  let texto = await readFile(entrada, 'utf8');
  if (texto.charCodeAt(0) === 0xfeff) texto = texto.slice(1);
  if (orden === 'cifrar') {
    if ([...contrasena.normalize('NFC')].length < MIN_CONTRASENA) salir(`La contraseña necesita al menos ${MIN_CONTRASENA} caracteres.`);
    const paquete = validarPaquete(JSON.parse(texto));
    await writeFile(salida, await cifrarPaquete(paquete, contrasena));
    console.log(`Cifradas ${paquete.fichas.length} fichas.`);
  } else {
    const paquete = await descifrarArchivo(texto, contrasena);
    await writeFile(salida, JSON.stringify(paquete, null, 2));
    console.log(`Descifradas ${paquete.fichas.length} fichas.`);
  }
} catch (e) {
  salir(e.message);
}
