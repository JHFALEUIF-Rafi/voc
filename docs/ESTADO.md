# VOC: estado del proyecto

Actualizado: 7 de diciembre de 2026.

## 1. Qué es
VOC es una app web de factoring para PYMES ecuatorianas. Se construyó a partir de `VOC · Análisis de arquitectura de la app Fintech.pdf` y se presentará ante docentes o un jurado académico.

- **Modelo de negocio:** la empresa recibe hoy el **85 %** de la factura. VOC cobra **1,8 % mensual** sobre ese anticipo más una **tarifa fija de USD 20**. El saldo se paga cuando el cliente cancela la factura.
- **Fórmula:** anticipo = monto × 0,85 · interés = anticipo × 0,018 × días / 30 · costo = interés + 20 · saldo = monto − anticipo − costo.

## 2. Dónde vive
| Qué | Dónde |
|---|---|
| Repositorio | Esta carpeta (`voc/`), lista para GitHub Pages: rama `main`, carpeta raíz |
| Página | `index.html` |
| Estilos | `css/styles.css` |
| Lógica | `js/app.js` (sin dependencias ni compilación) |
| Factura de muestra | `ejemplos/factura-ejemplo.xml` (Textiles Andinos → Supermercados del Pacífico, $ 12.400) |
| Documentos | `docs/PRODUCT.md`, `docs/DESIGN.md`, este archivo |
| Cuenta demo | RUC `1792345678001` · `demo@voc.ec` · `Demo2026!` |

## 3. Cambios para GitHub Pages
- Se separó el archivo único en `index.html`, `css/` y `js/`, con rutas relativas para que funcione en `usuario.github.io/repositorio/`.
- Se quitó la dependencia de la base de datos en la nube de claude.ai (`window.claude`). Ahora los datos viven en el `localStorage` de cada navegador y la app lo dice en el riel y en Cuenta.
- Vistas con `#/` (`#/inicio`, `#/cobros`…): el botón atrás del celular funciona y recargar no pierde la vista.
- `.nojekyll`, `manifest.webmanifest` e íconos PNG, para poder **agregar la app a la pantalla de inicio**.
- Nuevo en Cuenta: tema Sistema / Claro / Oscuro, la tabla "dónde se guardan los datos" con la columna "en producción" (PostgreSQL, S3, Redis) y el botón **Borrar los datos de este navegador**.

## 4. Rediseño con animaciones: terminado
Pedido original: *"muy simple, casi sin animaciones y genérico; las líneas del fondo no me agradan"*.

**Visual**
- Sin las líneas de rejilla del fondo.
- Fondo gris claro `#f3f3f1` con tarjetas blancas de 18 px de radio y sombras suaves. Modo oscuro `#0d0d0c` / `#161615` / `#262624`.
- Botones negros en forma de píldora, campos con esquinas de 12 px y pestañas segmentadas.
- Tarjeta negra del cupo con un brillo que sigue al cursor (solo con mouse).
- El verde queda solo para el dinero que llega a la PYME.

**Animaciones**
| Elemento | Animación |
|---|---|
| Cambio de pantalla | Ascenso de 6 px y desenfoque de 2 px, 260 ms, solo al cambiar de vista |
| Cupo y "Recibes hoy" | Las cifras cuentan hacia arriba al entrar |
| Barra de la factura | Se revela de izquierda a derecha una vez, al calcular la oferta |
| Riel, pestañas inferiores, filtros, pestañas de acceso y tema | El indicador se desliza a la nueva opción (250 ms) |
| Botones | Se encogen a 0,97 al presionarlos |
| Mensajes emergentes | Entran deslizándose y salen en 200 ms |
| Ventana del contrato | Escala de 0,96 a 1 en escritorio; en el celular sube como hoja inferior |
| Código OTP | 6 casillas; se envía solo al completar y tiembla si el código es incorrecto |
| Pasos de validación y de firma | El check se dibuja solo en el paso recién completado |
| Firma exitosa | El check de éxito se dibuja |
| Detalle en Cobros | Entra solo cuando cambias de operación |

Solo se animan `transform` y `opacity` (más el desenfoque de 2 px de la transición), con la curva `cubic-bezier(.23,1,.32,1)`. Nada aparece desde escala 0, el hover no se activa en pantallas táctiles y, con "reducir movimiento", solo quedan fundidos.

**Celular**
- La app se extiende bajo el notch (`viewport-fit=cover`) y respeta las zonas seguras.
- La barra del sistema toma el color del tema, y en la pantalla de acceso es negra.
- Sin destello al tocar y sin el retraso de 300 ms.
- Mantener presionado un botón no selecciona su texto.
- Sin "jalar para recargar", con alturas en `100dvh` y campos de 16 px para que el iPhone no haga zoom.
- Barra superior y pestañas translúcidas con desenfoque, y tablas que se apilan como tarjetas.

## 5. Pruebas hechas
Se hicieron con Edge sin ventana y una página de pruebas que maneja la app:
- Inicio de sesión demo con código incorrecto (tiembla y avisa) y luego el correcto.
- Subida del XML de muestra real: clave válida, oferta de $ 10.540, aceptación, firma con código, operación `VOC-0004` y detalle en Cobros.
- El mismo XML otra vez queda rechazado por doble anticipo.
- Panel: aprobar y desembolsar genera la notificación.
- Registro de empresa nueva: rechaza la contraseña débil, se crea la cuenta y la factura de ejemplo da una oferta; rechazar la oferta vuelve a Inicio.
- Atrás y adelante del navegador, recargar sin perder sesión ni vista, cerrar sesión, y cambio de tema.
- Capturas en escritorio (1440 px) y en móvil (390 px), en claro y en oscuro. Sin errores en la consola.

## 6. Base de datos: Supabase (conectada y probada)
- `supabase/esquema.sql`: crea 9 tablas, reglas RLS (cada PYME ve lo suyo; solo el equipo cambia estados), la secuencia `VOC-0000`, el índice único contra el doble anticipo, la función `clave_anticipada`, el bucket privado `facturas` y Realtime.
- `js/config.js`: si tiene la URL y la clave, la app usa Supabase; si está vacío, usa el modo local.
- Supabase Auth hace el registro y el inicio de sesión. El código de 6 dígitos sigue siendo un SMS simulado, y la sesión solo vale si se completó ese código.
- La cuenta `demo@voc.ec` se crea sola la primera vez y entra al equipo VOC con un trigger.
- Se probó con un Supabase simulado (misma API y reglas parecidas): flujo completo, registro, panel sin permisos, recarga con sesión y doble anticipo. 
- Probado contra el proyecto real (`qkzwghngxjewndwltwvw`): la cuenta demo se creó y se sembró sola, se firmaron operaciones con el código de la secuencia, el panel desembolsó, y la sesión se mantuvo al recargar y se cerró al salir.
- La librería `supabase-js` 2.120.0 va en `js/vendor/`, así que no depende del CDN; si falta, se carga desde jsDelivr.
- No se probó en vivo que una PYME no vea los datos de otra (solo en el simulado).
- Las pruebas dejaron operaciones extra (VOC-0004 y VOC-0005, ya desembolsadas) en la cuenta demo. Para dejarla limpia, ver el final de `supabase/esquema.sql`.

## 7. Pendiente
1. Antes de presentar, reiniciar la cuenta demo (fragmento al final de `supabase/esquema.sql`).
2. ~~Subir el repositorio a GitHub y activar Pages.~~ Hecho: https://github.com/JHFALEUIF-Rafi/voc, publicado en https://jhfaleuif-rafi.github.io/voc/ (cada push a `main` se publica solo).
3. Abrir la URL publicada en un **celular físico**: el notch, el teclado y la respuesta táctil no se pueden comprobar en el emulador.
4. La versión anterior publicada en claude.ai (slug `0b1761b0-dae5-4935-a8ad-59cd759edc95`) no se tocó y sigue con el diseño viejo y la base de datos en la nube.
