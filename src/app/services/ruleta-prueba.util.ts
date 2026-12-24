const CLAVE_GIROS_PRUEBA = 'pc_ruleta_giros_prueba';

export function girosPruebaIlimitadosActivos(): boolean {
  try {
    return localStorage.getItem(CLAVE_GIROS_PRUEBA) === '1';
  } catch {
    return false;
  }
}

export function definirGirosPruebaIlimitados(activos: boolean): void {
  try {
    if (activos) {
      localStorage.setItem(CLAVE_GIROS_PRUEBA, '1');
    } else {
      localStorage.removeItem(CLAVE_GIROS_PRUEBA);
    }
  } catch {
    // El modo de prueba es solo visual; si el almacenamiento falla, queda apagado.
  }
}
