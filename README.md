# Notas C

Libreta privada para recordar detalles: gustos, regalos, planes, restaurantes y fechas. Es una app web instalable (PWA) que funciona sin conexión y guarda todo cifrado en el propio dispositivo. No hay servidor, cuentas ni peticiones a terceros.

## Instalarla en el iPhone

1. Abre la web en Safari.
2. Compartir → **Añadir a pantalla de inicio**.
3. Abre la app desde su icono, crea el PIN e importa ahí tu archivo. Safari y la app instalada guardan los datos por separado.

Necesita iOS 16.4 o posterior.

## Seguridad

- Los datos se cifran con AES-GCM. La clave está protegida por el PIN (PBKDF2, 600.000 iteraciones) y por una clave del dispositivo que el navegador no permite exportar.
- Se bloquea tras un minuto en segundo plano.
- **Un PIN olvidado no se recupera.** Haz copias de seguridad (Ajustes → Hacer una copia) y guarda su contraseña.
- Un PIN de 6 cifras frena a quien coge el teléfono; no sustituye al bloqueo del propio dispositivo.

## Archivos `.notasc`

Las copias de seguridad y los paquetes de datos usan el mismo formato cifrado. También se pueden crear y abrir desde la terminal (Node 26):

```sh
NOTAS_CLAVE='una contraseña larga' node scripts/cifrar.mjs cifrar paquete.json paquete.notasc
NOTAS_CLAVE='una contraseña larga' node scripts/cifrar.mjs descifrar paquete.notasc paquete.json
```

En PowerShell: `$env:NOTAS_CLAVE = '...'` antes del comando. El JSON descifrado queda en claro: bórralo cuando no lo necesites.

## Desarrollo

```sh
npm install
npm run dev        # servidor de desarrollo
npm test           # tests unitarios
npm run lint
npm run typecheck
npm run build
npm run e2e        # recorrido en Chrome, sin ventana
npm run capturas   # capturas de todas las pantallas en capturas/
```

Las pruebas usan el Chrome instalado en el sistema. Todos los datos de ejemplo son inventados.

Al subir a `main`, GitHub Actions ejecuta las comprobaciones y publica en GitHub Pages (en los ajustes del repositorio, Pages → Source: **GitHub Actions**).

## Licencias

Las tipografías Fraunces y Source Sans 3 se distribuyen con la licencia SIL Open Font License 1.1 (ver `public/licencias/`).
