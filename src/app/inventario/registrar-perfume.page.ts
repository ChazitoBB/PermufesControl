import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonBackButton, IonButtons, IonContent, IonHeader, IonIcon, IonTitle, IonToolbar,
  NavController
} from '@ionic/angular';
import {
  AjustesPrecioFila,
  DatabaseService,
  Producto
} from '../services/database.service';
import {
  COSTO_BASE_INICIAL_CENTAVOS,
  CONCENTRADO_BASE_INICIAL,
  PRECIO_BASE_INICIAL_CENTAVOS,
  parsearImporteCentavos
} from '../services/precios-base.util';
import { esDuplicadoProducto, type ClaveProducto } from '../services/productos-clave.util';
import {
  RUTA_INVENTARIO,
  claveDeProducto,
  formatoMXN,
  hoyLocal,
  registrarIconosInventario
} from './inventario.util';

@Component({
  selector: 'app-registrar-perfume',
  standalone: true,
  templateUrl: 'registrar-perfume.page.html',
  styleUrls: ['../tab3/tab3.page.scss'],
  imports: [
    CommonModule, FormsModule,
    IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton, IonIcon
  ]
})
export class RegistrarPerfumePage {
  productos: Producto[] = [];
  cantidad = 1;
  fecha = hoyLocal();
  ajustes: AjustesPrecioFila = {
    costo_base_centavos: COSTO_BASE_INICIAL_CENTAVOS,
    precio_base_centavos: PRECIO_BASE_INICIAL_CENTAVOS,
    concentrado_base: CONCENTRADO_BASE_INICIAL
  };

  nombre = '';
  descripcion = '';
  genero: 'hombre' | 'mujer' = 'hombre';
  pulsoGeneroAlta = false;
  mililitros = 60;
  costo = '137.00';
  precio = '280.00';
  guardando = false;
  cargando = true;
  error = '';
  errorCarga = '';
  mensaje = '';

  mostrarEspecial = false;
  nombreEspecial = '';
  descripcionEspecial = '';
  generoEspecial: 'hombre' | 'mujer' = 'hombre';
  pulsoGenero = false;
  pulsoTipo = false;
  tipoEspecial: 'clasico' | 'arabe' = 'clasico';
  mililitrosEspecial = 60;
  concentracionEspecial = '';
  costoEspecial = '';
  precioEspecial = '';
  piezasEspecial = 1;
  fechaEspecial = '';
  guardandoEspecial = false;
  errorEspecial = '';

  rutaInventario = RUTA_INVENTARIO;
  formatoMXN = formatoMXN;

  constructor(
    private database: DatabaseService,
    private cdr: ChangeDetectorRef,
    private navCtrl: NavController
  ) {
    registrarIconosInventario();
  }

  async ionViewWillEnter(): Promise<void> {
    this.cargando = true;
    this.errorCarga = '';
    try {
      await this.recargarCatalogo();
      this.reiniciarFormulario();
    } catch (error) {
      console.error('Error al cargar inventario:', error);
      this.productos = [];
      this.errorCarga = 'No se pudo abrir el inventario de SQLite.';
    } finally {
      this.cargando = false;
      this.cdr.markForCheck();
    }
  }

  private async recargarCatalogo(): Promise<void> {
    const productos = await this.database.listarProductos();
    this.productos = Array.isArray(productos) ? productos : [];
    this.ajustes = await this.database.obtenerAjustesPrecio();
  }

  get cantidadNumero(): number {
    return Number(this.cantidad);
  }

  get concentradoBase(): string {
    return this.ajustes.concentrado_base || CONCENTRADO_BASE_INICIAL;
  }

  get fechaVisible(): string {
    const [anio, mes, dia] = hoyLocal().split('-');
    return `${dia}/${mes}/${anio}`;
  }

  private concentracionComparable(producto: Producto): string {
    if (producto.tipo_producto !== 'especial' && !(producto.concentracion || '').trim()) {
      return this.concentradoBase;
    }
    return producto.concentracion || '';
  }

  get costoEntrada(): number {
    const costo = parsearImporteCentavos(this.costo);
    const cantidad = this.cantidadNumero;
    if (costo == null || !Number.isSafeInteger(cantidad) || cantidad <= 0) return 0;
    return costo * cantidad;
  }

  get ingresoEntrada(): number {
    const precio = parsearImporteCentavos(this.precio, true);
    const cantidad = this.cantidadNumero;
    if (precio == null || !Number.isSafeInteger(cantidad) || cantidad <= 0) return 0;
    return precio * cantidad;
  }

  get gananciaEntrada(): number {
    return this.ingresoEntrada - this.costoEntrada;
  }

  get costoEspecialEntrada(): number {
    const costo = parsearImporteCentavos(this.costoEspecial);
    const cantidad = Number(this.piezasEspecial);
    if (costo == null || !Number.isSafeInteger(cantidad) || cantidad <= 0) return 0;
    return costo * cantidad;
  }

  get ingresoEspecialEntrada(): number {
    const precio = parsearImporteCentavos(this.precioEspecial, true);
    const cantidad = Number(this.piezasEspecial);
    if (precio == null || !Number.isSafeInteger(cantidad) || cantidad <= 0) return 0;
    return precio * cantidad;
  }

  get gananciaEspecialEntrada(): number {
    return this.ingresoEspecialEntrada - this.costoEspecialEntrada;
  }

  cambiarPresentacion(valor: number): void {
    this.mililitros = Number(valor);
  }

  private reiniciarFormulario(): void {
    this.error = '';
    this.nombre = '';
    this.descripcion = '';
    this.genero = 'hombre';
    this.mililitros = 60;
    this.costo = (this.ajustes.costo_base_centavos / 100).toFixed(2);
    this.precio = (this.ajustes.precio_base_centavos / 100).toFixed(2);
    this.cantidad = 1;
    this.fecha = hoyLocal();
  }

  volverInventario(): void {
    this.navCtrl.navigateBack(RUTA_INVENTARIO);
  }

  cancelarFormulario(): void {
    this.reiniciarFormulario();
    this.mensaje = '';
    this.volverInventario();
  }

  abrirEspecial(): void {
    this.errorEspecial = '';
    this.mensaje = '';
    this.nombreEspecial = '';
    this.descripcionEspecial = '';
    this.generoEspecial = 'hombre';
    this.tipoEspecial = 'clasico';
    this.mililitrosEspecial = 60;
    this.concentracionEspecial = this.concentradoBase;
    this.costoEspecial = (this.ajustes.costo_base_centavos / 100).toFixed(2);
    this.precioEspecial = (this.ajustes.precio_base_centavos / 100).toFixed(2);
    this.piezasEspecial = 1;
    this.fechaEspecial = hoyLocal();
    this.mostrarEspecial = true;
  }

  cancelarEspecial(): void {
    this.mostrarEspecial = false;
    this.errorEspecial = '';
  }

  alternarGenero(): void {
    this.genero = this.genero === 'hombre' ? 'mujer' : 'hombre';
    this.pulsoGeneroAlta = false;
    setTimeout(() => {
      this.pulsoGeneroAlta = true;
      this.cdr.markForCheck();
    });
  }

  alternarGeneroEspecial(): void {
    this.generoEspecial = this.generoEspecial === 'hombre' ? 'mujer' : 'hombre';
    this.marcarPulso('genero');
  }

  alternarTipoEspecial(): void {
    this.tipoEspecial = this.tipoEspecial === 'clasico' ? 'arabe' : 'clasico';
    this.marcarPulso('tipo');
  }

  private marcarPulso(campo: 'genero' | 'tipo'): void {
    if (campo === 'genero') this.pulsoGenero = false;
    else this.pulsoTipo = false;
    setTimeout(() => {
      if (campo === 'genero') this.pulsoGenero = true;
      else this.pulsoTipo = true;
      this.cdr.markForCheck();
    });
  }

  async guardarProducto(): Promise<void> {
    if (this.guardando || this.cargando || this.errorCarga) return;

    this.error = '';
    this.mensaje = '';
    const nombreLimpio = this.nombre.trim();
    const costoCentavos = parsearImporteCentavos(this.costo);
    const precioCentavos = parsearImporteCentavos(this.precio, true);
    const cantidad = Number(this.cantidad);
    const mililitros = Number(this.mililitros);

    if (!nombreLimpio) {
      this.error = 'Escribe el nombre del perfume.';
      return;
    }
    if (costoCentavos == null || precioCentavos == null) {
      this.error = 'Costo y precio deben ser válidos (máximo 2 decimales). El costo es mayor que cero.';
      return;
    }
    if (!Number.isSafeInteger(cantidad) || cantidad < 0) {
      this.error = 'La cantidad debe ser un entero mayor o igual que cero.';
      return;
    }
    this.fecha = hoyLocal();
    if (cantidad > 0 && !Number.isSafeInteger(costoCentavos * cantidad)) {
      this.error = 'El importe total es demasiado grande.';
      return;
    }
    const nuevo: ClaveProducto = {
      nombre: nombreLimpio,
      mililitros,
      categoria: this.genero,
      concentracion: this.concentradoBase,
      tipoProducto: 'normal',
      condicionEspecial: ''
    };
    if (esDuplicadoProducto(this.productos.map(p => ({
      ...claveDeProducto(p),
      concentracion: this.concentracionComparable(p)
    })), nuevo)) {
      this.error = 'Ya existe un perfume con el mismo nombre, tamaño, género, concentración y tipo. Repón existencias desde Ver stock.';
      return;
    }

    this.guardando = true;
    try {
      if (cantidad > 0) {
        await this.database.crearProductoConCompraInicial({
          nombre: nombreLimpio,
          mililitros,
          costoCentavos,
          precioCentavos,
          categoria: this.genero,
          concentracion: this.concentradoBase,
          piezas: cantidad,
          fecha: this.fecha,
          tipoProducto: 'normal',
          condicionEspecial: '',
          sigueTarifa: precioCentavos === this.ajustes.precio_base_centavos,
          descripcion: this.descripcion
        });
      } else {
        await this.database.agregarProducto(
          nombreLimpio,
          mililitros,
          costoCentavos,
          precioCentavos,
          this.genero,
          this.concentradoBase,
          {
            tipoProducto: 'normal',
            sigueTarifa: precioCentavos === this.ajustes.precio_base_centavos,
            descripcion: this.descripcion
          }
        );
      }
      await this.recargarCatalogo();
      this.reiniciarFormulario();
      this.mensaje = cantidad > 0
        ? 'Perfume guardado con su entrada de stock.'
        : 'Perfume guardado correctamente.';
    } catch (error) {
      console.error('Error al guardar perfume:', error);
      this.error = error instanceof Error ? error.message : 'No se pudo guardar el perfume.';
    } finally {
      this.guardando = false;
      this.cdr.markForCheck();
    }
  }

  async guardarEspecial(): Promise<void> {
    if (this.guardandoEspecial || this.cargando || this.errorCarga) return;
    this.errorEspecial = '';
    this.mensaje = '';
    const nombreLimpio = this.nombreEspecial.trim();
    const costoCentavos = parsearImporteCentavos(this.costoEspecial);
    const precioCentavos = parsearImporteCentavos(this.precioEspecial, true);
    if (!nombreLimpio) {
      this.errorEspecial = 'Escribe el nombre del perfume especial.';
      return;
    }
    if (costoCentavos == null || precioCentavos == null) {
      this.errorEspecial = 'Captura costo y precio propios, con máximo 2 decimales.';
      return;
    }
    if (!Number.isSafeInteger(Number(this.piezasEspecial)) || Number(this.piezasEspecial) <= 0) {
      this.errorEspecial = 'La cantidad debe ser un entero mayor que cero.';
      return;
    }
    this.fechaEspecial = hoyLocal();
    const piezas = Number(this.piezasEspecial);
    if (!Number.isSafeInteger(piezas) || piezas <= 0) {
      this.errorEspecial = 'Las piezas deben ser un entero mayor que cero.';
      return;
    }
    if (!Number.isSafeInteger(costoCentavos * piezas)) {
      this.errorEspecial = 'El importe total es demasiado grande.';
      return;
    }
    const nuevo: ClaveProducto = {
      nombre: nombreLimpio,
      mililitros: Number(this.mililitrosEspecial),
      categoria: this.generoEspecial,
      concentracion: this.concentracionEspecial.trim(),
      tipoProducto: 'especial',
      condicionEspecial: this.tipoEspecial
    };
    if (esDuplicadoProducto(this.productos.map(p => claveDeProducto(p)), nuevo)) {
      this.errorEspecial = 'Ya existe un perfume con el mismo nombre, tamaño, género, concentración y tipo. Repón existencias desde Ver stock.';
      return;
    }

    this.guardandoEspecial = true;
    try {
      await this.database.crearProductoConCompraInicial({
        nombre: nombreLimpio,
        mililitros: this.mililitrosEspecial,
        costoCentavos,
        precioCentavos,
        categoria: this.generoEspecial,
        concentracion: this.concentracionEspecial.trim(),
        piezas,
        fecha: this.fechaEspecial,
        tipoProducto: 'especial',
        condicionEspecial: this.tipoEspecial,
        sigueTarifa: false,
        descripcion: this.descripcionEspecial
      });
      await this.recargarCatalogo();
      this.cancelarEspecial();
      this.mensaje = 'Perfume especial registrado con su compra inicial.';
    } catch (error) {
      this.errorEspecial = error instanceof Error
        ? error.message
        : 'No se pudo registrar el perfume especial.';
    } finally {
      this.guardandoEspecial = false;
      this.cdr.markForCheck();
    }
  }
}
