/** Sexo del cliente y del perfume encargado. */
export type SexoPersona = 'hombre' | 'mujer';

export const SEXO_POR_DEFECTO: SexoPersona = 'hombre';

export function esSexoPersona(valor: unknown): valor is SexoPersona {
  return valor === 'hombre' || valor === 'mujer';
}

export function normalizarSexo(valor: unknown): SexoPersona {
  return esSexoPersona(valor) ? valor : SEXO_POR_DEFECTO;
}

export function alternarSexo(valor: unknown): SexoPersona {
  return normalizarSexo(valor) === 'hombre' ? 'mujer' : 'hombre';
}

export function etiquetaSexo(valor: unknown): string {
  return normalizarSexo(valor) === 'mujer' ? 'Mujer' : 'Hombre';
}
