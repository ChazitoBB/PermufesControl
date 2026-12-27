import { describe, expect, it } from 'vitest';
import {
  alternarSexo,
  etiquetaSexo,
  normalizarSexo
} from './cliente-sexo.util';

describe('sexo de clientes y encargos', () => {
  it('normaliza valores desconocidos al sexo por defecto', () => {
    expect(normalizarSexo('mujer')).toBe('mujer');
    expect(normalizarSexo('')).toBe('hombre');
    expect(normalizarSexo(undefined)).toBe('hombre');
  });

  it('alterna entre hombre y mujer y muestra la etiqueta', () => {
    expect(alternarSexo('hombre')).toBe('mujer');
    expect(alternarSexo('mujer')).toBe('hombre');
    expect(etiquetaSexo('mujer')).toBe('Mujer');
    expect(etiquetaSexo('hombre')).toBe('Hombre');
  });
});
