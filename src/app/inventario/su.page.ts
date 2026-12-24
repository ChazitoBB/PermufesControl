import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonBackButton, IonButtons, IonContent, IonHeader, IonIcon, IonTitle, IonToolbar
} from '@ionic/angular';
import {
  AlcanceLimpiezaSu,
  Cliente,
  ConteosSu,
  DatabaseService,
  Producto
} from '../services/database.service';
import { etiquetaCategoria } from '../services/catalogo.constants';
import {
  autorizarGiroCliente,
  clienteGiroAutorizado
} from '../services/ruleta-giro.util';
import {
  definirGirosPruebaIlimitados,
  girosPruebaIlimitadosActivos
} from '../services/ruleta-prueba.util';
import { registrarIconosInventario } from './inventario.util';

interface OpcionSu {
  alcance: AlcanceLimpiezaSu;
  titulo: string;
  detalle: string;
  puntual?: 'cliente' | 'producto';
}

@Component({
  selector: 'app-su',
  standalone: true,
  templateUrl: 'su.page.html',
  styleUrls: ['../tab3/tab3.page.scss'],
  imports: [
    CommonModule, FormsModule, RouterLink,
    IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton, IonIcon
  ]
})
export class SuPage {
  clientes: Cliente[] = [];
  productos: Producto[] = [];
  conteos: ConteosSu = {
    clientes: 0,
    productos: 0,
    compras: 0,
    ventas: 0,
    abonos: 0,
    encargos: 0,
    promociones: 0
  };
  clienteId: number | null = null;
  productoId: number | null = null;
  clienteGiroId: number | null = null;
  giroPendiente = false;
  nombreGiroPendiente = '';
  pulsoGiros = false;
  pendiente: OpcionSu | null = null;
  confirmacion = '';
  cargando = true;
  ocupado = false;
  error = '';
  mensaje = '';
  etiquetaCategoria = etiquetaCategoria;
  girosPruebaActivos = false;

  opciones: OpcionSu[] = [
    {
      alcance: 'cliente',
      titulo: 'Borrar un cliente',
      detalle: 'Elimina el cliente elegido, sus ventas, abonos, encargos y promociones. Las unidades vendidas a ese cliente vuelven al stock.',
      puntual: 'cliente'
    },
    {
      alcance: 'producto',
      titulo: 'Borrar un perfume',
      detalle: 'Elimina el perfume elegido, sus compras y las ventas que lo incluyen. Si una venta tenía otros perfumes, esa venta completa se elimina y esas unidades vuelven al stock.',
      puntual: 'producto'
    },
    {
      alcance: 'stock_producto',
      titulo: 'Vaciar stock de un perfume',
      detalle: 'Quita las unidades disponibles de ese perfume. Las ventas ya registradas se conservan.',
      puntual: 'producto'
    },
    {
      alcance: 'clientes',
      titulo: 'Borrar todos los clientes',
      detalle: 'Elimina todos los clientes, sus ventas, abonos, encargos y promociones. El stock vendido vuelve a quedar disponible.'
    },
    {
      alcance: 'productos',
      titulo: 'Borrar todos los perfumes',
      detalle: 'Elimina todos los perfumes, sus compras y todas las ventas. Los clientes se conservan.'
    },
    {
      alcance: 'stock',
      titulo: 'Vaciar todo el stock',
      detalle: 'Deja en cero las existencias disponibles. Perfumes y ventas se conservan.'
    },
    {
      alcance: 'ventas',
      titulo: 'Borrar ventas y abonos',
      detalle: 'Elimina ventas y abonos. Las unidades vendidas vuelven al stock. Clientes y perfumes se conservan.'
    },
    {
      alcance: 'encargos',
      titulo: 'Borrar encargos',
      detalle: 'Elimina todos los encargos. No cambia perfumes, compras ni ventas.'
    },
    {
      alcance: 'promociones',
      titulo: 'Borrar promociones',
      detalle: 'Elimina códigos, canjes y giros de ruleta. Las ventas se conservan.'
    },
    {
      alcance: 'todo',
      titulo: 'Borrar todos los datos de prueba',
      detalle: 'Elimina clientes, perfumes, compras, stock, ventas, abonos, encargos y promociones. Los precios base se conservan.'
    }
  ];

  constructor(
    private database: DatabaseService,
    private cdr: ChangeDetectorRef,
    private router: Router
  ) {
    registrarIconosInventario();
  }

  async ionViewWillEnter(): Promise<void> {
    this.pendiente = null;
    this.giroPendiente = false;
    this.confirmacion = '';
    this.error = '';
    this.mensaje = '';
    this.girosPruebaActivos = girosPruebaIlimitadosActivos();
    await this.recargar();
    this.actualizarGiroPendiente();
  }

  alternarGirosPrueba(): void {
    this.girosPruebaActivos = !this.girosPruebaActivos;
    definirGirosPruebaIlimitados(this.girosPruebaActivos);
    this.mensaje = this.girosPruebaActivos
      ? 'Giros ilimitados de prueba activados. La ruleta no pedirá cliente ni guardará códigos.'
      : 'Giros ilimitados de prueba desactivados.';
    this.error = '';
    this.pulsoGiros = false;
    setTimeout(() => {
      this.pulsoGiros = true;
      this.cdr.markForCheck();
    });
    this.cdr.markForCheck();
  }

  private async recargar(): Promise<void> {
    this.cargando = true;
    try {
      this.clientes = await this.database.listarClientes();
      this.productos = await this.database.listarProductos();
      this.conteos = await this.database.contarDatosSu();
      if (this.clienteId != null && !this.clientes.some(c => c.id === this.clienteId)) {
        this.clienteId = null;
      }
      if (this.clienteGiroId != null && !this.clientes.some(c => c.id === this.clienteGiroId)) {
        this.clienteGiroId = null;
      }
      if (this.productoId != null && !this.productos.some(p => p.id === this.productoId)) {
        this.productoId = null;
      }
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'No se pudieron leer los datos.';
    } finally {
      this.cargando = false;
      this.cdr.markForCheck();
    }
  }

  private actualizarGiroPendiente(): void {
    const id = clienteGiroAutorizado();
    this.nombreGiroPendiente = this.clientes.find(c => c.id === id)?.nombre ?? '';
    this.cdr.markForCheck();
  }

  pedirGiro(): void {
    this.error = '';
    this.mensaje = '';
    if (this.clientes.length === 0) {
      this.error = 'Agrega un cliente para poder darle un giro.';
      return;
    }
    this.giroPendiente = true;
  }

  cancelarGiro(): void {
    if (this.ocupado) return;
    this.giroPendiente = false;
    this.error = '';
  }

  async confirmarGiro(): Promise<void> {
    if (!this.giroPendiente || this.ocupado) return;
    if (this.clienteGiroId == null) {
      this.error = 'Selecciona un cliente para darle el giro.';
      return;
    }
    this.ocupado = true;
    this.error = '';
    this.mensaje = '';
    try {
      autorizarGiroCliente(this.clienteGiroId);
      definirGirosPruebaIlimitados(false);
      this.girosPruebaActivos = false;
      this.giroPendiente = false;
      await this.router.navigateByUrl('/tabs/tab4');
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'No se pudo preparar el giro.';
    } finally {
      this.ocupado = false;
      this.cdr.markForCheck();
    }
  }

  pedir(opcion: OpcionSu): void {
    this.error = '';
    this.mensaje = '';
    if (opcion.puntual === 'cliente' && this.clienteId == null) {
      this.error = 'Selecciona un cliente.';
      return;
    }
    if (opcion.puntual === 'producto' && this.productoId == null) {
      this.error = 'Selecciona un perfume.';
      return;
    }
    this.pendiente = opcion;
    this.confirmacion = '';
  }

  cancelar(): void {
    if (this.ocupado) return;
    this.pendiente = null;
    this.confirmacion = '';
  }

  get puedeBorrar(): boolean {
    return this.pendiente != null && this.confirmacion.trim().toUpperCase() === 'BORRAR' && !this.ocupado;
  }

  get objetivoPendiente(): string {
    if (!this.pendiente) return '';
    if (this.pendiente.puntual === 'cliente') {
      return this.clientes.find(c => c.id === this.clienteId)?.nombre ?? '';
    }
    if (this.pendiente.puntual === 'producto') {
      const p = this.productos.find(x => x.id === this.productoId);
      return p ? `${p.nombre} · ${p.mililitros} ml` : '';
    }
    return '';
  }

  async confirmar(): Promise<void> {
    if (!this.pendiente || !this.puedeBorrar) return;
    const opcion = this.pendiente;
    const id = opcion.puntual === 'cliente'
      ? this.clienteId
      : opcion.puntual === 'producto'
        ? this.productoId
        : undefined;
    this.ocupado = true;
    this.error = '';
    this.mensaje = '';
    try {
      await this.database.limpiarDatosPruebaSu(opcion.alcance, id ?? undefined);
      this.pendiente = null;
      this.confirmacion = '';
      this.mensaje = `${opcion.titulo}: listo.`;
      await this.recargar();
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'No se pudo completar la limpieza.';
    } finally {
      this.ocupado = false;
      this.cdr.markForCheck();
    }
  }

}
