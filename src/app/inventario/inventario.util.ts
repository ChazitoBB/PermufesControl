import { addIcons } from 'ionicons';
import {
  addCircleOutline,
  addOutline,
  alertCircleOutline,
  arrowBackOutline,
  chevronForwardOutline,
  checkmarkCircleOutline,
  clipboardOutline,
  closeOutline,
  colorPaletteOutline,
  cubeOutline,
  bagHandleOutline,
  personOutline,
  layersOutline,
  pricetagsOutline,
  refreshOutline,
  searchOutline,
  settingsOutline,
  sparklesOutline,
  swapHorizontalOutline,
  timeOutline,
  trendingUpOutline,
  cashOutline,
  trashOutline,
  createOutline,
  discOutline
} from 'ionicons/icons';
import type { Producto } from '../services/database.service';
import type { ClaveProducto, CondicionEspecial } from '../services/productos-clave.util';

export const RUTA_INVENTARIO = '/tabs/tab3';

export function registrarIconosInventario(): void {
  addIcons({
    addCircleOutline,
    addOutline,
    alertCircleOutline,
    arrowBackOutline,
    chevronForwardOutline,
    checkmarkCircleOutline,
    clipboardOutline,
    closeOutline,
    colorPaletteOutline,
    cubeOutline,
    bagHandleOutline,
    personOutline,
    layersOutline,
    pricetagsOutline,
    refreshOutline,
    searchOutline,
    settingsOutline,
    sparklesOutline,
    swapHorizontalOutline,
    timeOutline,
    trendingUpOutline,
    cashOutline,
    trashOutline,
    createOutline,
    discOutline
  });
}

export function formatoFechaHistorial(iso: string): string {
  const [anio, mes, dia] = (iso || '').split('-').map(Number);
  if (!anio || !mes || !dia) return iso || '';
  return new Intl.DateTimeFormat('es-MX', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(new Date(Date.UTC(anio, mes - 1, dia)));
}

export function formatoMXN(centavos: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN'
  }).format((Number(centavos) || 0) / 100);
}

export function hoyLocal(): string {
  const hoy = new Date();
  const anio = hoy.getFullYear();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

export function claveDeProducto(producto: Producto): ClaveProducto {
  return {
    nombre: producto.nombre,
    mililitros: producto.mililitros,
    categoria: producto.categoria,
    concentracion: producto.concentracion,
    tipoProducto: producto.tipo_producto === 'especial' ? 'especial' : 'normal',
    condicionEspecial: (producto.condicion_especial || '') as CondicionEspecial
  };
}

export function normalizarBusqueda(texto: string): string {
  return (texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}
