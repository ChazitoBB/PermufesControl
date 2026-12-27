import type { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadChildren: () => import('./tabs/tabs.routes').then((m) => m.routes),
  },
  {
    path: 'configuracion',
    loadComponent: () =>
      import('./configuracion/configuracion.page').then((m) => m.ConfiguracionPage),
  },
  {
    path: 'ajustes',
    loadComponent: () =>
      import('./ajustes/ajustes.page').then((m) => m.AjustesPage),
  },
  {
    path: 'diezmo-historial',
    loadComponent: () =>
      import('./diezmo-historial/diezmo-historial.page').then(
        (m) => m.DiezmoHistorialPage
      ),
  },
  {
    path: 'catalogo',
    loadComponent: () =>
      import('./catalogo/catalogo.page').then((m) => m.CatalogoPage),
  },
  {
    path: 'compras',
    loadComponent: () =>
      import('./inventario/compras.page').then((m) => m.ComprasPage),
  },
  {
    path: 'encargos',
    loadComponent: () =>
      import('./encargos/encargos.page').then((m) => m.EncargosPage),
  },
  {
    path: 'ruleta',
    redirectTo: '/tabs/tab4',
    pathMatch: 'full'
  },
  {
    path: 'su',
    loadComponent: () =>
      import('./inventario/su.page').then((m) => m.SuPage),
  },
  {
    path: 'precios-base',
    loadComponent: () =>
      import('./precios-base/precios-base.page').then((m) => m.PreciosBasePage),
  },
];
