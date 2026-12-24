import { Routes } from '@angular/router';
import { TabsPage } from './tabs.page';

export const routes: Routes = [
  {
    path: 'tabs',
    component: TabsPage,
    children: [
      { path: 'tab1', loadComponent: () => import('../tab1/tab1.page').then(m => m.Tab1Page) },
      {
        path: 'tab2',
        children: [
          { path: '', loadComponent: () => import('../tab2/tab2.page').then(m => m.Tab2Page) },
          {
            path: 'venta/:clienteId',
            loadComponent: () =>
              import('../clientes/venta-cliente.page').then((m) => m.VentaClientePage)
          },
          {
            path: 'abono/:clienteId',
            loadComponent: () =>
              import('../clientes/abono-cliente.page').then((m) => m.AbonoClientePage)
          },
          {
            path: 'historial/:clienteId',
            loadComponent: () =>
              import('../clientes/historial-cliente.page').then((m) => m.HistorialClientePage)
          },
          {
            path: 'encargo/:clienteId',
            loadComponent: () =>
              import('../clientes/encargo-cliente.page').then((m) => m.EncargoClientePage)
          }
        ]
      },
      {
        path: 'tab3',
        children: [
          { path: '', loadComponent: () => import('../tab3/tab3.page').then(m => m.Tab3Page) },
          {
            path: 'registrar',
            loadComponent: () =>
              import('../inventario/registrar-perfume.page').then(m => m.RegistrarPerfumePage)
          },
          {
            path: 'stock',
            loadComponent: () =>
              import('../inventario/stock.page').then(m => m.StockPage)
          },
          {
            path: 'compras',
            loadComponent: () =>
              import('../inventario/compras.page').then(m => m.ComprasPage)
          },
          { path: 'su', redirectTo: '/su', pathMatch: 'full' },
          { path: 'configuracion', redirectTo: '/tabs/tab1', pathMatch: 'full' }
        ]
      },
      { path: 'tab4', loadComponent: () => import('../ruleta/ruleta.page').then(m => m.RuletaPage) },
      { path: '', redirectTo: '/tabs/tab1', pathMatch: 'full' }
    ]
  },
  { path: '', redirectTo: '/tabs/tab1', pathMatch: 'full' }
];
