export const PERFUMES_POR_PAGINA = 12;
export const PERFUMES_INVENTARIO_POR_PAGINA = 9;

export function totalPaginas(
  total: number,
  porPagina = PERFUMES_POR_PAGINA
): number {
  if (total <= 0) return 1;
  return Math.max(1, Math.ceil(total / porPagina));
}

export function paginaSegura(
  pagina: number,
  total: number,
  porPagina = PERFUMES_POR_PAGINA
): number {
  const paginas = totalPaginas(total, porPagina);
  if (!Number.isSafeInteger(pagina) || pagina < 1) return 1;
  return Math.min(pagina, paginas);
}

export function recortePagina<T>(
  items: T[],
  pagina: number,
  porPagina = PERFUMES_POR_PAGINA
): T[] {
  const actual = paginaSegura(pagina, items.length, porPagina);
  const inicio = (actual - 1) * porPagina;
  return items.slice(inicio, inicio + porPagina);
}

export function paginaPorDeslizamiento(
  desplazamientoX: number,
  desplazamientoY: number,
  pagina: number,
  total: number,
  porPagina = PERFUMES_POR_PAGINA,
  umbral = 48
): number | null {
  if (total <= porPagina) return null;
  if (Math.abs(desplazamientoX) < umbral) return null;
  if (Math.abs(desplazamientoX) <= Math.abs(desplazamientoY)) return null;

  const actual = paginaSegura(pagina, total, porPagina);
  const siguiente = desplazamientoX < 0 ? actual + 1 : actual - 1;
  const destino = paginaSegura(siguiente, total, porPagina);
  return destino === actual ? null : destino;
}
