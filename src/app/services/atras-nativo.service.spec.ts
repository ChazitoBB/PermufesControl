import { AtrasNativoService } from './atras-nativo.service';

describe('AtrasNativoService', () => {
  function crearServicio(): AtrasNativoService {
    return new AtrasNativoService(
      { run: (fn: () => void) => fn() } as never,
      {} as never,
      {} as never,
      { url: '/tabs/tab1' } as never
    );
  }

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('cierra la capa superior antes de navegar', () => {
    const servicio = crearServicio();
    const capa = document.createElement('div');
    capa.className = 'pc-overlay';
    const cerrar = document.createElement('button');
    cerrar.className = 'ficha-cerrar';
    let cerrado = false;
    cerrar.addEventListener('click', () => {
      cerrado = true;
    });
    capa.appendChild(cerrar);
    document.body.appendChild(capa);

    expect(servicio.cerrarCapaAbierta()).toBe(true);
    expect(cerrado).toBe(true);
  });

  it('deja pasar el atrás cuando no hay capas abiertas', () => {
    const servicio = crearServicio();
    expect(servicio.cerrarCapaAbierta()).toBe(false);
  });
});
