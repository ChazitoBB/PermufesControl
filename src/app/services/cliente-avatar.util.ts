/** Avatares locales de clientes. El ID persistente es el nombre del archivo. */
export const AVATARES_GATITOS = [
  'gatito_01_crema.png',
  'gatito_02_naranja.png',
  'gatito_03_gris.png',
  'gatito_04_negro.png',
  'gatito_05_blanco.png',
  'gatito_06_carey.png',
  'gatito_07_siames.png',
  'gatito_08_atigrado.png',
  'gatito_09_blanco_negro.png',
  'gatito_10_naranja_chibi.png',
  'gatito_11_crema_chibi.png',
  'gatito_12_gris_chibi.png',
  'gatito_13_negro_chibi.png',
  'gatito_14_calico_chibi.png',
  'gatito_15_blanco_chibi.png'
] as const;

export type AvatarGatito = (typeof AVATARES_GATITOS)[number];

const AVATARES = new Set<string>(AVATARES_GATITOS);

export function esAvatarGatito(valor: unknown): valor is AvatarGatito {
  return typeof valor === 'string' && AVATARES.has(valor);
}

export function elegirAvatarGatito(
  aleatorio: () => number = Math.random
): AvatarGatito {
  const indice = Math.min(
    AVATARES_GATITOS.length - 1,
    Math.max(0, Math.floor(aleatorio() * AVATARES_GATITOS.length))
  );
  return AVATARES_GATITOS[indice]!;
}

export function rutaAvatarGatito(avatar: unknown): string {
  const archivo = esAvatarGatito(avatar) ? avatar : AVATARES_GATITOS[0];
  return `assets/avatars/gatitos/${archivo}`;
}

const TONOS_CLIENTE = [38, 198, 328, 152, 268, 18, 88, 220, 300, 48, 176, 12];

export function tonoCliente(clienteId: number): number {
  return TONOS_CLIENTE[Math.abs(clienteId) % TONOS_CLIENTE.length]!;
}
