import { Injectable, NgZone } from '@angular/core';
import { Location } from '@angular/common';
import { Router } from '@angular/router';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { NavController } from '@ionic/angular';

const RUTAS_INICIO = new Set(['/', '/tabs', '/tabs/tab1']);

@Injectable({ providedIn: 'root' })
export class AtrasNativoService {
  private iniciado = false;
  private ocupado = false;

  constructor(
    private zone: NgZone,
    private navCtrl: NavController,
    private location: Location,
    private router: Router
  ) {}

  async iniciar(): Promise<void> {
    if (this.iniciado || !Capacitor.isNativePlatform()) {
      return;
    }
    this.iniciado = true;
    document.addEventListener('backbutton', (evento) => {
      evento.stopImmediatePropagation();
    }, true);
    await App.addListener('backButton', () => {
      this.zone.run(() => {
        void this.manejarAtras();
      });
    });
  }

  async manejarAtras(): Promise<void> {
    if (this.ocupado) {
      return;
    }
    this.ocupado = true;
    try {
      if (this.cerrarCapaAbierta()) {
        return;
      }

      const ruta = this.rutaActual();
      const pudoVolver = await this.navCtrl.pop();
      if (pudoVolver) {
        return;
      }

      if (!RUTAS_INICIO.has(ruta)) {
        if (this.esPestana(ruta)) {
          await this.navCtrl.navigateRoot('/tabs/tab1');
          return;
        }
        const respaldo = this.destinoRespaldo(ruta);
        if (respaldo) {
          await this.navCtrl.navigateBack(respaldo);
          return;
        }
        this.location.back();
        return;
      }

      await App.minimizeApp();
    } finally {
      this.ocupado = false;
    }
  }

  cerrarCapaAbierta(): boolean {
    const capas = document.querySelectorAll('.pc-overlay, .menu-capa');
    const capa = capas.item(capas.length - 1);
    if (!(capa instanceof HTMLElement)) {
      return false;
    }

    document.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true
    }));

    const cerrar = capa.querySelector<HTMLElement>(
      'button.ficha-cerrar, button.menu-cerrar, button.btn-cancelar, [aria-label="Cerrar"]'
    );
    if (cerrar) {
      cerrar.click();
    } else {
      capa.click();
    }
    return true;
  }

  private rutaActual(): string {
    return (this.router.url || '/').split('?')[0].split('#')[0];
  }

  private esPestana(ruta: string): boolean {
    return /^\/tabs\/tab[1-4]$/.test(ruta);
  }

  private destinoRespaldo(ruta: string): string | null {
    if (ruta.startsWith('/tabs/tab2/')) return '/tabs/tab2';
    if (ruta.startsWith('/tabs/tab3/')) return '/tabs/tab3';
    if (
      ruta === '/catalogo' ||
      ruta === '/encargos' ||
      ruta === '/su' ||
      ruta === '/precios-base' ||
      ruta === '/ajustes' ||
      ruta === '/configuracion' ||
      ruta === '/compras' ||
      ruta === '/diezmo-historial'
    ) {
      return '/tabs/tab1';
    }
    return null;
  }
}
