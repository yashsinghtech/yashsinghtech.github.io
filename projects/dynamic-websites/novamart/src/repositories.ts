// Database adapters. The server must enforce access and integrity for every operation.
// No adapter substitutes local records when a request fails.
import { database, type Category, type Product } from './data'
import { categorySchema, categoryUpdateSchema, parseFields, productCreateSchema, productUpdateSchema } from './catalog-validation'

type Query = PromiseLike<{ data: unknown; error: { message: string } | null }>
function client() {
  if (!database) throw new Error('Supabase is not configured.')
  return database
}
async function readResult<T>(query: Query): Promise<T> {
  const { data, error } = await query
  if (error) throw new Error(error.message)
  return data as T
}
async function deleteOne(query: Query): Promise<void> {
  const rows = await readResult<{ id: string }[]>(query)
  if (!rows?.length) throw new Error('No matching record was deleted.')
}
export type Profile = { id: string; full_name: string; phone: string | null; created_at: string; updated_at: string }
export type CartItem = { id: string; user_id: string; product_id: string; quantity: number }
export type WishlistItem = { id: string; user_id: string; product_id: string }
export type Address = {
  id: string; user_id: string; label: string; line1: string; city: string
  state: string; postal_code: string; created_at: string; updated_at: string
}
export type OrderItem = {
  id: string; order_id: string; product_id: string | null; product_name_snapshot: string
  product_sku_snapshot: string; unit_price_paise: number; quantity: number; line_total_paise: number
}
export type Order = {
  id: string; user_id: string; order_number: string; subtotal_paise: number; total_paise: number
  status: string; delivery_address: unknown; created_at: string; updated_at: string; order_items?: OrderItem[]
}
export type InventoryLog = { id: string; product_id: string; change_quantity: number; reason: string; created_at: string }
export type ProductWrite = Pick<Product, 'category_id' | 'name' | 'slug' | 'description' | 'price_paise'
  | 'compare_at_price_paise' | 'image_url' | 'is_active'>
export type CategoryWrite = Pick<Category, 'name' | 'slug' | 'description' | 'image_url'>
export type AddressWrite = Omit<Address, 'id' | 'user_id' | 'created_at' | 'updated_at'>

export const profiles = {
  get: (userId: string) => readResult<Profile | null>(client().from('profiles').select('*').eq('id', userId).maybeSingle()),
  update: (userId: string, fields: Pick<Profile, 'full_name' | 'phone'>) =>
    readResult<Profile>(client().from('profiles').update(fields).eq('id', userId).select('*').single()),
}
export const catalog = {
  createProduct: (fields: ProductWrite & { sku: string }) =>
    readResult<Product>(client().from('products').insert(parseFields(productCreateSchema, fields)).select('*').single()),
  updateProduct: (id: string, fields: Partial<ProductWrite>) =>
    readResult<Product>(client().from('products').update(parseFields(productUpdateSchema, fields)).eq('id', id).select('*').single()),
  deleteProduct: (id: string) =>
    deleteOne(client().from('products').delete().eq('id', id).select('id')),
  createCategory: (fields: CategoryWrite) =>
    readResult<Category>(client().from('categories').insert(parseFields(categorySchema, fields)).select('*').single()),
  updateCategory: (id: string, fields: Partial<CategoryWrite>) =>
    readResult<Category>(client().from('categories').update(parseFields(categoryUpdateSchema, fields)).eq('id', id).select('*').single()),
  deleteCategory: (id: string) =>
    deleteOne(client().from('categories').delete().eq('id', id).select('id')),
}
export const customerCart = {
  list: (userId: string) => readResult<CartItem[]>(client().from('cart_items').select('*').eq('user_id', userId)),
  setQuantity: (userId: string, productId: string, quantity: number) => {
    if (!Number.isSafeInteger(quantity) || quantity < 1) throw new Error('Quantity must be a positive integer.')
    return readResult<CartItem>(client().from('cart_items')
      .upsert({ user_id: userId, product_id: productId, quantity }, { onConflict: 'user_id,product_id' })
      .select('*').single())
  },
  remove: (userId: string, productId: string) => readResult<null>(client().from('cart_items')
    .delete().eq('user_id', userId).eq('product_id', productId)),
}
export const wishlist = {
  list: (userId: string) => readResult<WishlistItem[]>(client().from('wishlists').select('*').eq('user_id', userId)),
  add: (userId: string, productId: string) => readResult<WishlistItem>(client().from('wishlists')
    .upsert({ user_id: userId, product_id: productId }, { onConflict: 'user_id,product_id' }).select('*').single()),
  remove: (userId: string, productId: string) => readResult<null>(client().from('wishlists')
    .delete().eq('user_id', userId).eq('product_id', productId)),
}
export const addresses = {
  list: (userId: string) => readResult<Address[]>(client().from('addresses').select('*').eq('user_id', userId).order('created_at')),
  create: (userId: string, fields: AddressWrite) => readResult<Address>(client().from('addresses')
    .insert({ ...fields, user_id: userId }).select('*').single()),
  update: (userId: string, id: string, fields: AddressWrite) => readResult<Address>(client().from('addresses')
    .update(fields).eq('user_id', userId).eq('id', id).select('*').single()),
  remove: (userId: string, id: string) => deleteOne(client().from('addresses')
    .delete().eq('user_id', userId).eq('id', id).select('id')),
}
export const customerOrders = {
  list: (userId: string) => readResult<Order[]>(client().from('orders').select('*')
    .eq('user_id', userId).order('created_at', { ascending: false })),
  detail: (userId: string, id: string) => readResult<Order | null>(client().from('orders')
    .select('*,order_items(*)').eq('user_id', userId).eq('id', id).maybeSingle()),
}
export const inventoryHistory = {
  list: (productId: string) => readResult<InventoryLog[]>(client().from('inventory_logs')
    .select('*').eq('product_id', productId).order('created_at', { ascending: false })),
}
