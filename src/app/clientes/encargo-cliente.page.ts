import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import {
  IonBackButton, IonButtons, IonContent, IonHeader, IonIcon, IonTitle, IonToolbar,
  NavController
} from '@ionic/angular';
import { Cliente, DatabaseService } from '../services/database.service';
import {
  canonizarPorcentajeConcentracion,
  concentracionEfectiva
} from '../services/concentracion-encargo.util';
import { formatoFechaHistorial, hoyLocal } from '../inventario/inventario.util';
import {
  alternarSexo,
  etiquetaSexo,
  normalizarSexo,
  type SexoPersona
} from '../services/cliente-sexo.util';

@Component({
  selector: 'app-encargo-cliente',
  standalone: true,
  templateUrl: 'encargo-cliente.page.html',
  styleUrls: ['../tab3/tab3.page.scss'],
  imports: [
    CommonModule, FormsModule,
    IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton, IonIcon
  ]
})
export class EncargoClientePage {
  cliente: Cliente | null = null;
  nombrePerfume = '';
  mililitros = 60;
  cantidad = 1;
  concentracion = '42%';
  concentradoBase = '42%';
  fecha = hoyLocal();
  notas = '';
  sexo: SexoPersona = 'hombre';
  pulsoSexo = false;
  etiquetaSexo = etiquetaSexo;

  cargando = true;
  guardando = false;
  errorCarga = '';
  error = '';
  rutaClientes = '/tabs/tab2';
  formatoFecha = formatoFechaHistorial;

  constructor(
    private database: DatabaseService,
    private cdr: ChangeDetectorRef,
    private route: ActivatedRoute,
    private navCtrl: NavController
  ) {}

  async ionViewWillEnter(): Promise<void> {
    this.cargando = true;
    this.errorCarga = '';
    this.error = '';
    this.nombrePerfume = '';
    this.mililitros = 60;
    this.cantidad = 1;
    this.concentracion = this.concentradoBase;
    this.fecha = hoyLocal();
    this.notas = '';
    this.sexo = 'hombre';
    this.pulsoSexo = false;
    try {
      const clienteId = Number(this.route.snapshot.paramMap.get('clienteId'));
      const [clientes, ajustes] = await Promise.all([
        this.database.listarClientes(),
        this.database.obtenerAjustesPrecio()
      ]);
      this.concentradoBase = concentracionEfectiva('', ajustes.concentrado_base);
      this.concentracion = this.concentradoBase;
      this.cliente = clientes.find(c => c.id === clienteId) ?? null;
      if (!this.cliente) this.errorCarga = 'No se encontró el cliente.';
      else this.sexo = normalizarSexo(this.cliente.sexo);
    } catch (error) {
      console.error('Error al abrir el encargo:', error);
      this.errorCarga = 'No se pudo abrir el encargo del cliente.';
    } finally {
      this.cargando = false;
      this.cdr.markForCheck();
    }
  }

  alternarSexoEncargo(): void {
    this.sexo = alternarSexo(this.sexo);
    this.pulsoSexo = false;
    setTimeout(() => {
      this.pulsoSexo = true;
      this.cdr.markForCheck();
    });
  }

  async guardar(): Promise<void> {
    if (this.guardando || !this.cliente) return;
    this.error = '';
    const perfume = this.nombrePerfume.trim();
    if (!perfume) {
      this.error = 'Escribe el perfume del encargo.';
      return;
    }
    const piezas = Number(this.cantidad);
    if (!Number.isSafeInteger(piezas) || piezas < 1) {
      this.error = 'Las piezas deben ser un número entero mayor que cero.';
      return;
    }
    const concentracion = this.concentracion.trim()
      ? canonizarPorcentajeConcentracion(this.concentracion)
      : canonizarPorcentajeConcentracion(this.concentradoBase);
    if (!concentracion) {
      this.error = 'La concentración debe ser un porcentaje entre 0 y 100.';
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(this.fecha)) {
      this.error = 'Revisa la fecha del encargo.';
      return;
    }

    this.guardando = true;
    try {
      await this.database.crearEncargo({
        clienteId: this.cliente.id,
        nombrePerfume: perfume,
        mililitros: this.mililitros,
        concentracion,
        cantidad: piezas,
        fechaSolicitud: this.fecha,
        notas: this.notas,
        sexo: this.sexo
      });
      await this.navCtrl.navigateBack(this.rutaClientes);
    } catch (error) {
      console.error('Error al guardar el encargo:', error);
      this.error = error instanceof Error ? error.message : 'No se pudo guardar el encargo.';
    } finally {
      this.guardando = false;
      this.cdr.markForCheck();
    }
  }
}
