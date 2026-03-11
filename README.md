# Panel de Notificaciones BNC

Aplicación frontend para visualizar de forma profesional y responsiva las **notificaciones de transacciones** y los **logs de errores** del servicio BNC Push Notificaciones.

Construida con **Vite + React + TypeScript**.

## Requisitos

- Node.js 18+ (recomendado)
- npm 9+ (o pnpm/yarn si prefieres)

## Instalación

```bash
git clone https://github.com/tu-usuario/bnc-push-notificaciones-frontend.git
cd bnc-push-notificaciones-frontend
npm install
```

## Variables de entorno

Copia el archivo de ejemplo y ajusta los valores:

```bash
cp .env.example .env
```

Variables principales:

- `VITE_API_BASE_URL`  
  - En desarrollo se recomienda usar el proxy de Vite:  
    `VITE_API_BASE_URL=/api`
- Autenticación (elige un esquema):
  - **API Key**:
    - `VITE_API_KEY=123` (o la clave real)
  - **JWT Bearer**:
    - `VITE_API_TOKEN=<tu_jwt>`
    - `VITE_API_AUTH_TYPE=bearer`

La app enviará:

- `x-api-key: VITE_API_KEY`, o
- `Authorization: Bearer VITE_API_TOKEN` (si `VITE_API_AUTH_TYPE=bearer`).

## Scripts disponibles

- `npm run dev`  
  Arranca el servidor de desarrollo en `http://localhost:5173`.

- `npm run build`  
  Genera el build de producción en la carpeta `dist/`.

- `npm run preview`  
  Levanta un servidor para probar el build de producción.

## Estructura principal

- `src/App.tsx`  
  Layout general, header, tabs (`Transacciones` / `Logs`) y footer.

- `src/components/NotificationsView.tsx`  
  Vista de **notificaciones**:
  - Filtros globales (origen, destino, fecha, procesada, monto).
  - Tabla paginada (20 por página) ordenada de más reciente a más antigua.
  - Contador `#` global por fila.
  - Badges de estado (procesada/pendiente).
  - Modal para `validationErrors` y `raw`.

- `src/components/LogsView.tsx`  
  Vista de **logs**:
  - Filtros globales (nivel, endpoint, código HTTP).
  - Tabla paginada (20 por página) ordenada de más reciente a más antigua.
  - Contador `#` global por fila.
  - Badges por nivel (ERROR/WARN/INFO/DEBUG).
  - Modal para `details`.

- `src/services/api.ts`  
  Cliente HTTP tipado:
  - `fetchNotifications` → `GET /notifications`
  - `fetchLogs` → `GET /logs`
  - Manejo de paginación `{ page, perPage, total, totalPages, count, rows }`.
  - Manejo de errores comunes (incluido 503).

## Paginación

La UI está alineada con el backend:

- Page size fijo de **20** elementos.
- Se usa `page` (1-based) para navegar.
- Se muestran:
  - `Página X de Y`
  - `Mostrando A–B de TOTAL`
  - Contador `#` por fila basado en la posición global (`A + index`).

## Formato de fechas y horas

- **Transacciones**:
  - `Fecha tx`: `dd/MM/yyyy` a partir de `txDate` (`yyyyMMdd`).
  - `Hora tx`: `h:mm am/pm` a partir de `txHour`.
  - `Recibida`: `dd/MM/yyyy, h:mm am/pm` a partir de `receivedAt` (ISO).

- **Logs**:
  - `Fecha`: `dd/MM/yyyy, h:mm am/pm` a partir de `createdAt` (ISO).

## Estilo y UX

- Tema oscuro tipo **dashboard bancario**, con:
  - Header fijo con marca y URL de API.
  - Tabs con transición para cambiar entre Transacciones y Logs.
  - Skeletons de carga en tablas.
  - Mensajes claros para errores de servicio y estado 503.
  - Layout totalmente responsive (desktop, tablet y móvil).

## Despliegue

1. Generar build:

   ```bash
   npm run build
   ```

2. Servir el contenido de `dist/` con tu servidor preferido (Nginx, Apache, Node, etc.).

Asegúrate de configurar correctamente las variables de entorno en el entorno de producción y que la API esté accesible desde el dominio donde se sirva el frontend.

