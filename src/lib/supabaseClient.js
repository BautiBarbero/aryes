import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey)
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
