# México Típico · Sistema POS

Frontend del sistema de punto de venta para el Restaurante México Típico.
Ahora incluye un backend Node.js con MongoDB para persistir el estado de
las sesiones de mesas.

---

## Cómo correrlo

1) Crea un archivo `.env` usando `.env.example`:

```bash
PORT=3000
MONGODB_URI=tu_uri_de_mongodb
MONGODB_DB=mexico_tipico_pos
```

2) Instala dependencias y levanta el servidor:

```bash
npm install
npm start
```

3) Abre en tu navegador:

```bash
http://localhost:3000
```

Para probar rápido la conexión a MongoDB con un formulario sencillo:

```bash
http://localhost:3000/test-db.html
```

Ahí puedes registrar un nombre y ver los últimos guardados desde la colección `names`.

Si no hay conexión a MongoDB, la app sigue funcionando en memoria con datos demo.

---

## Modo sólo frontend (sin backend)

También puedes abrir `index.html` directamente o servirlo estático:

```bash
# opción 1: doble click en index.html

# opción 2: con Python
python3 -m http.server 8080
# → http://localhost:8080

# opción 3: con Node
npx serve .
```

Sólo necesitas conexión a internet la primera vez para cargar las fuentes
de Google Fonts (Fraunces, Inter Tight, JetBrains Mono).

---

## Estructura de archivos

```
mexico-tipico-pos/
├── index.html      ← marcado de las 4 vistas y la barra superior
├── styles.css      ← todo el diseño visual (variables, componentes, responsive)
├── data.js         ← catálogo de mesas, menú y configuración
└── app.js          ← lógica: routing, estado, render de cada vista
```

### `index.html`
Contiene 4 secciones `<section class="view">` (una por rol) y la barra
superior con el switcher. Sólo una vista está visible a la vez. Las
acciones se enrutan a `App.*` desde `app.js`.

### `styles.css`
Está organizado en bloques claramente separados:
1. Variables (`:root`) — paleta del proyecto, tipografías, sombras
2. Reset / base
3. Top navigation
4. View + header genérico
5. Vista mesero (plano)
6. Vista mesa (asientos + menú + comanda)
7. Botones
8. Vista cajero (lista + ticket)
9. Vista cocina (KDS)
10. Toast
11. Responsive

Todos los colores vienen de la paleta del documento del proyecto:
`#D19A2A` (dorado), `#5B4F8F` (morado), `#D75B57` (coral), `#5DA193`
(turquesa) y `#D6C670` (dorado suave).

### `data.js`
Tres exports globales:
- `TABLES` — array de 14 mesas con coordenadas en el plano y capacidad
- `MENU` — array de 49 platillos del menú real, agrupados en 6 categorías
  con `id`, `cat`, `name`, `desc`, `price`, `station` (área de cocina) y
  `avail` (disponibilidad). Los precios son orientativos y se pueden
  ajustar fácilmente.
- `CONFIG` — IVA, métodos de pago, umbral de urgencia en cocina

### `app.js`
Un único módulo `App` con patrón IIFE. Todo el estado vive en `state.sessions`,
indexado por `tableId`. Una sesión incluye la lista de comensales (`seats[]`)
y los items que cada uno pidió. Cada item lleva su propio ciclo de vida:

```
   [sin enviar] → enviado → preparing → ready → delivered → (cobrado y eliminado)
```

API pública que se usa desde el HTML (`onclick="App.X()"`):
- `App.goWaiter()` — vuelve al plano del salón
- `App.changeQty(seatId, idx, delta)` — ajusta cantidad de un item
- `App.clearPendingOrders()` — quita items aún sin enviar
- `App.sendToKitchen()` — manda a cocina los items nuevos
- `App.processPayment()` — cierra la cuenta y libera la mesa
- `App.setTicketStatus(tableId, newStatus)` — pendiente → preparing → ready → delivered

---

## Las 4 vistas

### 1. Mesero (vista por defecto)
Plano del restaurante con las 14 mesas posicionadas en zonas (Terraza,
Salón principal, Barra y privados). Cada mesa cambia de color y muestra un
punto de estado:
- 🟢 verde: libre
- 🟡 dorado: ocupada (tomando orden)
- 🟣 morado pulsante: en cocina
- 🔴 coral: pidiendo cuenta

Al tocar una mesa libre se pregunta cuántos comensales y se abre la sesión.

### 2. Mesa (toma de pedido)
Pantalla central del flujo. A la izquierda, los **comensales se dibujan
sentados alrededor del círculo de la mesa** según su posición real
(calculada por ángulo). El comensal seleccionado se ilumina en morado.

A la derecha hay dos sub-pestañas:
- **Menú** — categorías, búsqueda y grid de platillos. Cada click en un
  platillo lo asigna al comensal seleccionado.
- **Comanda** — los items agrupados por comensal, con controles `±` para
  ajustar cantidades. Los que ya están en cocina aparecen tildados y
  bloqueados.

Botón inferior **"Enviar a cocina"** marca todos los items pendientes como
enviados y los hace aparecer en el KDS en tiempo real.

### 3. Cajero
Lista lateral con todas las cuentas abiertas. Al seleccionar una se
renderiza el ticket con el diseño del prototipo del PDF: cuadro dorado
con el "Total a Pagar", desglose por comensal, subtotal e IVA, selector
de método de pago (efectivo / tarjeta / transferencia) y botón de
procesar. Al cobrar, la mesa queda libre.

### 4. Cocina (KDS)
Cada ticket es una tarjeta agrupada por comensal (no se mezclan los
platillos). El timer arriba a la derecha se vuelve coral parpadeante
después de 15 minutos. Tres botones definen el flujo:
- **Empezar →** (pendiente → preparing)
- **Marcar listo ✓** (preparing → ready)
- **Entregar al mesero** (ready → delivered, sale del KDS)

---

## Datos de prueba precargados

Para que las pantallas se vean vivas al abrir, hay 4 mesas con sesiones
ya iniciadas:
- **Mesa 2** · 4 personas, recién tomando la orden (sin enviar)
- **Mesa 5** · 4 personas, desayunos en preparación / parcialmente listos
- **Mesa 8** · 6 personas, comanda recién enviada (todo pendiente)
- **Mesa 11** · 2 personas, lista para pagar

Para empezar de cero, comenta o elimina la llamada a `seedDemoData()` al
final de `init()` en `app.js`.

---

## Conectar a un backend

Toda la persistencia vive en memoria. Para conectar al backend solo hay
que reemplazar las mutaciones del estado por llamadas a la API. Los
puntos de integración están claramente delimitados:

| Acción del usuario             | Función actual              | Llamada al backend sugerida           |
| ------------------------------ | --------------------------- | ------------------------------------- |
| Abrir mesa                     | `openTable()`               | `POST /pedidos { idMesa, comensales }` |
| Agregar platillo a comensal    | `addDish()`                 | `POST /pedidos/:id/detalle`           |
| Enviar a cocina                | `sendToKitchen()`           | `PATCH /pedidos/:id { estado: 'cocina' }` |
| Cambiar estado de ticket       | `setTicketStatus()`         | `PATCH /pedidos/:id { estado }`       |
| Procesar pago                  | `processPayment()`          | `POST /ventas { idPedido, metodo }`   |
| Cargar plano y mesas           | `renderFloor()`             | `GET /mesas` + `GET /pedidos/abiertos` |
| Cargar KDS                     | `renderKitchen()`           | `GET /pedidos?estado=cocina`           |

El esquema de datos del cliente (`Pedido`, `Detalle_Pedido`, `Mesa`, `Venta`,
`Platillo`, `Insumo`, `Receta`) ya está alineado con el modelo del proyecto.

Para tiempo real entre vistas (que el KDS reciba la orden sin recargar)
se recomienda WebSocket o Server-Sent Events.

---

## Decisiones de diseño

- **Tipografía editorial**: Fraunces (display, serif con itálica
  expresiva) + Inter Tight (UI) + JetBrains Mono (monoespaciada para
  metadatos, montos, timestamps). Da carácter sin perder legibilidad.
- **Paleta**: la oficial del proyecto, usada con la lógica del documento
  (dorado = pagos / acción principal, morado = operaciones, coral =
  alertas, turquesa = estado normal).
- **Fondo papel cálido**: `#faf6ef` con dos radiales muy sutiles para dar
  profundidad sin ruido.
- **Círculos para mesas y comensales**: refuerza la metáfora física del
  restaurante. Las mesas son círculos en el plano; los comensales son
  círculos sentados alrededor del círculo de la mesa.
- **Tickets de cocina con borde superior coloreado**: identificación
  rápida del estado a distancia. Urgencia con animación discreta.

---

## Pendientes / posibles mejoras

- División de cuenta entre comensales (split bill)
- Notas o modificadores por platillo (sin cebolla, término, etc.)
- Asignación de mesero a mesa (login + sesión)
- Reportes de ventas y exportación
- Persistencia local con `IndexedDB` mientras se conecta al backend
- Impresión real del ticket
