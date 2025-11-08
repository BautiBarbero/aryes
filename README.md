# Aryes · Lonas & Manteles

Tienda online construida con React + Vite para gestionar y vender lonas y manteles. Incluye:

- Catálogo filtrable por tipo y tamaño con cards ilustradas.
- Carrito con ajuste de cantidades y checkout directo a WhatsApp.
- Modo administrador con carga de productos, subida de imágenes a Supabase Storage y selector de estilos estacionales (normal, navidad, primavera).

## Requisitos

- Node.js 18+
- Una instancia de Supabase (datos + storage)

## Configuración rápida

1. Duplica `.env.example` como `.env` (o exporta las variables) y ajusta valores si fuera necesario:

```bash
cp .env.example .env
```

2. Instala dependencias y arranca el entorno:

```bash
npm install
npm run dev
```

3. Para producción:

```bash
npm run build
npm run preview
```

## Supabase

- URL: `https://brbkpjpakivulqffvhuz.supabase.co`
- Anon key: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJyYmtwanBha2l2dWxxZmZ2aHV6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI2MDkyOTIsImV4cCI6MjA3ODE4NTI5Mn0.kowXKJ8KphuEBS03FnkhnaFoB6rObyI5xb9wvI2iQWM`
- Bucket recomendado: `aryes-product-images` (público)

Ejecuta `supabase/schema.sql` en el editor SQL de Supabase para generar la tabla `products`, políticas de RLS y el bucket/ACLs del storage.

## Flujo de imágenes

En el panel administrador:

1. Cargá los datos del producto.
2. Seleccioná una imagen local (obligatorio).
3. El sistema la sube al bucket `aryes-product-images` y utiliza la URL pública resultante.

Asegurate de que el bucket sea público o exponga un `publicUrl`.

## Temas estacionales

El panel incluye un selector para alternar entre:

- **Normal**: paleta lila principal.
- **Navidad**: rojos y verdes.
- **Primavera**: verdes y rosados suaves.

Los estilos se aplican sin recargar la página, permitiendo previsualizaciones rápidas.

## Scripts útiles

- `npm run lint` (si agregas reglas)  
- `npm run build`  
- `npm run dev`

---

Hecho con ♥ para Aryes. Ante cualquier duda, abrí un issue o contactá al equipo técnico.
