import { Component, ChangeDetectorRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  IonBackButton, IonButtons, IonContent, IonHeader, IonIcon, IonTitle, IonToolbar
} from '@ionic/angular';
import {
  DatabaseService, Encargo, EstadoEncargo, Producto
} from '../services/database.service';
import { DEFAULTS_PERFUME_ESTANDAR } from '../services/catalogo.constants';
import { presentarConcentracionEncargo } from '../services/concentracion-encargo.util';
import { formatoFechaHistorial, hoyLocal } from '../inventario/inventario.util';

type VistaEncargos = 'resumen' | 'general';

interface VarianteEncargo {
  mililitros: number;
  concentracion: string;
  piezas: number;
}

interface PerfumeEncargado {
  nombre: string;
  piezas: number;
  variantes: VarianteEncargo[];
}

@Component({
  selector: 'app-encargos',
  standalone: true,
  templateUrl: 'encargos.page.html',
  styleUrls: ['encargos.page.scss'],
  imports: [
    CommonModule, RouterLink,
    IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton, IonIcon
  ]
})
export class EncargosPage {
  encargos: Encargo[] = [];
  productos: Producto[] = [];
  vista: VistaEncargos = 'resumen';
  perfumeAbierto: PerfumeEncargado | null = null;

  presentarConcentracion = presentarConcentracionEncargo;
  formatoFecha = formatoFechaHistorial;
  ocupado = false;
  listo = false;
  error = '';
  mensaje = '';

  constructor(
    private database: DatabaseService,
    private cdr: ChangeDetectorRef,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  get desdeClientes(): boolean {
    return this.route.snapshot.queryParamMap.get('origen') === 'clientes';
  }

  get rutaRegreso(): string {
    return this.desdeClientes ? '/tabs/tab2' : '/tabs/tab1';
  }

  get textoRegreso(): string {
    return this.desdeClientes ? 'Clientes' : 'Inicio';
  }

  get pendientes(): Encargo[] {
    return this.encargos.filter(e =>
      e.estado === 'pendiente' || e.estado === 'pedido' || e.estado === 'conseguido'
    );
  }

  get resumen(): PerfumeEncargado[] {
    const mapa = new Map<string, PerfumeEncargado>();
    for (const encargo of this.pendientes) {
      const clave = encargo.nombre_perfume.trim().toLocaleLowerCase('es-MX');
      const actual = mapa.get(clave) ?? {
        nombre: encargo.nombre_perfume,
        piezas: 0,
        variantes: []
      };
      actual.piezas += encargo.cantidad;
      const variante = actual.variantes.find(item =>
        item.mililitros === encargo.mililitros && item.concentracion === encargo.concentracion
      );
      if (variante) variante.piezas += encargo.cantidad;
      else {
        actual.variantes.push({
          mililitros: encargo.mililitros,
          concentracion: encargo.concentracion,
          piezas: encargo.cantidad
        });
      }
      mapa.set(clave, actual);
    }
    return [...mapa.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }

  async ionViewWillEnter(): Promise<void> {
    const clienteId = Number(this.route.snapshot.queryParamMap.get('clienteId'));
    if (Number.isSafeInteger(clienteId) && clienteId > 0) {
      await this.router.navigate(['/tabs/tab2/encargo', clienteId], { replaceUrl: true });
      return;
    }
    this.vista = 'resumen';
    this.perfumeAbierto = null;
    this.error = '';
    this.mensaje = '';
    try {
      this.productos = await this.database.listarProductos();
      this.encargos = await this.database.listarEncargos();
    } catch (error) {
      console.error('Error al cargar encargos:', error);
      this.error = 'No se pudieron cargar los encargos.';
    } finally {
      this.listo = true;
      this.cdr.markForCheck();
    }
  }

  cambiarVista(vista: VistaEncargos): void {
    this.vista = vista;
    this.cerrarPerfume();
  }

  abrirPerfume(perfume: PerfumeEncargado): void {
    this.perfumeAbierto = perfume;
  }

  cerrarPerfume(): void {
    this.perfumeAbierto = null;
  }

  @HostListener('document:keydown.escape')
  cerrarConEscape(): void {
    if (this.perfumeAbierto) this.cerrarPerfume();
  }

  etiquetaEstado(estado: EstadoEncargo): string {
    if (estado === 'pedido') return 'Pedido';
    if (estado === 'conseguido') return 'Conseguido';
    if (estado === 'entregado') return 'Entregado';
    if (estado === 'cancelado') return 'Cancelado';
    return 'Pendiente';
  }

  async cambiarEstado(encargo: Encargo, estado: EstadoEncargo): Promise<void> {
    if (this.ocupado) return;
    this.ocupado = true;
    this.error = '';
    try {
      await this.database.actualizarEstadoEncargo(encargo.id, estado);
      this.encargos = await this.database.listarEncargos();
      this.mensaje = `Estado actualizado a ${this.etiquetaEstado(estado).toLowerCase()}.`;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'No se pudo actualizar.';
    } finally {
      this.ocupado = false;
      this.cdr.markForCheck();
    }
  }

  async marcarConseguidoConCompra(encargo: Encargo): Promise<void> {
    if (this.ocupado) return;
    const producto = this.productos.find(
      p => p.nombre.toLowerCase() === encargo.nombre_perfume.toLowerCase()
        && p.mililitros === encargo.mililitros
    );
    if (!producto) {
      this.error = 'Crea o elige primero el perfume en Catálogo para vincular la compra.';
      return;
    }
    this.ocupado = true;
    this.error = '';
    try {
      await this.database.registrarCompraDesdeEncargo(
        encargo.id,
        producto.id,
        producto.costo_referencia_centavos || DEFAULTS_PERFUME_ESTANDAR.costoCentavos,
        hoyLocal()
      );
      this.mensaje = 'Compra registrada desde el encargo.';
      this.encargos = await this.database.listarEncargos();
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'No se pudo comprar.';
    } finally {
      this.ocupado = false;
      this.cdr.markForCheck();
    }
  }
}
