export type CategoriaAlta = 'hombre' | 'mujer' | 'sin_clasificar';
export type TipoProducto = 'normal' | 'especial';
export type CondicionEspecial = '' | 'clasico' | 'arabe';

export interface ClaveProducto {
  nombre: string;
  mililitros: number;
  categoria: CategoriaAlta;
  concentracion: string;
  tipoProducto: TipoProducto;
  condicionEspecial: CondicionEspecial;
}

export function claveProducto(p: ClaveProducto): string {
  return [
    p.nombre.trim().toLowerCase(),
    String(p.mililitros),
    p.categoria,
    p.concentracion.trim().toLowerCase(),
    p.tipoProducto,
    p.tipoProducto === 'especial' ? p.condicionEspecial : ''
  ].join('|');
}

export function esDuplicadoProducto(existentes: ClaveProducto[], nuevo: ClaveProducto): boolean {
  const clave = claveProducto(nuevo);
  return existentes.some(p => claveProducto(p) === clave);
}

export function etiquetaTipoProducto(
  tipo: TipoProducto,
  condicion: string
): string {
  if (tipo === 'especial' && condicion === 'clasico') return 'Especial clásico';
  if (tipo === 'especial' && condicion === 'arabe') return 'Especial árabe';
  return 'Normal';
}

/** Columnas nuevas. Repetir la migración no quita ni duplica las ya presentes. */
export function columnasTrasMigracionProductos(columnas: string[]): string[] {
  const extra = ['tipo_producto', 'condicion_especial', 'sigue_tarifa_general'];
  const set = new Set(columnas);
  for (const columna of extra) {
    set.add(columna);
  }
  return [...set];
}
