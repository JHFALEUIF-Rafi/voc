/* Configuración de VOC.

   Supabase: pega aquí la URL del proyecto y su clave pública
   (Supabase → Project Settings → API Keys → "anon public" o "publishable").
   Si los dejas vacíos, la app funciona en modo local: los datos quedan solo en este navegador.

   La clave pública puede estar en el repositorio: lo que protege los datos son las reglas RLS
   de supabase/esquema.sql. NUNCA pongas aquí la clave "service_role" o "secret". */
window.VOC_CONFIG = {
  supabaseUrl: 'https://qkzwghngxjewndwltwvw.supabase.co',
  supabaseKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFrendnaG5neGpld25kd2x0d3Z3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY2OTk5MTIsImV4cCI6MjExMjI3NTkxMn0.oghgFwUUVtrxm5r-FQT2oIgCT-LPbjbEVTqBMYXx-_E'
};
