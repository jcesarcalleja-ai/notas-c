import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { cifrarPaquete, descifrarArchivo } from '../src/datos/notasc.ts';
import { CONTRASENA, datosDeEjemplo } from './datos.ts';

const PIN = '271828';
const COPIA = 'una frase larga de copia';

async function teclear(page: Page, pin: string) {
  const teclado = page.getByRole('group', { name: 'Teclado numérico' });
  for (const cifra of pin) await teclado.getByRole('button', { name: cifra, exact: true }).click();
}

/** Everything that has gone wrong or left the origin while using the app. */
function vigilar(page: Page) {
  const problemas: string[] = [];
  page.on('console', (m) => m.type() === 'error' && problemas.push(m.text()));
  page.on('pageerror', (e) => problemas.push(e.message));
  page.context().on('request', (r) => {
    const url = new URL(r.url());
    if (url.hostname !== 'localhost' && url.protocol !== 'data:' && url.protocol !== 'blob:') problemas.push(`petición externa: ${r.url()}`);
  });
  return problemas;
}

async function segundoPlano(page: Page, oculta: boolean) {
  await page.evaluate((o) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => o });
    document.dispatchEvent(new Event('visibilitychange'));
  }, oculta);
}

test.describe('iPhone', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

  test('recorrido completo', async ({ page, context }) => {
    const problemas = vigilar(page);
    // Headless desktop Chrome has its own share sheet; force the download path here.
    await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { configurable: true, value: undefined }));
    await page.clock.install();
    const archivo = await cifrarPaquete(datosDeEjemplo(), CONTRASENA);

    await test.step('primer uso y PIN', async () => {
      await page.goto('./');
      await expect(page.getByText('Añadir a pantalla de inicio')).toBeVisible();
      await page.getByRole('button', { name: 'Seguir aquí' }).click();
      await teclear(page, PIN);
      await expect(page.getByRole('heading', { name: 'Repite el PIN' })).toBeVisible();
      await teclear(page, '111111');
      await expect(page.getByRole('alert')).toContainText('No coinciden');
      await teclear(page, PIN);
      await expect(page.getByRole('heading', { name: 'Repite el PIN' })).toBeVisible();
      await teclear(page, PIN);
    });

    await test.step('importar', async () => {
      const elegir = page.getByLabel('Archivo .notasc');
      await elegir.setInputFiles({ name: 'paquete.notasc', mimeType: 'application/json', buffer: Buffer.from(archivo) });
      await page.getByLabel('Contraseña del archivo').fill('contraseña equivocada');
      await page.getByRole('button', { name: 'Importar' }).click();
      await expect(page.getByRole('alert')).toContainText('Contraseña incorrecta');
      await elegir.setInputFiles({ name: 'roto.notasc', mimeType: 'application/json', buffer: Buffer.from('{"nada":') });
      await page.getByRole('button', { name: 'Importar' }).click();
      await expect(page.getByRole('alert')).toContainText('dañado');
      await elegir.setInputFiles({ name: 'paquete.notasc', mimeType: 'application/json', buffer: Buffer.from(archivo) });
      await page.getByLabel('Contraseña del archivo').fill(CONTRASENA);
      await page.getByRole('button', { name: 'Importar' }).click();
      await expect(page.getByRole('status')).toContainText('Nuevas600');
      await page.getByRole('button', { name: 'Listo' }).click();
      await expect(page.getByRole('heading', { name: 'Inicio', exact: true })).toBeVisible();
      await expect(page.getByText('Hay una versión nueva')).toHaveCount(0);
    });

    await test.step('buscar sin tildes y ver el origen', async () => {
      await page.getByRole('button', { name: 'Buscar', exact: true }).click();
      await page.getByRole('searchbox').fill('PEONIAS de verdad');
      await page.getByRole('button', { name: /Peonías blancas/ }).click();
      const ficha = page.getByRole('dialog', { name: 'Le gusta' });
      await expect(ficha.getByText('«es que las peonías blancas me pueden, de verdad»')).toBeVisible();
      await page.goBack();
      await expect(ficha).toHaveCount(0);
      await page.getByRole('button', { name: 'Cerrar' }).click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
    });

    await test.step('captura rápida', async () => {
      await page.getByRole('button', { name: 'Apuntar algo' }).click();
      await page.getByLabel('Lo que quieres recordar').fill('Una cometa roja para la playa');
      await page.getByRole('button', { name: 'Regalo', exact: true }).click();
      await page.getByRole('button', { name: 'Guardar' }).click();
      await expect(page.getByText('Guardado en «Regalo»')).toBeVisible();
      await page.getByRole('button', { name: 'Ver', exact: true }).click();
      await expect(page.getByRole('dialog', { name: 'Regalo' }).getByRole('heading', { name: 'Una cometa roja para la playa' })).toBeVisible();
    });

    await test.step('editar, favorito, estado, borrar y deshacer', async () => {
      await page.getByRole('button', { name: 'Editar' }).click();
      const editar = page.getByRole('dialog', { name: 'Editar' });
      await editar.getByLabel('Título').fill('Cometa roja grande');
      await editar.getByLabel('Precio (€)').fill('24,50');
      await editar.getByLabel('Enlace').fill('javascript:alert(1)');
      await editar.getByRole('button', { name: 'Guardar' }).click();
      await expect(editar.getByRole('alert')).toContainText('enlace');
      await editar.getByLabel('Enlace').fill('https://example.com/cometa');
      await editar.getByRole('button', { name: 'Guardar' }).click();

      const ficha = page.getByRole('dialog', { name: 'Regalo' });
      await expect(ficha.getByRole('heading', { name: 'Cometa roja grande' })).toBeVisible();
      await expect(ficha.getByText('24,50 €')).toBeVisible();
      await ficha.getByRole('button', { name: 'Favorito' }).click();
      await expect(ficha.getByRole('button', { name: 'Favorito' })).toHaveAttribute('aria-pressed', 'true');
      await ficha.getByRole('button', { name: 'Comprado' }).click();
      await expect(ficha.getByRole('button', { name: 'Comprado' })).toHaveAttribute('aria-pressed', 'true');
      await ficha.getByRole('button', { name: 'Borrar' }).click();
      await expect(ficha).toHaveCount(0);
      await page.getByRole('button', { name: 'Deshacer' }).click();
      await page.getByRole('navigation').getByRole('button', { name: 'Regalos' }).click();
      await expect(page.getByRole('region', { name: 'Comprado, sin entregar' }).getByRole('button', { name: /Cometa roja grande/ })).toBeVisible();
    });

    await test.step('calendario', async () => {
      await page.getByRole('navigation').getByRole('button', { name: 'Inicio' }).click();
      await page.getByRole('button', { name: 'Ver todas las fechas' }).click();
      await page.getByRole('button', { name: 'Añadir a mi calendario' }).first().click();
      await expect(page.getByLabel('Nombre del evento')).toHaveValue('Recordatorio C');
      const [descarga] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('dialog').getByRole('button', { name: 'Añadir a mi calendario' }).click(),
      ]);
      expect(descarga.suggestedFilename()).toBe('recordatorio.ics');
      const ics = readFileSync(await descarga.path(), 'utf8');
      expect(ics).toContain('SUMMARY:Recordatorio C');
      expect(ics).not.toContain('cerámica');

      // With a share sheet available the file goes there instead.
      await page.evaluate(() => {
        Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
        Object.defineProperty(navigator, 'share', {
          configurable: true,
          value: async (d: ShareData) => void (document.body.dataset.compartido = d.files![0]!.name),
        });
      });
      await page.getByRole('button', { name: 'Añadir a mi calendario' }).first().click();
      await page.getByRole('dialog').getByRole('button', { name: 'Añadir a mi calendario' }).click();
      await expect(page.locator('body')).toHaveAttribute('data-compartido', 'recordatorio.ics');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await page.evaluate(() => Object.defineProperty(navigator, 'canShare', { configurable: true, value: undefined }));
    });

    await test.step('marcar como visto, valorarlo y deshacer', async () => {
      await page.getByRole('navigation').getByRole('button', { name: 'Planes' }).click();
      await page.getByRole('button', { name: /Pelis y series/ }).click();
      const peli = page.getByRole('listitem').filter({ hasText: 'La casa del faro' });
      await peli.getByRole('button', { name: 'Ya lo hemos visto' }).click();
      await expect(peli).toHaveCount(0);
      await page.getByRole('button', { name: 'Deshacer' }).click();
      await peli.getByRole('button', { name: 'Ya lo hemos visto' }).click();
      await page.getByRole('button', { name: 'Volver' }).click();
      await page.getByRole('button', { name: /Ya lo habéis hecho/ }).click();
      await peli.getByRole('button', { name: /^La casa del faro/ }).click();
      await expect(page.getByLabel('¿Qué día?')).not.toHaveValue('');
      await page.getByRole('button', { name: 'Repetimos', exact: true }).click();
      await page.getByRole('dialog', { name: 'Peli o serie' }).getByRole('button', { name: 'Volver' , exact: true }).click();
      await expect(peli).toContainText('Repetimos');
      await page.getByRole('button', { name: 'Volver' }).click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
    });

    let archivoCopia = '';
    await test.step('exportar una copia', async () => {
      await page.getByRole('button', { name: 'Ajustes' }).click();
      await page.getByRole('button', { name: 'Hacer una copia de seguridad' }).click();
      await page.getByLabel('Contraseña de la copia').fill('corta');
      await page.getByRole('button', { name: 'Crear copia' }).click();
      await expect(page.getByRole('alert')).toContainText('10 caracteres');
      await page.getByLabel('Contraseña de la copia').fill(COPIA);
      await page.getByLabel('Repite la contraseña').fill(COPIA);
      await page.getByRole('button', { name: 'Crear copia' }).click();
      const [descarga] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Guardar copia' }).click()]);
      archivoCopia = readFileSync(await descarga.path(), 'utf8');
      const copia = await descifrarArchivo(archivoCopia, COPIA);
      const cometa = copia.fichas.find((f) => f.titulo === 'Cometa roja grande');
      expect(cometa).toMatchObject({ precio: 24.5, favorito: true, estado: 'comprado' });
      expect(copia.local?.editadas).toContain(cometa!.id);
      await expect(page.getByText('Última copia:')).toBeVisible();
      await page.getByRole('button', { name: 'Cerrar' }).click();
    });

    await test.step('reimportar la copia no cambia nada', async () => {
      await page.getByRole('button', { name: 'Ajustes' }).click();
      await page.getByRole('button', { name: 'Importar un archivo' }).click();
      await page.getByLabel('Archivo .notasc').setInputFiles({ name: 'c.notasc', mimeType: 'application/json', buffer: Buffer.from(archivoCopia) });
      await page.getByLabel('Contraseña del archivo').fill(COPIA);
      await page.getByRole('button', { name: 'Importar', exact: true }).click();
      const resumen = page.getByRole('status').filter({ hasText: 'Archivo importado' });
      await expect(resumen).toContainText('Nuevas0');
      await expect(resumen).toContainText('Actualizadas0');
      await page.getByRole('button', { name: 'Listo' }).click();
      await expect(page.getByRole('dialog', { name: 'Importar' })).toHaveCount(0);
      await page.getByRole('button', { name: 'Cerrar' }).click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
    });

    await test.step('nada en claro en el navegador', async () => {
      const disco = await page.evaluate(async () => {
        const db = await new Promise<IDBDatabase>((ok) => {
          const p = indexedDB.open('notas-c');
          p.onsuccess = () => ok(p.result);
        });
        const valores = await new Promise<unknown[]>((ok) => {
          const p = db.transaction('kv').objectStore('kv').getAll();
          p.onsuccess = () => ok(p.result);
        });
        const bytes = (v: unknown) => (v instanceof Uint8Array ? new TextDecoder().decode(v) : v);
        const caches_ = await Promise.all((await caches.keys()).map(async (n) => (await (await caches.open(n)).keys()).map((r) => r.url)));
        return JSON.stringify([valores, caches_, { ...localStorage }, { ...sessionStorage }, location.href, document.title, history.state], (_, v) => bytes(v));
      });
      for (const secreto of ['Cleo', 'Peonías', 'cometa', PIN]) expect(disco).not.toContain(secreto);
    });

    await test.step('bloquear y desbloquear', async () => {
      await page.getByRole('button', { name: 'Ajustes' }).click();
      await page.getByRole('button', { name: 'Bloquear ahora' }).click();
      await expect(page.getByText('Escribe tu PIN.')).toBeVisible();
      await expect(page.getByText('Cometa roja grande')).toHaveCount(0);
      await teclear(page, '000000');
      await expect(page.getByRole('alert')).toContainText('PIN incorrecto');
      await teclear(page, PIN);
      await expect(page.getByRole('navigation')).toBeVisible();
    });

    await test.step('en segundo plano se tapa, y tras un minuto se bloquea', async () => {
      await segundoPlano(page, true);
      await expect(page.locator('#raiz')).toBeHidden();
      await page.clock.fastForward(20_000);
      await segundoPlano(page, false);
      await expect(page.getByRole('navigation')).toBeVisible();
      await segundoPlano(page, true);
      await page.clock.fastForward(61_000);
      await segundoPlano(page, false);
      await expect(page.getByText('Escribe tu PIN.')).toBeVisible();
    });

    await test.step('recargar sin conexión', async () => {
      await page.evaluate(async () => {
        await navigator.serviceWorker.ready;
      });
      await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
      await context.setOffline(true);
      await page.reload();
      await teclear(page, PIN);
      await page.getByRole('navigation').getByRole('button', { name: 'Regalos' }).click();
      await expect(page.getByRole('button', { name: /Cometa roja grande/ })).toBeVisible();
      await context.setOffline(false);
    });

    expect(problemas).toEqual([]);
  });
});

test.describe('ordenador', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('se maneja con el teclado y guarda lo apuntado', async ({ page }) => {
    const problemas = vigilar(page);
    await page.goto('./');
    await page.getByRole('button', { name: 'Seguir aquí' }).press('Enter');
    for (const cifra of PIN) await page.keyboard.press(cifra);
    await expect(page.getByRole('heading', { name: 'Repite el PIN' })).toBeVisible();
    for (const cifra of PIN) await page.keyboard.press(cifra);
    await page.getByRole('button', { name: 'Empezar vacía' }).press('Enter');
    await expect(page.getByText('La libreta está en blanco')).toBeVisible();

    await page.keyboard.press('n');
    await expect(page.getByLabel('Lo que quieres recordar')).toBeFocused();
    await page.keyboard.type('Le gustan los faros');
    await page.keyboard.press('Enter');
    await expect(page.getByText('Guardado en «Le gusta»')).toBeVisible();

    await page.keyboard.press('/');
    await expect(page.getByRole('searchbox')).toBeFocused();
    await page.keyboard.type('faros');
    await expect(page.getByRole('dialog').getByRole('button', { name: /Le gustan los faros/ })).toBeVisible();
    // Focus stays inside the open sheet.
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !document.activeElement?.closest('.marco'))).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);

    // Closing a sheet gives the focus back to the control that opened it.
    const ajustes = page.getByRole('button', { name: 'Ajustes' });
    await ajustes.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Ajustes' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(ajustes).toBeFocused();

    await page.reload();
    await expect(page.getByText('Escribe tu PIN.')).toBeVisible();
    for (const cifra of PIN) await page.keyboard.press(cifra);
    await page.getByRole('navigation').getByRole('button', { name: 'Ella' }).click();
    await page.getByRole('button', { name: /^Otros/ }).click();
    await expect(page.getByRole('button', { name: /Le gustan los faros/ })).toBeVisible();
    expect(problemas).toEqual([]);
  });
});

test('avisa de una versión nueva y la aplica al pedirlo', async ({ page }) => {
  await page.goto('./');
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  const original = readFileSync('dist/sw.js', 'utf8');
  try {
    writeFileSync('dist/sw.js', original.replace(/notas-c-[0-9a-f]{12}/, 'notas-c-000000000000'));
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())!.update());
    await expect(page.getByText('Hay una versión nueva')).toBeVisible();
    await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Actualizar' }).click()]);
    await expect.poll(() => page.evaluate(() => caches.keys())).toEqual(['notas-c-000000000000']);
    await expect(page.getByRole('button', { name: 'Seguir aquí' })).toBeVisible();
  } finally {
    writeFileSync('dist/sw.js', original);
  }
});

test('vuelve a llenar su caché si otro sitio del mismo origen la borra', async ({ page, context }) => {
  await page.goto('./');
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await page.evaluate(async () => {
    for (const k of await caches.keys()) await caches.delete(k);
  });
  await page.reload();
  await page.getByRole('button', { name: 'Seguir aquí' }).waitFor();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Seguir aquí' })).toBeVisible();
});
