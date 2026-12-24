import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonBackButton, IonButtons, IonContent, IonHeader, IonIcon, IonTitle, IonToolbar
} from '@ionic/angular';
import { DatabaseService } from '../services/database.service';
import {
  CONCENTRADO_BASE_INICIAL,
  gananciaBrutaEstimadaCentavos,
  normalizarConcentrado,
  parsearImporteCentavos
} from '../services/precios-base.util';

@Component({
  selector: 'app-precios-base',
  standalone: true,
  templateUrl: 'precios-base.page.html',
  styleUrls: ['precios-base.page.scss'],
  imports: [
    CommonModule, FormsModule,
    IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton, IonIcon
  ]
})
export class PreciosBasePage {
  costo = '137.00';
  precio = '280.00';
  concentrado = CONCENTRADO_BASE_INICIAL;
  ocupado = false;
  listo = false;
  error = '';
  mensaje = '';

  readonly rutaRegreso = '/tabs/tab1';
  readonly textoRegreso = 'Inicio';

  constructor(
    private database: DatabaseService,
    private cdr: ChangeDetectorRef
  ) {}

  async ionViewWillEnter(): Promise<void> {
    try {
      const ajustes = await this.database.obtenerAjustesPrecio();
      this.costo = (ajustes.costo_base_centavos / 100).toFixed(2);
      this.precio = (ajustes.precio_base_centavos / 100).toFixed(2);
      this.concentrado = ajustes.concentrado_base || CONCENTRADO_BASE_INICIAL;
      this.error = '';
    } catch (e) {
      this.error = e instanceof Error ? e.message : 'No se pudieron leer los precios base.';
    } finally {
      this.listo = true;
      this.cdr.markForCheck();
    }
  }

  get gananciaCentavos(): number | null {
    const costo = parsearImporteCentavos(this.costo);
    const precio = parsearImporteCentavos(this.precio, true);
    if (costo == null || precio == null) {
      return null;
    }
    return gananciaBrutaEstimadaCentavos(precio, costo);
  }

  formatoMXN(centavos: number): string {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency', currency: 'MXN'
    }).format(centavos / 100);
  }

  async guardar(): Promise<void> {
    if (this.ocupado) return;
    this.error = '';
    this.mensaje = '';
    const costo = parsearImporteCentavos(this.costo);
    const precio = parsearImporteCentavos(this.precio, true);
    const concentrado = normalizarConcentrado(this.concentrado);
    if (costo == null || precio == null) {
      this.error = 'Usa importes válidos, con máximo 2 decimales. El costo debe ser mayor que cero.';
      return;
    }
    if (!concentrado) {
      this.error = 'El concentrado debe ser un porcentaje entre 1 y 100.';
      return;
    }
    this.ocupado = true;
    try {
      await this.database.guardarAjustesPrecio(costo, precio, concentrado);
      this.concentrado = concentrado;
      this.mensaje = 'Precios base guardados. Aplican a operaciones futuras.';
    } catch (e) {
      this.error = e instanceof Error ? e.message : 'No se pudieron guardar los precios.';
    } finally {
      this.ocupado = false;
      this.cdr.markForCheck();
    }
  }
}
