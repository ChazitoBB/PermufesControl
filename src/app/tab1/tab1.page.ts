import { Component, ChangeDetectorRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonTitle,
  IonToolbar
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { helpCircleOutline } from 'ionicons/icons';
import {
  DatabaseService,
  ResumenInicio
} from '../services/database.service';
import { APP_VERSION } from '../version';

@Component({
  selector: 'app-tab1',
  standalone: true,
  templateUrl: 'tab1.page.html',
  styleUrls: ['tab1.page.scss'],
  imports: [
    CommonModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonIcon,
    IonButtons
  ],
})
export class Tab1Page {
  resumen: ResumenInicio | null = null;
  cargando = true;
  error = '';
  versionApp = APP_VERSION;
  menuAbierto = false;
  ayudaAbierta = false;

  constructor(
    private database: DatabaseService,
    private cdr: ChangeDetectorRef
  ) {
    addIcons({ helpCircleOutline });
  }

  async ionViewWillEnter(): Promise<void> {
    this.cerrarMenu();
    this.cerrarAyuda();
    await this.cargarResumen();
  }

  ionViewWillLeave(): void {
    this.cerrarMenu();
    this.cerrarAyuda();
  }

  abrirMenu(): void {
    this.cerrarAyuda();
    this.menuAbierto = true;
  }

  cerrarMenu(): void {
    this.menuAbierto = false;
  }

  alternarAyuda(): void {
    this.ayudaAbierta = !this.ayudaAbierta;
    this.cdr.detectChanges();
  }

  cerrarAyuda(): void {
    if (!this.ayudaAbierta) return;
    this.ayudaAbierta = false;
    this.cdr.detectChanges();
  }

  @HostListener('document:keydown.escape')
  cerrarConEscape(): void {
    if (this.ayudaAbierta) this.cerrarAyuda();
    if (this.menuAbierto) this.cerrarMenu();
  }

  private async cargarResumen(): Promise<void> {
    this.cargando = true;
    this.error = '';
    this.cdr.detectChanges();

    try {
      this.resumen = await this.database.obtenerResumenInicio();
    } catch (error) {
      console.error('Error al cargar resumen de inicio:', error);
      this.resumen = null;
      this.error = 'No se pudieron cargar los indicadores desde SQLite.';
    } finally {
      this.cargando = false;
      this.cdr.detectChanges();
    }
  }

  formatoMXN(centavos: number): string {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format((Number(centavos) || 0) / 100);
  }

  textoInventario(unidades: number): string {
    const n = Number(unidades) || 0;
    return n === 1 ? '1 perfume' : `${n} perfumes`;
  }
}
