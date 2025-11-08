-- Crear tabla principal de productos
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null check (type in ('Lona', 'Mantel')),
  size text not null,
  price numeric not null check (price >= 0),
  description text,
  badge text,
  image text,
  created_at timestamptz not null default now()
);

-- Permitir lecturas públicas del catálogo
alter table public.products enable row level security;

create policy "Productos visibles para todos"
  on public.products
  for select
  using (true);

create policy "Inserción solo con clave anon"
  on public.products
  for insert
  with check (true);

create policy "Eliminación solo con clave anon"
  on public.products
  for delete
  using (true);

-- Crear bucket para imágenes (público)
select storage.create_bucket('aryes-product-images', public => true);

-- Asegurar permisos públicos de lectura
create policy "Lectura pública bucket Aryes"
  on storage.objects
  for select
  using ( bucket_id = 'aryes-product-images' );

create policy "Inserción con clave anon bucket Aryes"
  on storage.objects
  for insert
  with check ( bucket_id = 'aryes-product-images' );
