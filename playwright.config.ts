import { defineConfig } from '@playwright/test';

const URL_APP = 'http://localhost:4317/notas-c/';

export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  timeout: 180_000,
  reporter: 'list',
  use: {
    baseURL: URL_APP,
    channel: 'chrome',
    headless: true,
    locale: 'es-ES',
    timezoneId: 'Europe/Madrid',
    launchOptions: { args: ['--mute-audio'] },
  },
  webServer: {
    command: 'npx vite build && npx vite preview --port 4317 --strictPort',
    url: URL_APP,
    timeout: 120_000,
  },
});
