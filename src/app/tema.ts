export type Tema = '' | 'claro' | 'oscuro';

const CLAVE = 'notas-c:tema';
const COLOR = { claro: '#f2f2f7', oscuro: '#000000' };

export function temaGuardado(): Tema {
  try {
    const t = localStorage.getItem(CLAVE);
    return t === 'claro' || t === 'oscuro' ? t : '';
  } catch {
    return '';
  }
}

export function aplicarTema(tema: Tema) {
  const raiz = document.documentElement;
  if (tema) raiz.dataset.tema = tema;
  else delete raiz.dataset.tema;
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    meta.content = tema ? COLOR[tema] : meta.media.includes('dark') ? COLOR.oscuro : COLOR.claro;
  }
  try {
    localStorage.setItem(CLAVE, tema);
  } catch {
    // Private windows may refuse storage; the theme then lasts for this visit.
  }
}
