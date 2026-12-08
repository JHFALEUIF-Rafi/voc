# Librerías de terceros

- `supabase.min.js`: [supabase-js](https://github.com/supabase/supabase-js) v2.120.0 (licencia MIT), compilación UMD descargada de jsDelivr. Va dentro del repositorio para que la app no dependa del CDN el día de la presentación. Si este archivo falta, la app la carga desde `cdn.jsdelivr.net`.

Para actualizarla:

```bash
curl -L -o js/vendor/supabase.min.js https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js
```
