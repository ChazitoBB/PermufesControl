import { afterEach, describe, expect, it } from 'vitest';
import {
  autorizarGiroCliente,
  clienteGiroAutorizado,
  consumirGiroAutorizado
} from './ruleta-giro.util';

describe('giro autorizado de ruleta', () => {
  afterEach(() => {
    consumirGiroAutorizado();
  });

  it('guarda el cliente hasta que se consume el giro', () => {
    expect(clienteGiroAutorizado()).toBeNull();
    autorizarGiroCliente(4);
    expect(clienteGiroAutorizado()).toBe(4);
    consumirGiroAutorizado();
    expect(clienteGiroAutorizado()).toBeNull();
  });
});
