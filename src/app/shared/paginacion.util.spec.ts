import { paginaPorDeslizamiento, paginaSegura, recortePagina, totalPaginas } from './paginacion.util';

describe('paginacion.util', () => {
  it('cuenta páginas de 12 en 12', () => {
    expect(totalPaginas(0)).toBe(1);
    expect(totalPaginas(12)).toBe(1);
    expect(totalPaginas(13)).toBe(2);
    expect(totalPaginas(24)).toBe(2);
    expect(totalPaginas(25)).toBe(3);
  });

  it('acota la página al rango disponible', () => {
    expect(paginaSegura(0, 20)).toBe(1);
    expect(paginaSegura(3, 20)).toBe(2);
    expect(paginaSegura(2, 5)).toBe(1);
  });

  it('recorta la lista a 12 elementos por página', () => {
    const items = Array.from({ length: 25 }, (_, i) => i + 1);
    expect(recortePagina(items, 1)).toEqual(items.slice(0, 12));
    expect(recortePagina(items, 2)).toEqual(items.slice(12, 24));
    expect(recortePagina(items, 3)).toEqual([25]);
    expect(recortePagina(items, 9)).toEqual([25]);
  });

  it('recorta inventario y catálogo de 9 en 9', () => {
    const items = Array.from({ length: 19 }, (_, i) => i + 1);
    expect(totalPaginas(19, 9)).toBe(3);
    expect(recortePagina(items, 1, 9)).toEqual(items.slice(0, 9));
    expect(recortePagina(items, 2, 9)).toEqual(items.slice(9, 18));
    expect(recortePagina(items, 3, 9)).toEqual([19]);
    expect(paginaSegura(4, 19, 9)).toBe(3);
  });

  it('cambia de página con un deslizamiento horizontal', () => {
    expect(paginaPorDeslizamiento(-80, 10, 1, 20, 9)).toBe(2);
    expect(paginaPorDeslizamiento(80, -8, 2, 20, 9)).toBe(1);
    expect(paginaPorDeslizamiento(-20, 4, 1, 20, 9)).toBeNull();
    expect(paginaPorDeslizamiento(-80, 90, 1, 20, 9)).toBeNull();
    expect(paginaPorDeslizamiento(80, 6, 1, 20, 9)).toBeNull();
    expect(paginaPorDeslizamiento(-80, 6, 3, 20, 9)).toBeNull();
  });
});
