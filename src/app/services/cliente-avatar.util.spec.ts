import { describe, expect, it } from 'vitest';
import {
  AVATARES_GATITOS,
  elegirAvatarGatito,
  esAvatarGatito,
  rutaAvatarGatito,
  tonoCliente
} from './cliente-avatar.util';

describe('avatares de clientes', () => {
  it('expone los 15 gatitos locales con nombre de archivo estable', () => {
    expect(AVATARES_GATITOS).toHaveLength(15);
    expect(new Set(AVATARES_GATITOS).size).toBe(15);
    expect(AVATARES_GATITOS[0]).toBe('gatito_01_crema.png');
    expect(AVATARES_GATITOS[14]).toBe('gatito_15_blanco_chibi.png');
  });

  it('elige un avatar válido y conserva uno ya asignado', () => {
    expect(elegirAvatarGatito(() => 0)).toBe('gatito_01_crema.png');
    expect(elegirAvatarGatito(() => 0.999)).toBe('gatito_15_blanco_chibi.png');
    expect(esAvatarGatito('gatito_07_siames.png')).toBe(true);
    expect(esAvatarGatito('')).toBe(false);
    expect(rutaAvatarGatito('gatito_04_negro.png'))
      .toBe('assets/avatars/gatitos/gatito_04_negro.png');
  });

  it('asigna el mismo tono de color a cada cliente', () => {
    expect(tonoCliente(1)).toBe(198);
    expect(tonoCliente(13)).toBe(198);
    expect(tonoCliente(2)).toBe(328);
  });
});
