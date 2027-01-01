import { createClient } from '@supabase/supabase-js'

export type Category = { id: string; name: string; slug: string; description: string; image_url: string | null }
export type Product = {
  id: string; category_id: string; name: string; slug: string; description: string
  price_paise: number; compare_at_price_paise: number | null
  stock_quantity: number; image_url: string | null; is_active: boolean; created_at: string
  image_urls?: string[] | null
}
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const database = url && key ? createClient(url, key) : null

export async function getCategories(): Promise<Category[]> {
  if (!database) throw new Error('The demo database has not been connected yet.')
  const { data, error } = await database.from('categories').select('*').order('name')
  if (error) throw new Error('Categories could not be loaded. Please try again.')
  return data as Category[]
}
export type ProductFilters = { search: string; category: string; min: number; max: number; stock: boolean; sort: string; page: number }
export async function getProducts(filters: ProductFilters): Promise<{ items: Product[]; count: number }> {
  if (!database) throw new Error('The demo database has not been connected yet.')
  let query = database.from('products').select('*', { count: 'exact' }).eq('is_active', true)
  if (filters.search.trim()) query = query.ilike('name', `%${filters.search.trim().replace(/[%_\\]/g, '\\$&')}%`)
  if (filters.category) query = query.eq('category_id', filters.category)
  if (filters.min > 0) query = query.gte('price_paise', Math.round(filters.min * 100))
  if (filters.max > 0) query = query.lte('price_paise', Math.round(filters.max * 100))
  if (filters.stock) query = query.gt('stock_quantity', 0)
  query = filters.sort === 'low' ? query.order('price_paise') : filters.sort === 'high'
    ? query.order('price_paise', { ascending: false }) : query.order('created_at', { ascending: false })
  const { data, count, error } = await query.order('id').range((filters.page - 1) * 12, filters.page * 12 - 1)
  if (error) throw new Error('Products could not be loaded. Please try again.')
  return { items: data as Product[], count: count ?? 0 }
}
export async function getProduct(slug: string): Promise<Product | null> {
  if (!database) throw new Error('The demo database has not been connected yet.')
  const { data, error } = await database.from('products').select('*').eq('slug', slug).eq('is_active', true).maybeSingle()
  if (error) throw new Error('Product details could not be loaded.')
  return data as Product | null
}
export function imageUrl(value: string | null): string | undefined {
  if (!value) return undefined
  return value.startsWith('https://') ? value : `${import.meta.env.BASE_URL}images/${value.replace(/^\/+/, '')}`
}
export function productImages(product: Pick<Product, 'image_url' | 'image_urls'>): string[] {
  const sources = [product.image_url, ...(Array.isArray(product.image_urls) ? product.image_urls : [])]
  return [...new Set(sources.filter((value): value is string => typeof value === 'string' && value.trim().length > 0))]
    .map(value => imageUrl(value)!).filter(Boolean)
}
export const money = (paise: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: paise % 100 ? 2 : 0 }).format(paise / 100)
export const clampQuantity = (quantity: number, stock: number) => Math.max(0, Math.min(Math.floor(quantity), stock))
