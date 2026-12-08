# VOC · Anticipo de facturas

VOC (Valoración de Obligaciones Comerciales) es una app web de *factoring* para PYMES ecuatorianas. La empresa sube el XML de una factura electrónica que un cliente grande le pagará a 30, 60 o 90 días y recibe **hoy el 85 %** de su valor. Ve el costo exacto antes de aceptar.

**Demo en línea:** https://jhfaleuif-rafi.github.io/voc/

> Proyecto académico. Los servicios externos (SRI, buró de crédito, firma electrónica, banco, SMS) están **simulados**. Los datos se guardan en Supabase si está configurado, o si no en el navegador. No mueve dinero real.

## Modelo de negocio

| Concepto | Regla |
|---|---|
| Anticipo | monto × 0,85 |
| Interés | anticipo × 1,8 % × días / 30 |
| Costo VOC | interés + USD 20 de tarifa fija |
| Saldo al cobro | monto − anticipo − costo |

Ejemplo: una factura de $ 10.000 a 60 días da $ 8.500 hoy, $ 326 de costo y $ 1.174 cuando el cliente paga.

## Qué incluye

**App de la PYME**
- Registro con RUC validado, celular, correo, banco y aceptación de la LOPDP.
- Inicio de sesión con RUC, correo y contraseña. La contraseña se guarda como hash SHA-256 con sal. Después se pide un código de 6 dígitos (SMS simulado) que caduca en 5 minutos. A los 5 intentos fallidos la cuenta se bloquea 1 minuto.
- Inicio: cupo disponible, facturas activas, próximo cobro, la última operación, movimientos y notificaciones.
- Subir factura: lee el XML real del SRI y revisa la clave de acceso de 49 dígitos con su dígito verificador módulo 11.
- Validación por pasos: SRI, doble anticipo, semáforo del pagador y cálculo de la oferta.
- Oferta con desglose exacto del costo y vigencia de 48 h.
- Firma del contrato de cesión con código, que crea la operación `VOC-0000`.
- Cobros con filtros por estado, línea de tiempo y contrato firmado.
- Notificaciones, y Cuenta con seguridad, tema claro u oscuro, dónde se guardan los datos y la bitácora de auditoría.

**Panel interno VOC**: cartera, operaciones en revisión y vencidas. Botones para avanzar cada operación (aprobar y desembolsar → notificar al pagador → registrar pago), además de pagadores con semáforo y parámetros.

## Probarlo

1. Abre la página y pulsa **Usar la cuenta de demostración**, y luego **Continuar**.
2. El código de verificación aparece en pantalla como un SMS simulado.
3. Datos de la cuenta demo: RUC `1792345678001` · `demo@voc.ec` · `Demo2026!`
4. En **Subir factura** usa **Usar una factura de ejemplo**, o sube [`ejemplos/factura-ejemplo.xml`](ejemplos/factura-ejemplo.xml) (Textiles Andinos → Supermercados del Pacífico, $ 12.400).

Sin Supabase configurado, los datos quedan en el `localStorage` de cada navegador. Para empezar de cero: **Cuenta → Borrar los datos de este navegador**.

## Base de datos (Supabase)

Con Supabase los datos viven en PostgreSQL, se ven desde cualquier dispositivo y los cambios llegan al instante. Por ejemplo, si el panel desembolsa en la PC, el celular de la PYME lo ve enseguida. Si `js/config.js` queda vacío, la app sigue funcionando en modo local.

1. Crea un proyecto gratis en [supabase.com](https://supabase.com).
2. Abre **SQL Editor → New query**, pega todo [`supabase/esquema.sql`](supabase/esquema.sql) y pulsa **Run**. Esto crea las tablas, las reglas de seguridad (RLS), la secuencia de códigos `VOC-0000`, el bucket `facturas` y el tiempo real.
3. Ve a **Authentication → Sign In / Providers → Email** y desactiva **Confirm email**. Los códigos de verificación de la demo se muestran en pantalla y no hay servidor de correo.
4. En **Project Settings → API Keys** copia la **URL del proyecto** y la clave **anon public** (o *publishable*) en [`js/config.js`](js/config.js):
   ```js
   window.VOC_CONFIG = {
     supabaseUrl: 'https://xxxxxxxx.supabase.co',
     supabaseKey: 'eyJhbGciOi...'
   };
   ```
5. Abre la app y pulsa **Usar la cuenta de demostración**. La primera vez crea el usuario demo con sus operaciones de ejemplo.

| Tabla | Qué guarda |
|---|---|
| `empresas` | PYMES. El id es el del usuario de Supabase Auth |
| `bancos` | Cuentas de destino (solo los últimos 4 dígitos) |
| `facturas` | Datos leídos del XML. El archivo va al bucket `facturas` de Storage |
| `ofertas` | Anticipo, interés, costo, saldo, vigencia y decisión |
| `operaciones` | Contratos firmados y su estado (`revision` → `desembolsada` → `porcobrar` → `cobrada`) |
| `movimientos`, `notificaciones`, `auditoria` | Lo que ve la PYME y la bitácora |
| `pagadores` | Clientes de las PYMES con su semáforo (compartido) |
| `equipo` | Usuarios con acceso al panel interno |

**Seguridad:**
- Cada empresa solo puede leer y crear sus propias filas.
- Solo el **equipo VOC** cambia el estado de una operación.
- El doble anticipo se bloquea en todas las empresas, gracias a un índice único y a la función `clave_anticipada`.
- La cuenta `demo@voc.ec` entra al equipo automáticamente para que el jurado pueda usar el panel. Como su contraseña es pública, cualquiera que la use puede mover operaciones de prueba.
- Para dar acceso de equipo a otra persona hay un ejemplo al final del SQL.
- La clave *anon* puede estar en el repositorio. La clave **service_role** nunca.

**Para tener en cuenta:**
- Los proyectos gratuitos se **pausan tras 7 días sin uso**. Ábrelo el día antes de presentar.
- El código de 6 dígitos sigue siendo un SMS simulado. El inicio de sesión real lo hace Supabase Auth con correo y contraseña.

## Publicar en GitHub Pages

El sitio es estático: no hay que compilar nada.

1. Crea un repositorio en GitHub y sube el contenido de esta carpeta a la rama `main` (el `index.html` debe quedar en la raíz).
   ```bash
   git init -b main
   git add .
   git commit -m "VOC: app de anticipo de facturas"
   git remote add origin https://github.com/USUARIO/REPOSITORIO.git
   git push -u origin main
   ```
2. En GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, rama `main`, carpeta `/ (root)` y **Save**.
3. En uno o dos minutos queda publicado en `https://USUARIO.github.io/REPOSITORIO/`.

Funciona en esa subruta porque todas las rutas son relativas, y las vistas usan `#/` (por ejemplo `#/cobros`), así que recargar o compartir un enlace nunca da 404. El archivo `.nojekyll` evita que GitHub procese el sitio con Jekyll.

## Actualizar la página publicada

Repositorio: https://github.com/JHFALEUIF-Rafi/voc · Página: https://jhfaleuif-rafi.github.io/voc/

GitHub Pages publica lo que haya en la rama `main`. **Cada push a `main` vuelve a publicar el sitio solo**, en uno o dos minutos; no hay que compilar nada ni tocar la configuración de Pages.

1. Haz los cambios en los archivos y pruébalos en local (ver [Probar en local](#probar-en-local)).
2. Súbelos:
   ```bash
   git add .
   git commit -m "Describe el cambio"
   git push
   ```
3. Sigue el despliegue en la pestaña **Actions** del repositorio (flujo *pages build and deployment*). Cuando sale el visto verde, el cambio ya está en línea. También se puede ver desde la terminal:
   ```bash
   gh api repos/JHFALEUIF-Rafi/voc/pages/builds/latest --jq .status   # "built" = listo
   ```
4. Si la página sigue mostrando la versión anterior, es la caché del navegador: recarga con **Ctrl + F5** (en el celular, cierra la pestaña o la app instalada y vuelve a abrirla).

Para deshacer un cambio ya publicado, revierte su commit y súbelo; la página vuelve a la versión anterior:

```bash
git log --oneline          # busca el commit
git revert <id-del-commit>
git push
```

**Lo que un push no actualiza:**

| Cambio | Cómo se aplica |
|---|---|
| HTML, CSS, JS, íconos, ejemplos | Push a `main` (se publica solo) |
| `js/config.js` (URL o clave de Supabase) | Push a `main`; usa siempre la clave **anon/publishable**, nunca la `service_role` |
| Tablas, reglas RLS o funciones (`supabase/esquema.sql`) | Ejecutar el SQL nuevo a mano en el **SQL Editor** de Supabase; GitHub no toca la base de datos |
| Datos (empresas, operaciones, cuenta demo) | Viven en Supabase, no en el repositorio; un push no los borra ni los cambia |
| Ajustes de Auth (por ejemplo "Confirm email") | Panel de Supabase → Authentication |

## Probar en local

Cualquier servidor estático sirve. Por ejemplo, con Python o Node:

```bash
python -m http.server 5180
# o
npx serve -l 5180
```

Luego abre `http://localhost:5180`. Abrir el `index.html` con doble clic también funciona, pero el botón de descarga del XML de muestra necesita un servidor.

## Estructura

```
index.html              página única
css/styles.css          diseño, animaciones y versión móvil
js/app.js               lógica de la app (Supabase se carga solo si está configurado)
js/config.js            URL y clave pública de Supabase
js/vendor/              supabase-js incluida (el CDN queda de respaldo)
supabase/esquema.sql    tablas, reglas RLS, Storage y tiempo real
ejemplos/               factura XML del SRI de muestra
icons/                  favicon e íconos para instalar en el celular
manifest.webmanifest    permite "Agregar a la pantalla de inicio"
docs/                   producto, sistema de diseño y estado del proyecto
```

## Arquitectura objetivo (no construida en esta demo)

App en Flutter, panel en React, API en NestJS sobre AWS, PostgreSQL en RDS, archivos en S3 y Redis para códigos y sesiones. La pantalla **Cuenta → Dónde se guardan tus datos** muestra dónde vive cada dato en esta demo y dónde viviría en producción.
