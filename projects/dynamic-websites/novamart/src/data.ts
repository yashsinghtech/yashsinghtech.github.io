import { createClient } from '@supabase/supabase-js'

export type Category = {
  id: string
  name: string
  slug: string
  description: string
  image_url: string | null
  is_active?: boolean
  sort_order?: number
}

export type ProductImage = {
  id: string
  product_id: string
  storage_path: string | null
  image_url: string
  alt_text: string
  sort_order: number
  is_primary: boolean
}

export type ProductVariant = {
  id: string
  product_id: string
  sku: string
  name: string
  option_values: Record<string, string>
  price_paise: number
  compare_at_price_paise: number | null
  stock_quantity: number
  is_active: boolean
}

export type Product = {
  id: string
  category_id: string
  sku?: string
  name: string
  slug: string
  description: string
  short_description?: string
  brand?: string
  seo_title?: string
  seo_description?: string
  tags?: string[]
  weight_grams?: number | null
  dimensions_cm?: string
  price_paise: number
  compare_at_price_paise: number | null
  stock_quantity: number
  image_url: string | null
  is_active: boolean
  is_featured?: boolean
  sales_count?: number
  created_at: string
  image_urls?: string[] | null
  product_images?: ProductImage[]
  product_variants?: ProductVariant[]
}

export type StoreSettings = {
  id: boolean
  store_name: string
  store_logo_url: string
  store_email: string
  business_phone: string
  currency: 'INR'
  shipping_fee_paise: number
  free_shipping_threshold_paise: number
  tax_rate_bps: number
  order_number_prefix: string
  cod_enabled: boolean
  order_request_enabled: boolean
  social_links?: Record<string, string>
  policy_content?: Record<string, string>
  updated_at?: string
}

export const defaultStoreSettings: StoreSettings = {
  id: true,
  store_name: 'NOVAMART',
  store_logo_url: 'mark.svg',
  store_email: 'support@novamart.example',
  business_phone: '',
  currency: 'INR',
  shipping_fee_paise: 7900,
  free_shipping_threshold_paise: 99900,
  tax_rate_bps: 0,
  order_number_prefix: 'NM',
  cod_enabled: true,
  order_request_enabled: true,
  social_links: { instagram: '', facebook: '', x: '', youtube: '' },
  policy_content: {},
}

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const database = url && key ? createClient(url, key) : null

export function isSupabaseConfigured(): boolean {
  return Boolean(database)
}

export async function getStoreSettings(): Promise<StoreSettings> {
  if (!database) return defaultStoreSettings
  const { data, error } = await database.from('store_settings').select('*').eq('id', true).maybeSingle()
  if (error || !data) return defaultStoreSettings
  return data as StoreSettings
}

export async function getCategories(): Promise<Category[]> {
  if (!database) throw new Error('The storefront database has not been connected yet.')
  const { data, error } = await database
    .from('categories')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true })
  if (error) throw new Error('Categories could not be loaded. Please try again.')
  return data as Category[]
}

export type ProductFilters = {
  search: string
  category: string
  min: number
  max: number
  stock: boolean
  sort: string
  page: number
}

export async function getProducts(filters: ProductFilters): Promise<{ items: Product[]; count: number }> {
  if (!database) throw new Error('The storefront database has not been connected yet.')
  let query = database
    .from('products')
    .select('*, categories!inner(id, is_active)', { count: 'exact' })
    .eq('is_active', true)
    .eq('categories.is_active', true)

  const q = filters.search.trim().replace(/[%_\\,()]/g, ' ').trim()
  if (q) {
    query = query.or(`name.ilike.%${q}%,sku.ilike.%${q}%,description.ilike.%${q}%,brand.ilike.%${q}%`)
  }
  if (filters.category) query = query.eq('category_id', filters.category)
  if (filters.min > 0) query = query.gte('price_paise', Math.round(filters.min * 100))
  if (filters.max > 0) query = query.lte('price_paise', Math.round(filters.max * 100))
  if (filters.stock) query = query.gt('stock_quantity', 0)

  if (filters.sort === 'low') {
    query = query.order('price_paise', { ascending: true })
  } else if (filters.sort === 'high') {
    query = query.order('price_paise', { ascending: false })
  } else if (filters.sort === 'popular') {
    query = query.order('sales_count', { ascending: false }).order('created_at', { ascending: false })
  } else {
    query = query.order('created_at', { ascending: false })
  }

  const page = Math.max(1, Math.floor(filters.page || 1))
  const { data, count, error } = await query
    .order('id')
    .range((page - 1) * 12, page * 12 - 1)

  if (error) throw new Error('Products could not be loaded. Please try again.')
  return { items: (data ?? []) as Product[], count: count ?? 0 }
}

export async function getHomeCollections(): Promise<{
  featured: Product[]
  bestSellers: Product[]
  latest: Product[]
  recommended: Product[]
}> {
  if (!database) throw new Error('The storefront database has not been connected yet.')
  const baseSelect = '*, categories!inner(id, is_active)'
  const [featuredRes, bestRes, latestRes, recRes] = await Promise.all([
    database
      .from('products')
      .select(baseSelect)
      .eq('is_active', true)
      .eq('categories.is_active', true)
      .eq('is_featured', true)
      .order('sales_count', { ascending: false })
      .limit(4),
    database
      .from('products')
      .select(baseSelect)
      .eq('is_active', true)
      .eq('categories.is_active', true)
      .order('sales_count', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(4),
    database
      .from('products')
      .select(baseSelect)
      .eq('is_active', true)
      .eq('categories.is_active', true)
      .order('created_at', { ascending: false })
      .limit(4),
    database
      .from('products')
      .select(baseSelect)
      .eq('is_active', true)
      .eq('categories.is_active', true)
      .gt('stock_quantity', 0)
      .not('compare_at_price_paise', 'is', null)
      .order('sales_count', { ascending: false })
      .limit(4),
  ])

  if (featuredRes.error || bestRes.error || latestRes.error || recRes.error) {
    throw new Error('Storefront collections could not be loaded. Please try again.')
  }

  const latest = (latestRes.data ?? []) as Product[]
  const featured = ((featuredRes.data ?? []) as Product[]).length
    ? ((featuredRes.data ?? []) as Product[])
    : latest.slice(0, 4)
  const recommended = ((recRes.data ?? []) as Product[]).length
    ? ((recRes.data ?? []) as Product[])
    : latest.slice(0, 4)

  return {
    featured,
    bestSellers: (bestRes.data ?? []) as Product[],
    latest,
    recommended,
  }
}

export async function getProduct(slug: string): Promise<Product | null> {
  if (!database) throw new Error('The storefront database has not been connected yet.')
  const { data, error } = await database
    .from('products')
    .select('*, categories!inner(id, is_active), product_images(*), product_variants(*)')
    .eq('slug', slug)
    .eq('is_active', true)
    .eq('categories.is_active', true)
    .maybeSingle()

  if (error) throw new Error('Product details could not be loaded.')
  if (!data) return null

  const product = data as Product
  if (Array.isArray(product.product_images)) {
    product.product_images = [...product.product_images].sort((a, b) => a.sort_order - b.sort_order)
  }
  if (Array.isArray(product.product_variants)) {
    product.product_variants = product.product_variants.filter(v => v.is_active)
  }
  return product
}

export function imageUrl(value: string | null): string | undefined {
  if (!value) return undefined
  const trimmed = value.trim()
  if (!trimmed) return undefined
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed
  }
  return `${import.meta.env.BASE_URL}images/${trimmed.replace(/^\/+/, '')}`
}

export function productImages(product: Pick<Product, 'image_url' | 'image_urls' | 'product_images'>): string[] {
  const fromGallery = Array.isArray(product.product_images)
    ? [...product.product_images]
        .sort((a, b) => (a.is_primary === b.is_primary ? a.sort_order - b.sort_order : a.is_primary ? -1 : 1))
        .map(img => img.image_url)
    : []
  const sources = [
    product.image_url,
    ...fromGallery,
    ...(Array.isArray(product.image_urls) ? product.image_urls : []),
  ]
  return [...new Set(sources.filter((value): value is string => typeof value === 'string' && value.trim().length > 0))]
    .map(value => imageUrl(value)!)
    .filter(Boolean)
}

export const money = (paise: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: paise % 100 ? 2 : 0,
  }).format(paise / 100)

export const clampQuantity = (quantity: number, stock: number) => Math.max(0, Math.min(Math.floor(quantity), stock))
