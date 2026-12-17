# GAMAN Traslados

Sitio de reservas para un servicio de transporte privado en Lima, Perú: cotizador con distancia real, reserva, pago con Yape o Plin, confirmación y panel de administración. Hecho con Next.js 15, TypeScript y SQLite. Funciona desde el primer `npm run dev`, sin pasarela de pagos ni POS.

## Qué incluye

- **Landing con cotizador**: origen, destino, fecha, hora, pasajeros y maletas. Calcula distancia y duración reales (OpenStreetMap + OSRM) y muestra el desglose del precio antes de pedir los datos del cliente.
- **Reserva con código**: cada reserva recibe un código tipo `MR-7K2F9Q` y una página privada en `/reserva/CODIGO`.
- **Pago con Yape o Plin**: la página de la reserva muestra el número, el titular y el monto exacto. El cliente paga desde su celular, registra el número de operación y tú confirmas desde el panel. Sin tarjeta, sin POS y sin comisión por reserva.
- **Panel de administración** en `/admin`: lista con filtros por estado, ficha de cada reserva, cambio de precio, estado de reserva y de pago, método y número de operación, notas internas y enlace directo a WhatsApp del cliente.
- **Tarifas configurables**: base, por km, por minuto, mínima, recargo nocturno y recargo de aeropuerto.

## Arrancar en local

Requiere **Node.js 22.5 o superior** (usa `node:sqlite`; probado en Node 24).

```bash
npm install
copy .env.example .env.local   # en PowerShell
npm run dev
```

Abre http://localhost:3000.

- Panel: http://localhost:3000/admin
- En desarrollo, si no defines `ADMIN_PASSWORD`, la clave es `admin`. En producción no hay clave por defecto: sin `ADMIN_PASSWORD` el panel queda bloqueado.
- Los datos se guardan en `data/miruta.db` (se crea solo).

## Configuración

Todo va por variables de entorno (`.env.local`):

| Variable | Para qué |
| --- | --- |
| `SITE_NAME`, `SITE_CITY`, `SITE_PHONE`, `SITE_WHATSAPP`, `SITE_EMAIL`, `SITE_ADDRESS`, `SITE_TAX_ID`, `SITE_HOURS` | Datos visibles del negocio. `SITE_WHATSAPP` solo dígitos, con código de país (`51965896225`). `SITE_EMAIL` también se usa para identificarnos ante OpenStreetMap, así que conviene que sea real. |
| `SITE_TIMEZONE` | Zona horaria, por defecto `America/Lima`. |
| `APP_URL` | URL pública. Se usa para enlaces absolutos y para compartir las reservas. |
| `PAYMENT_YAPE`, `PAYMENT_PLIN`, `PAYMENT_HOLDER` | Número y titular que se muestran al cliente para pagar con billeteras virtuales. |
| `ADMIN_PASSWORD` | Clave del panel. En desarrollo, si no la defines, la clave es `admin`. En producción es obligatoria. |
| `ADMIN_SECRET` | Cadena larga y aleatoria para firmar la sesión (por ejemplo, `openssl rand -base64 32`). Si falta, se usa `ADMIN_PASSWORD`; si tampoco hay clave, el panel queda bloqueado en producción. |
| `DATA_DIR` | Carpeta de la base SQLite. Por defecto `./data`. |
| `PRICE_*` | Tarifas en céntimos de sol. Ej.: `PRICE_PER_KM_CENTS=220` es S/ 2.20 por km. |

## Pagos con Yape y Plin

Yape y Plin no tienen una API pública de cobro para un negocio pequeño, así que el flujo es directo y verificable:

1. El cliente reserva y ve el monto exacto en `/reserva/CODIGO`.
2. Paga desde Yape o desde la app de su banco con Plin, al número configurado en `PAYMENT_YAPE` / `PAYMENT_PLIN`.
3. En la misma página deja el método y, si lo tiene, el número de operación. La reserva queda como **Pago en proceso**.
4. Tú revisas el abono en tu app y marcas **Pagado** desde `/admin/reserva/CODIGO`.

La página también ofrece WhatsApp para quien prefiera coordinar el pago al terminar el viaje. No se piden datos de tarjeta ni se usan lectores POS.

## Cómo se calcula el precio

```
total = base + km × tarifa_km + minutos × tarifa_min
      + ida_y_vuelta (0.8 × parte variable)
      + recargo nocturno (22:00–06:00)
      + recargo aeropuerto
      + ajuste a tarifa mínima
```

Redondeo a S/ 0.50. El servidor **recalcula** el precio al crear la reserva; no confía en el número ni en la distancia que envía el navegador. Si el buscador de direcciones falla, la reserva se guarda como “Por cotizar” y se confirma a mano desde el panel.

El formulario permite buscar la dirección con sugerencias y, si la dirección es informal o no aparece, marcar el punto exacto en un mapa. Las coordenadas viajan al servidor y se guardan con la reserva, así el conductor ve la ruta en el panel.

El buscador de direcciones es Nominatim (OpenStreetMap), gratuito pero limitado a una consulta por segundo. Las rutas se calculan con el servidor de demostración de OSRM y los mapas usan mosaicos de OpenStreetMap oscurecidos con CSS, sin clave de API. Para un negocio con muchas reservas simultáneas conviene pasar a un proveedor con cuota pagada (Google Places, Mapbox) o alojar Nominatim.

## Datos y respaldo

- En local se usa SQLite en `data/miruta.db`. Respalda ese archivo.
- En producción se usa SQLite en la nube con `@libsql/client` (Turso). Define `DATABASE_URL` y `DATABASE_AUTH_TOKEN` y los datos persisten aunque el servidor se reinicie.
- Si no hay `DATABASE_URL`, el proyecto vuelve al archivo local (`DATA_DIR`, por defecto `./data`).
- El panel no tiene usuarios ni roles: una sola clave. Es suficiente para un operador; si varias personas van a usarlo, conviene agregar usuarios.
- Cada reserva es accesible por su código aleatorio de 6 caracteres. No indexamos esas páginas (`noindex`).

## Publicar en Vercel (gratis) con Turso (gratis)

1. Sube esta carpeta a GitHub (ya existe `https://github.com/johnfrancoriveracuentas/gaman-reservas`).
2. Crea una base en [Turso](https://turso.tech/): nombre `gaman-reservas`, región cercana (por ejemplo `iad` o `sao`). Copia la URL (`libsql://...`) y genera un token.
3. En [Vercel](https://vercel.com/), elige **Add New → Project** e importa el repo `gaman-reservas`. Vercel detecta Next.js solo; build `npm run build` y salida `.next`.
4. En **Settings → Environment Variables** agrega:

```text
DATABASE_URL=libsql://TU-BASE-TU-USUARIO.turso.io
DATABASE_AUTH_TOKEN=TU_TOKEN
ADMIN_PASSWORD=clave-larga-y-segura
ADMIN_SECRET=otra-cadena-larga-aleatoria
APP_URL=https://TU-PROYECTO.vercel.app
```

5. Despliega. En local se sigue usando `npm run dev` sin esas variables.

Para hosting propio con Node: `npm run build` y `npm run start`, con las mismas variables de entorno.

Antes de publicar:

- [ ] `ADMIN_PASSWORD` y `ADMIN_SECRET` fuertes.
- [ ] `APP_URL` con el dominio final y HTTPS.
- [ ] Datos reales del negocio y números de Yape/Plin en `.env.local`.
- [ ] Revisar tarifas y probar una reserva completa.
- [ ] Añadir política de privacidad y términos (Ley 29733 de protección de datos personales en Perú).
- [ ] Definir política de cancelación y reembolsos (hoy el sitio no la promete).

## Mapa de archivos

```
app/
  page.tsx                     landing y secciones
  globals.css                  estilos (tokens Hallmark)
  reserva/[code]/page.tsx      página del cliente con instrucciones de pago
  reserva/[code]/actions.ts    registra el aviso de pago con Yape o Plin
  admin/                       login, listado y ficha
  api/quote/route.ts           cotización
  api/bookings/route.ts        creación de reserva
  api/geo/search/route.ts      sugerencias de direcciones
  api/geo/reverse/route.ts     dirección a partir de un punto del mapa
components/
  QuoteForm.tsx                formulario en dos pasos
  LocationField.tsx            buscador con sugerencias y botón de mapa
  MapPicker.tsx                ventana para marcar el punto exacto
  MapCanvas.tsx                mapa Leaflet con marcadores y ruta
  CopyValue.tsx                copiar el número de pago
lib/
  config.ts                    negocio, billeteras y tarifas
  db.ts                        SQLite y consultas
  geo.ts                       geocodificación y ruta
  pricing.ts                   cálculo del precio
  auth.ts                      sesión del panel
  validate.ts                  validación de la reserva
```

## Pendientes razonables

- Correo de confirmación (Resend o SMTP) además de WhatsApp.
- Notificación al conductor cuando entra una reserva.
- Usuarios separados para el panel si lo usan varias personas.
- Geocodificación con Google Places para direcciones peruanas informales (Nominatim es gratuito pero tiene límite de 1 consulta por segundo y no está pensado para alto volumen).
- Idiomas inglés y portugués para turistas.
