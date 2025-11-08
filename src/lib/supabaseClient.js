import { createClient } from '@supabase/supabase-js'

export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL ??
  'https://brbkpjpakivulqffvhuz.supabase.co'

export const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ??
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJyYmtwanBha2l2dWxxZmZ2aHV6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI2MDkyOTIsImV4cCI6MjA3ODE4NTI5Mn0.kowXKJ8KphuEBS03FnkhnaFoB6rObyI5xb9wvI2iQWM'

export const PRODUCT_BUCKET =
  import.meta.env.VITE_SUPABASE_BUCKET ?? 'aryes-product-images'

export const supabase =
  SUPABASE_URL && SUPABASE_ANON_KEY
    ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null

export const mapSupabaseProduct = (record) => ({
  id: record.id,
  name: record.name,
  type: record.type,
  size: record.size,
  price: Number(record.price),
  description: record.description,
  badge: record.badge,
  image: record.image || record.image_url,
})
