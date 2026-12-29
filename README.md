# Catálogo de perfumes

Next.js App Router, Supabase Auth, PostgreSQL y Storage. Precios en pesos argentinos. Los clientes de Supabase están adaptados del bloque de shadcn `@supabase/password-based-auth-nextjs` al JavaScript del proyecto. Next.js 16 usa `proxy.js` para refrescar la sesión de administración.

## Activar el catálogo

1. Si cambió el JSON antes de la importación, actualizalo y ejecutá `node scripts/generar-sql.mjs`. El archivo [supabase/inicial.sql](supabase/inicial.sql) ya incluye los datos y permisos. Ejecutalo completo una sola vez en el [editor SQL](https://supabase.com/dashboard/project/iftkiwwgzqfkqbvgbysr/sql/new). Si existe la tabla o el bucket, la transacción se cancela. El archivo permisos.sql es una plantilla incluida en inicial.sql.
2. En [Authentication → Users](https://supabase.com/dashboard/project/iftkiwwgzqfkqbvgbysr/auth/users), creá una cuenta confirmada con correo y contraseña para cada administrador. Copiá su UID y reemplazá el marcador en esta consulta del editor SQL.

```sql
insert into public.perfume_admins (user_id)
values ('PEGAR-UID-AQUI') on conflict do nothing;
```

3. Configurá las dos variables de [.env.example](.env.example) en `.env.local` y en Vercel antes de compilar. Usá la URL del proyecto y la clave pública publishable. Para probar localmente ejecutá `npm ci` y `npm run dev`.
4. Entrá en [Administración](http://localhost:3000/admin) y pulsá **Subir fotos locales a Supabase**. Dejá abierta la pestaña hasta terminar. Si se interrumpe, recargá y repetí para las fotos pendientes. Cada ficha se actualiza después de subir su imagen. Las imágenes del bucket son públicas. Se conservan los archivos locales. Las fotos reemplazadas o sin ficha permanecen en Storage.
5. Verificá los resultados en el editor SQL. Al terminar la migración original deben aparecer 90 productos y 0 pendientes.

```sql
select count(*) as productos,
       count(*) filter (where image like '/images/%') as pendientes
from public.perfumes;
```

6. Desplegá en Vercel. Retirá las variables anteriores de GitHub y ADMIN_PASSWORD cuando compruebes el funcionamiento. Revocá el token si era exclusivo de esta app.

## Uso

El catálogo muestra una copia de lectura del JSON si falta la configuración o la tabla. Una vez creada, Supabase es la fuente de datos. La app local y producción comparten datos si apuntan al mismo proyecto.

Los administradores pueden subir imágenes JPG, PNG o WebP de hasta 5 MB, actualizar precios enteros en ARS y marcar perfumes agotados. Los cambios de precio se guardan uno por uno. Si falla uno, los anteriores se mantienen. Para revocar acceso, eliminá la fila correspondiente en perfume_admins.

## Publicar en un proyecto existente de Vercel

En Settings → Environment Variables, copiá NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY desde .env.local para Production. Si usás Preview con la misma base, los cambios del panel de prueba también afectarán el catálogo real. Publicá el código nuevo desde la rama de producción. Si ya está publicado, hacé Redeploy tras configurar las variables.

Para actualizar una base creada con la versión que exigía variante, ejecutá una sola vez en SQL Editor:

```sql
alter table public.perfumes alter column variant drop not null;
```

Se conservan las variantes históricas. Para dar de alta un perfume se requiere una foto del dispositivo. Al editar se conserva la foto anterior salvo que elijas otra.
