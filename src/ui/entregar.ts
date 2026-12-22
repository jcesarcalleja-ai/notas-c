/**
 * Hands a generated file to the user: the share sheet on touch devices that can
 * share files, a download otherwise. Returns false if the user cancelled.
 * Must be called straight from a click.
 */
export async function entregar(nombre: string, contenido: string, tipo: string, compartir = true): Promise<boolean> {
  const archivo = new File([contenido], nombre, { type: tipo });
  if (compartir && matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [archivo] })) {
    try {
      await navigator.share({ files: [archivo] });
      return true;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return false;
    }
  }
  const url = URL.createObjectURL(archivo);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}
