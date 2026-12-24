import { afterEach, describe, expect, it } from 'vitest';
import {
  definirGirosPruebaIlimitados,
  girosPruebaIlimitadosActivos
} from './ruleta-prueba.util';

describe('ruleta de prueba', () => {
  afterEach(() => {
    definirGirosPruebaIlimitados(false);
  });

  it('arranca apagado y se puede activar y desactivar', () => {
    expect(girosPruebaIlimitadosActivos()).toBe(false);
    definirGirosPruebaIlimitados(true);
    expect(girosPruebaIlimitadosActivos()).toBe(true);
    definirGirosPruebaIlimitados(false);
    expect(girosPruebaIlimitadosActivos()).toBe(false);
  });
});
