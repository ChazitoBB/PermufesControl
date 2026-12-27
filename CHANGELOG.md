# Historial de versiones

La versión oficial vive en `version.json`.
Para publicarla en la app, en `package.json` y en Android:

```bash
npm run version:sync
```

`versionCode` de Android siempre debe subir cuando se instala una APK nueva sobre la anterior.

El procedimiento para futuros lanzamientos está en `VERSIONING.md`.

## 2.0.0 — 26 de diciembre de 2026

Luxury Gold Edition. Primera versión estable importante.

- Identidad visual Luxury Gold en inicio, clientes, ventas, inventario, encargos, ruleta y configuración.
- Avatares de gatitos persistentes para cada cliente.
- Conserva ventas, abonos, inventario FIFO, encargos, precios, ruleta, promociones, diezmo, indicadores y respaldos.
- `versionName` 2.0.0 y `versionCode` 35, posteriores al último código de desarrollo 34.

## 1.2.30 — 26 de diciembre de 2026

- El historial de códigos de la ruleta muestra el gatito y el color de fondo de cada cliente.

## 1.2.29 — 26 de diciembre de 2026

- Las probabilidades y el historial de la ruleta se abren desde iconos junto al signo de pregunta.
- Cada uno aparece en su propia ventana, con el fondo borroso.

## 1.2.28 — 26 de diciembre de 2026

- En Configuración se define cuántos perfumes necesita una venta para dar un giro de ruleta.
- La primera compra de cada cliente siempre regala 1 giro. Después aplica esa cantidad.
- La ruleta solo gira cuando hay un giro ganado por venta, o un giro autorizado desde SU.

## 1.2.27 — 23 de diciembre de 2026

- La ruleta ya no bloquea a un cliente que todavía no ha girado en la sesión.

## 1.2.26 — 23 de diciembre de 2026

- Inventario vuelve a abrir su menú. El historial de compras del menú lateral ya no ocupa esa pestaña.

## 1.2.25 — 23 de diciembre de 2026

- Los formularios de perfume normal y especial ocupan menos espacio.
- Guardar y Cancelar quedan en la misma fila.

## 1.2.24 — 23 de diciembre de 2026

- En Nuevo perfume, el género se elige con un interruptor compacto.

## 1.2.23 — 23 de diciembre de 2026

- El historial de la ruleta muestra tres clientes por fila.

## 1.2.22 — 23 de diciembre de 2026

- El historial de la ruleta muestra solo el recuadro de cada cliente.
- Al tocar al cliente, sus códigos se abren en una ventana aparte.

## 1.2.21 — 23 de diciembre de 2026

- El historial de la ruleta queda oculto y, al abrirlo, muestra a quienes ganaron.
- Al tocar a un cliente se ven sus códigos, separados entre disponibles y canjeados.

## 1.2.20 — 23 de diciembre de 2026

- En Ver stock, los perfumes de mujer y de hombre se distinguen con colores más fuertes.
- Los perfumes árabes llevan una franja dorada diagonal desvanecida.

## 1.2.19 — 23 de diciembre de 2026

- El botón de nuevo cliente queda en la misma fila que la búsqueda.

## 1.2.18 — 23 de diciembre de 2026

- Cada cliente tiene un color propio y la lista muestra tres clientes por fila.

## 1.2.17 — 23 de diciembre de 2026

- En SU, dar un giro abre la ruleta para que el cliente gire y reciba su código.
- El interruptor de giros de prueba cambia de texto y color: verde si está activo y rojo si está apagado.

## 1.2.16 — 23 de diciembre de 2026

- Se quitó el menú de Configuración del inventario. Catálogo, Encargos y Precios base se abren desde el menú lateral.

## 1.2.15 — 23 de diciembre de 2026

- Desde SU se puede dar un giro de ruleta a un cliente y guardar un código válido para su venta.

## 1.2.14 — 23 de diciembre de 2026

- El catálogo ya no incluye el alta rápida. Los perfumes nuevos se registran desde Inventario.

## 1.2.13 — 23 de diciembre de 2026

- La explicación de Rentabilidad queda detrás del signo de pregunta.

## 1.2.12 — 23 de diciembre de 2026

- El catálogo tiene un diseño más claro y se adapta al ancho de la pantalla.
- Cada perfume muestra color de mujer o de hombre.

## 1.2.11 — 23 de diciembre de 2026

- Los apartados del menú lateral regresan a Inicio.

## 1.2.10 — 23 de diciembre de 2026

- El aviso de respaldos queda detrás del signo de pregunta.
- Después de crear el respaldo se puede compartir por WhatsApp.
- Restaurar actualiza la base de este dispositivo. Úsalo en un solo dispositivo a la vez.

## 1.2.9 — 23 de diciembre de 2026

- El centro de la ruleta usa la corona de referencia.
- Cada corte muestra el premio de forma breve y discreta.

## 1.2.8 — 23 de diciembre de 2026

- El centro de la ruleta muestra un frasco de perfume.
- Los cortes se ven iguales y ningún premio baja de 1%.

## 1.2.7 — 23 de diciembre de 2026

- El giro de la ruleta dura un poco más y frena con más suavidad.

## 1.2.6 — 23 de diciembre de 2026

- La ayuda de la ruleta aparece en un globo junto al botón de pregunta, sin mover la pantalla.

## 1.2.5 — 23 de diciembre de 2026

- La ayuda de la ruleta se abre con el botón de pregunta.
- Las probabilidades se pueden ocultar y mostrar con una flecha.

## 1.2.4 — 23 de diciembre de 2026

- La ruleta quedó en la barra inferior y SU volvió al menú lateral.

## 1.2.3 — 23 de diciembre de 2026

- Se quitó el historial general de ventas de la barra inferior.
- Desde SU se pueden activar giros ilimitados de prueba en la ruleta, sin cliente y sin guardar códigos.

## 1.2.2 — 23 de diciembre de 2026

- Ruleta sin números internos, con colores repartidos de forma uniforme.
- Nuevos descuentos de $10 a $100, en múltiplos de 10.
- Los descuentos en porcentaje y en pesos se aplican al total de la compra.

## 1.2.1 — 23 de diciembre de 2026

- El encargo se registra desde la ficha del cliente, con fecha en la cabecera y tamaño, piezas y concentración en una sola fila.
- Encargos queda para consultar pendientes: resumen por perfume y vista general con el cliente.

## 1.2.0 — 23 de diciembre de 2026

- Venta desde la ficha del cliente, con selección de perfumes, código de premio y pago inicial.
- Abono del cliente desde su ficha.
- Historial del cliente con ventas, detalle de contado o abonos y fechas de cada pago.
- Menú lateral en Inicio con catálogo, encargos, ruleta, precios base, respaldos, historial de compras y configuración.

## 1.1.0 — 23 de diciembre de 2026

- Inventario rediseñado: registrar perfume, ver stock, compras y configuración.
- Alta de perfume normal y especial con valores base editables.
- Precios base con costo, precio de venta y concentrado.
- Historial de compras agrupado por fecha.
- Edición de perfumes y reposición de stock desde Ver stock.

## 1.0.0 — distribución privada

- Primera versión firmada de PerfumesControl.
