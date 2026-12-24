const CLAVE_GIRO_AUTORIZADO = 'pc_ruleta_giro_autorizado';

export function clienteGiroAutorizado(): number | null {
  try {
    const valor = Number(sessionStorage.getItem(CLAVE_GIRO_AUTORIZADO));
    return Number.isSafeInteger(valor) && valor > 0 ? valor : null;
  } catch {
    return null;
  }
}

export function autorizarGiroCliente(clienteId: number): void {
  if (!Number.isSafeInteger(clienteId) || clienteId <= 0) {
    throw new Error('Selecciona un cliente.');
  }
  sessionStorage.setItem(CLAVE_GIRO_AUTORIZADO, String(clienteId));
}

export function consumirGiroAutorizado(): void {
  try {
    sessionStorage.removeItem(CLAVE_GIRO_AUTORIZADO);
  } catch {
    // Si la sesión no puede limpiarse, el giro ya quedó registrado.
  }
}
