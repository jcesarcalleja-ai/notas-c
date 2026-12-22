// Screenshots of every screen in light and dark, plus a layout and contrast audit.
import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { cifrarPaquete } from '../src/datos/notasc.ts';
import { CONTRASENA, datosDeEjemplo } from './datos.ts';

const PIN = '271828';
const hallazgos = new Set<string>();

/** Horizontal overflow, touch targets under 44 px and text under WCAG AA contrast. */
async function auditar(page: Page, donde: string) {
  const r = await page.evaluate(() => {
    const fallos: string[] = [];
    const ancho = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > ancho) fallos.push(`desborda ${document.documentElement.scrollWidth}px`);
    for (const c of document.querySelectorAll<HTMLElement>('.hoja-cuerpo')) {
      if (c.scrollWidth > c.clientWidth + 1) fallos.push(`hoja desborda ${c.scrollWidth}>${c.clientWidth}`);
    }
    const activo = (e: Element) => !e.closest('[inert]') && (e as HTMLElement).checkVisibility({ visibilityProperty: true });
    for (const e of document.querySelectorAll('button, a[href], input, select, textarea, summary')) {
      if (!activo(e) || e.matches('.saltar, [type="checkbox"], [type="file"], .visualmente-oculto')) continue;
      const { width, height } = e.getBoundingClientRect();
      if (width < 43.5 || height < 43.5) fallos.push(`objetivo ${Math.round(width)}x${Math.round(height)} ${e.className} «${e.textContent?.slice(0, 30)}»`);
    }
    const rgba = (c: string) => {
      const n = c.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0, 0];
      return { r: n[0]!, g: n[1]!, b: n[2]!, a: n[3] ?? 1 };
    };
    const luz = ({ r, g, b }: { r: number; g: number; b: number }) => {
      const [x, y, z] = [r, g, b].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
      return 0.2126 * x! + 0.7152 * y! + 0.0722 * z!;
    };
    const fondoDe = (e: Element | null): ReturnType<typeof rgba> => {
      for (; e; e = e.parentElement) {
        const f = rgba(getComputedStyle(e).backgroundColor);
        if (f.a > 0.9) return f;
      }
      return rgba(getComputedStyle(document.documentElement).backgroundColor);
    };
    const paseo = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = paseo.nextNode(); n; n = paseo.nextNode()) {
      const e = n.parentElement!;
      if (!n.textContent?.trim() || !activo(e) || e.closest('.visualmente-oculto, button:disabled, option, .saltar')) continue;
      const estilo = getComputedStyle(e);
      const a = luz(rgba(estilo.color));
      const b = luz(fondoDe(e));
      const contraste = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      const grande = parseFloat(estilo.fontSize) >= 24 || (parseFloat(estilo.fontSize) >= 18.66 && Number(estilo.fontWeight) >= 700);
      if (contraste < (grande ? 3 : 4.5)) fallos.push(`contraste ${contraste.toFixed(2)} ${e.className} «${n.textContent.slice(0, 30)}»`);
    }
    return fallos;
  });
  for (const f of r) hallazgos.add(`${donde}: ${f}`);
}

async function teclear(page: Page, pin: string) {
  for (const cifra of pin) await page.keyboard.press(cifra);
}

for (const [nombre, ancho, alto, movil] of [
  ['movil', 390, 844, true],
  ['pc', 1280, 800, false],
  ['estrecho', 320, 640, true],
] as const) {
  test.describe(nombre, () => {
    test.use({ viewport: { width: ancho, height: alto }, hasTouch: movil, isMobile: movil, deviceScaleFactor: 1 });

    test(`capturas ${nombre}`, async ({ page }) => {
      mkdirSync('capturas', { recursive: true });
      const errores: string[] = [];
      page.on('pageerror', (e) => errores.push(e.message));
      page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));

      const foto = async (pantalla: string) => {
        await page.mouse.move(0, 0);
        for (const tema of ['light', 'dark'] as const) {
          await page.emulateMedia({ colorScheme: tema, reducedMotion: 'reduce' });
          await auditar(page, `${nombre}/${pantalla}/${tema}`);
          await page.screenshot({ path: `capturas/${nombre}-${pantalla}-${tema === 'light' ? 'claro' : 'oscuro'}.png` });
        }
      };
      const ir = async (pestana: string) => {
        await page.getByRole('navigation').getByRole('button', { name: pestana }).click();
      };
      const cerrar = async () => {
        await page.keyboard.press('Escape');
      };
      const sinHojas = () => expect(page.getByRole('dialog')).toHaveCount(0);

      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('./');
      await expect(page.getByRole('button', { name: 'Seguir aquí' })).toBeVisible();
      await foto('01-bienvenida');
      await page.getByRole('button', { name: 'Seguir aquí' }).click();
      await foto('02-crear-pin');
      await teclear(page, PIN);
      await expect(page.getByRole('heading', { name: 'Repite el PIN' })).toBeVisible();
      await teclear(page, PIN);
      await expect(page.getByRole('button', { name: 'Empezar vacía' })).toBeVisible();
      await foto('03-primer-archivo');
      await page.getByRole('button', { name: 'Empezar vacía' }).click();
      await foto('04-hoy-vacio');
      await ir('Regalos');
      await foto('05-regalos-vacio');
      await ir('Comer');
      await foto('06-comer-vacio');

      const miniatura = await page.evaluate(() => {
        const c = document.createElement('canvas');
        c.width = 144;
        c.height = 192;
        const g = c.getContext('2d')!;
        g.fillStyle = '#c98f5a';
        g.fillRect(0, 0, 144, 192);
        g.fillStyle = '#f4ede0';
        g.beginPath();
        g.arc(72, 110, 52, 0, 7);
        g.fill();
        g.fillStyle = '#7a1f2e';
        g.beginPath();
        g.arc(72, 110, 26, 0, 7);
        g.fill();
        return c.toDataURL('image/webp');
      });
      const datos = datosDeEjemplo(miniatura);
      // Extreme lengths must wrap, not push the layout sideways.
      datos.fichas[1]!.titulo = 'Supercalifragilisticoexpialidosamentelargoysinningúnespacio';
      datos.fichas[1]!.favorito = true;
      await page.getByRole('button', { name: 'Ajustes' }).click();
      await page.getByRole('button', { name: 'Importar un archivo' }).click();
      await page.getByLabel('Archivo .notasc').setInputFiles({
        name: 'ejemplo.notasc',
        mimeType: 'application/json',
        buffer: Buffer.from(await cifrarPaquete(datos, CONTRASENA)),
      });
      await page.getByLabel('Contraseña del archivo').fill(CONTRASENA);
      await foto('07-importar');
      await page.getByRole('button', { name: 'Importar', exact: true }).click();
      await expect(page.getByText('Archivo importado')).toBeVisible();
      await foto('08-importado');
      await page.getByRole('button', { name: 'Listo' }).click();
      await cerrar();
      await sinHojas();

      await ir('Inicio');
      await foto('10-hoy');
      await page.evaluate(() => window.scrollTo(0, 9999));
      await foto('11-hoy-abajo');
      await ir('Ella');
      await foto('12-ella-gustos');
      await page.locator('.grupo', { hasText: 'Comida' }).first().click();
      await foto('13-ella-comida');
      await cerrar();
      await sinHojas();
      await page.locator('.grupo', { hasText: 'Su gente' }).first().click();
      await foto('14-ella-personas');
      await cerrar();
      await sinHojas();
      await ir('Regalos');
      await foto('15-regalos-ideas');
      await page.locator('.grupo', { hasText: 'Ya regalado' }).first().click();
      await foto('16-regalos-regalados');
      await cerrar();
      await sinHojas();
      await ir('Comer');
      await foto('17-comer');
      await page.locator('.grupo').first().click();
      await foto('17b-ciudad');
      await cerrar();
      await sinHojas();
      await ir('Planes');
      await foto('18-planes');
      await page.locator('.grupo', { hasText: 'Viajes' }).first().click();
      await foto('19-viajes');
      await cerrar();
      await sinHojas();
      await ir('Inicio');
      await page.getByRole('button', { name: 'Ver todas las fechas' }).click();
      await foto('20-fechas');

      await page.getByRole('button', { name: 'Añadir a mi calendario' }).first().click();
      await foto('21-calendario');
      await cerrar();
      await sinHojas();

      await page.getByRole('button', { name: 'Buscar', exact: true }).click();
      await page.getByRole('searchbox').fill('peonias');
      await foto('22-buscar');
      await page.getByRole('dialog').getByRole('button', { name: /Peonías blancas/ }).first().click();
      await foto('23-ficha');
      await page.getByRole('button', { name: 'Editar' }).click();
      await foto('24-editar');
      await cerrar();
      await expect(page.getByRole('dialog', { name: 'Editar' })).toHaveCount(0);
      await cerrar();
      await expect(page.getByRole('dialog')).toHaveCount(1);
      await page.getByRole('searchbox').fill('tenemos que probarlo');
      await page.locator('.buscador .fila-abrir').first().click();
      await foto('25-ficha-restaurante');
      await page.getByRole('button', { name: 'Borrar' }).click();
      await expect(page.getByText('Ficha borrada')).toBeVisible();
      await foto('26-deshacer');
      await cerrar();
      await sinHojas();

      await page.getByRole('button', { name: 'Apuntar algo' }).click();
      await page.getByLabel('Lo que quieres recordar').fill('Le encantaría ver los almendros en flor');
      await foto('27-captura');
      await page.getByRole('button', { name: 'Fecha', exact: true }).click();
      await foto('28-captura-fecha');
      await cerrar();
      await sinHojas();

      await ir('Inicio');
      await page.getByRole('button', { name: 'Ajustes' }).click();
      await page.getByRole('button', { name: /Repasar/ }).click();
      await foto('29-por-confirmar');
      await cerrar();
      await expect(page.getByRole('dialog')).toHaveCount(1);
      await foto('30-ajustes');
      await page.getByRole('button', { name: 'Hacer una copia de seguridad' }).click();
      await foto('31-copia');
      await cerrar();
      await expect(page.getByRole('dialog')).toHaveCount(1);
      await page.getByRole('button', { name: 'Cambiar PIN' }).click();
      await foto('32-cambiar-pin');
      await cerrar();
      await expect(page.getByRole('dialog')).toHaveCount(1);
      await page.getByRole('button', { name: 'Bloquear ahora' }).click();
      await expect(page.getByText('Escribe tu PIN.')).toBeVisible();
      await teclear(page, '000000');
      await expect(page.getByRole('alert')).toContainText('PIN incorrecto');
      await foto('33-bloqueo');

      expect(errores).toEqual([]);
    });
  });
}

test.afterAll(() => {
  console.log(hallazgos.size ? `AUDITORÍA (${hallazgos.size}):\n${[...hallazgos].join('\n')}` : 'AUDITORÍA: sin hallazgos');
});
