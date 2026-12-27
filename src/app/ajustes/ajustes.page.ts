import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonBackButton, IonButtons, IonContent, IonHeader, IonTitle, IonToolbar
} from '@ionic/angular';
import { DatabaseService } from '../services/database.service';
import {
  PERFUMES_PARA_GIRO_MAX,
  PERFUMES_PARA_GIRO_MIN,
  normalizarPerfumesParaGiro
} from '../services/ruleta-elegibilidad.util';

@Component({
  selector: 'app-ajustes',
  standalone: true,
  templateUrl: 'ajustes.page.html',
  styleUrls: ['ajustes.page.scss'],
  imports: [
    CommonModule, FormsModule,
    IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton
  ]
})
export class AjustesPage {
  perfumesParaGiro = '3';
  ocupado = false;
  listo = false;
  error = '';
  mensaje = '';
  readonly minimo = PERFUMES_PARA_GIRO_MIN;
  readonly maximo = PERFUMES_PARA_GIRO_MAX;
  readonly rutaRegreso = '/tabs/tab1';

  constructor(
    private database: DatabaseService,
    private cdr: ChangeDetectorRef
  ) {}

  async ionViewWillEnter(): Promise<void> {
    try {
      const ajustes = await this.database.obtenerAjustesRuleta();
      this.perfumesParaGiro = String(ajustes.perfumes_para_giro);
      this.error = '';
    } catch (e) {
      this.error = e instanceof Error ? e.message : 'No se pudo leer la configuración de la ruleta.';
    } finally {
      this.listo = true;
      this.cdr.markForCheck();
    }
  }

  async guardar(): Promise<void> {
    if (this.ocupado) return;
    this.error = '';
    this.mensaje = '';
    let cantidad: number;
    try {
      cantidad = normalizarPerfumesParaGiro(this.perfumesParaGiro);
    } catch (e) {
      this.error = e instanceof Error ? e.message : 'Revisa la cantidad de perfumes.';
      return;
    }
    this.ocupado = true;
    try {
      await this.database.guardarAjustesRuleta(cantidad);
      this.perfumesParaGiro = String(cantidad);
      this.mensaje = 'Regla de la ruleta guardada. Aplica a las ventas siguientes.';
    } catch (e) {
      this.error = e instanceof Error ? e.message : 'No se pudo guardar la configuración.';
    } finally {
      this.ocupado = false;
      this.cdr.markForCheck();
    }
  }
}
