// Database adapters. The server enforces access, pricing, stock, and integrity for every operation.
// No adapter substitutes local records when a request fails.
import { database, type Category, type Product, type ProductImage, type ProductVariant, type StoreSettings } from './data'
import {
  categorySchema,
  categoryUpdateSchema,
  couponSchema,
  inventoryAdjustmentSchema,
  parseFields,
  productCreateSchema,
  productUpdateSchema,
  storeSettingsSchema,
  variantCreateSchema,
  variantUpdateSchema,
} from './catalog-validation'
import {
  addressSchema,
  contactSchema,
  orderDeliverySchema,
  profileSchema,
  type AddressFields,
  type CheckoutPaymentMethod,
  type ContactFields,
  type OrderDeliveryFields,
  type OrderPaymentStatus,
  type OrderStatus,
} from './commerce'

type Query = PromiseLike<{ data: unknown; error: { message: string; code?: string } | null }>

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

export type Profile = {
  id: string
  email: string | null
  full_name: string
  phone: string | null
  created_at: string
  updated_at: string
}

export type CartItemRow = {
  id: string
  cart_id: string
  user_id: string
  product_id: string
  variant_id: string | null
  quantity: number
  product?: Product | null
  variant?: ProductVariant | null
}

export type WishlistItemRow = {
  id: string
  wishlist_id: string
  user_id: string
  product_id: string
  created_at: string
  product?: Product | null
}

export type Address = {
  id: string
  user_id: string
  label: string
  recipient_name: string
  phone: string
  line1: string
  line2: string
  city: string
  state: string
  postal_code: string
  country: string
  is_default: boolean
  created_at: string
  updated_at: string
}

export type OrderItem = {
  id: string
  order_id: string
  product_id: string | null
  variant_id: string | null
  product_name_snapshot: string
  variant_name_snapshot: string | null
  product_sku_snapshot: string
  unit_price_paise: number
  quantity: number
  line_total_paise: number
}

export type OrderStatusHistoryRow = {
  id: string
  order_id: string
  from_status: OrderStatus | null
  to_status: OrderStatus
  changed_by: string | null
  note: string
  created_at: string
}

export type DeliveryAddressSnapshot = {
  label?: string
  line1: string
  line2?: string
  city: string
  state: string
  postal_code: string
  country?: string
}

export type Order = {
  id: string
  user_id: string
  order_number: string
  status: OrderStatus
  payment_method: CheckoutPaymentMethod
  payment_status: OrderPaymentStatus
  subtotal_paise: number
  discount_paise: number
  shipping_paise: number
  tax_paise: number
  total_paise: number
  coupon_code: string | null
  customer_name: string
  customer_email: string
  customer_phone: string
  delivery_address: DeliveryAddressSnapshot
  billing_address?: DeliveryAddressSnapshot | null
  tracking_number: string
  shipping_provider: string
  internal_notes?: string
  notes: string
  idempotency_key: string
  cancelled_at: string | null
  stock_restored_at: string | null
  created_at: string
  updated_at: string
  order_items?: OrderItem[]
  order_status_history?: OrderStatusHistoryRow[]
}

export type InventoryRow = {
  id: string
  product_id: string
  variant_id: string | null
  quantity_available: number
  low_stock_threshold: number
  updated_at: string
  product?: Pick<Product, 'id' | 'name' | 'sku' | 'slug' | 'is_active'> | null
  variant?: Pick<ProductVariant, 'id' | 'name' | 'sku' | 'is_active'> | null
}

export type InventoryLog = {
  id: string
  inventory_id: string
  product_id: string
  variant_id: string | null
  order_id: string | null
  actor_id: string | null
  change_quantity: number
  quantity_before: number
  quantity_after: number
  reason: string
  created_at: string
  product?: Pick<Product, 'name' | 'sku'> | null
  variant?: Pick<ProductVariant, 'name' | 'sku'> | null
}

export type AdminDashboardSummary = {
  total_orders: number
  today_orders: number
  pending_orders: number
  processing_orders: number
  shipped_orders: number
  delivered_orders: number
  cancelled_orders: number
  rejected_orders: number
  total_products: number
  active_products: number
  out_of_stock_products: number
  total_customers: number
  total_revenue_paise: number
  today_revenue_paise: number
  monthly_revenue_paise: number
  low_stock_count: number
}

export type CustomerSummaryRow = {
  id: string
  email: string | null
  full_name: string
  phone: string | null
  created_at: string
  total_orders: number
  total_spent_paise: number
  last_order_at: string | null
}

export type CouponRow = {
  id: string
  code: string
  description: string
  discount_type: 'percent' | 'fixed'
  discount_value: number
  min_order_paise: number
  max_discount_paise: number | null
  starts_at: string
  expires_at: string | null
  usage_limit: number | null
  per_customer_limit: number
  times_used: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export type ValidatedCoupon = {
  coupon_id: string
  code: string
  description: string
  discount_type: 'percent' | 'fixed'
  discount_value: number
  discount_paise: number
}

export type CouponRedemptionRow = {
  id: string
  coupon_id: string
  user_id: string
  order_id: string
  discount_paise: number
  created_at: string
  coupon?: { code: string } | null
  order?: { order_number: string; customer_name: string } | null
}

export type AdminAuditLog = {
  id: string
  actor_id: string | null
  action: string
  entity_type: string
  entity_id: string
  details: Record<string, unknown>
  created_at: string
}

export type ContactMessage = {
  id: string
  user_id: string | null
  name: string
  email: string
  subject: string
  message: string
  status: 'new' | 'in_progress' | 'resolved'
  created_at: string
}

export type ProductWrite = Pick<
  Product,
  'category_id' | 'name' | 'slug' | 'description' | 'price_paise' | 'compare_at_price_paise' | 'image_url' | 'is_active'
> & {
  is_featured?: boolean
  stock_quantity?: number
  short_description?: string
  brand?: string
  seo_title?: string
  seo_description?: string
  tags?: string[]
  weight_grams?: number | null
  dimensions_cm?: string
}

export type CategoryWrite = Pick<Category, 'name' | 'slug' | 'description' | 'image_url'> & {
  is_active?: boolean
  sort_order?: number
}

export const profiles = {
  get: (userId: string) =>
    readResult<Profile | null>(client().from('profiles').select('*').eq('id', userId).maybeSingle()),
  update: (userId: string, fields: { full_name: string; phone: string }) => {
    const parsed = parseFields(profileSchema, fields)
    return readResult<Profile>(
      client()
        .from('profiles')
        .update({ full_name: parsed.full_name, phone: parsed.phone || null })
        .eq('id', userId)
        .select('*')
        .single(),
    )
  },
  isAdmin: async (userId: string): Promise<boolean> => {
    const { data, error } = await client()
      .from('admin_roles')
      .select('role')
      .eq('user_id', userId)
      .maybeSingle()
    if (error) return false
    return Boolean(data)
  },
  ensureWorkspace: () =>
    readResult<{ cart_id: string; wishlist_id: string }>(client().rpc('ensure_customer_workspace')),
}

export const catalog = {
  listAllProductsAdmin: () =>
    readResult<Product[]>(
      client()
        .from('products')
        .select('*, product_images(*), product_variants(*)')
        .order('created_at', { ascending: false }),
    ),
  listAllCategoriesAdmin: () =>
    readResult<Category[]>(
      client()
        .from('categories')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('name', { ascending: true }),
    ),
  createProduct: (fields: ProductWrite & { sku: string }) =>
    readResult<Product>(
      client()
        .from('products')
        .insert(parseFields(productCreateSchema, fields))
        .select('*')
        .single(),
    ),
  updateProduct: (id: string, fields: Partial<ProductWrite & { sku: string }>) =>
    readResult<Product>(
      client()
        .from('products')
        .update(parseFields(productUpdateSchema, fields))
        .eq('id', id)
        .select('*')
        .single(),
    ),
  deleteProduct: (id: string) =>
    deleteOne(client().from('products').delete().eq('id', id).select('id')),
  createVariant: (fields: {
    product_id: string
    sku: string
    name: string
    option_values?: Record<string, string>
    price_paise: number
    compare_at_price_paise?: number | null
    stock_quantity?: number
    is_active?: boolean
  }) =>
    readResult<ProductVariant>(
      client()
        .from('product_variants')
        .insert(parseFields(variantCreateSchema, fields))
        .select('*')
        .single(),
    ),
  updateVariant: (
    id: string,
    fields: Partial<{
      sku: string
      name: string
      option_values: Record<string, string>
      price_paise: number
      compare_at_price_paise: number | null
      is_active: boolean
    }>,
  ) =>
    readResult<ProductVariant>(
      client()
        .from('product_variants')
        .update(parseFields(variantUpdateSchema, fields))
        .eq('id', id)
        .select('*')
        .single(),
    ),
  deleteVariant: (id: string) =>
    deleteOne(client().from('product_variants').delete().eq('id', id).select('id')),
  addProductImage: (fields: {
    product_id: string
    storage_path?: string | null
    image_url: string
    alt_text?: string
    sort_order?: number
    is_primary?: boolean
  }) =>
    readResult<ProductImage>(
      client()
        .from('product_images')
        .insert({
          product_id: fields.product_id,
          storage_path: fields.storage_path ?? null,
          image_url: fields.image_url,
          alt_text: fields.alt_text ?? '',
          sort_order: fields.sort_order ?? 0,
          is_primary: fields.is_primary ?? false,
        })
        .select('*')
        .single(),
    ),
  setPrimaryProductImage: async (productId: string, imageId: string, imageUrlValue: string) => {
    await readResult<unknown>(
      client().from('product_images').update({ is_primary: false }).eq('product_id', productId),
    )
    await readResult<unknown>(
      client().from('product_images').update({ is_primary: true }).eq('id', imageId).eq('product_id', productId),
    )
    return readResult<Product>(
      client().from('products').update({ image_url: imageUrlValue }).eq('id', productId).select('*').single(),
    )
  },
  deleteProductImage: (imageId: string) =>
    deleteOne(client().from('product_images').delete().eq('id', imageId).select('id')),
  createCategory: (fields: CategoryWrite) =>
    readResult<Category>(
      client()
        .from('categories')
        .insert(parseFields(categorySchema, fields))
        .select('*')
        .single(),
    ),
  updateCategory: (id: string, fields: Partial<CategoryWrite>) =>
    readResult<Category>(
      client()
        .from('categories')
        .update(parseFields(categoryUpdateSchema, fields))
        .eq('id', id)
        .select('*')
        .single(),
    ),
  deleteCategory: (id: string) =>
    deleteOne(client().from('categories').delete().eq('id', id).select('id')),
}

export const customerCart = {
  list: (userId: string) =>
    readResult<CartItemRow[]>(
      client()
        .from('cart_items')
        .select('*, product:products(*), variant:product_variants(*)')
        .eq('user_id', userId)
        .order('created_at', { ascending: true }),
    ),
  setQuantity: async (userId: string, cartId: string, productId: string, quantity: number, variantId: string | null = null) => {
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 99) {
      throw new Error('Quantity must be an integer between 1 and 99.')
    }
    let query = client()
      .from('cart_items')
      .select('id')
      .eq('cart_id', cartId)
      .eq('product_id', productId)
    query = variantId ? query.eq('variant_id', variantId) : query.is('variant_id', null)
    const { data: existing, error: findErr } = await query.maybeSingle()
    if (findErr) throw new Error(findErr.message)

    if (existing) {
      return readResult<CartItemRow>(
        client()
          .from('cart_items')
          .update({ quantity })
          .eq('id', existing.id)
          .eq('user_id', userId)
          .select('*')
          .single(),
      )
    }
    return readResult<CartItemRow>(
      client()
        .from('cart_items')
        .insert({ cart_id: cartId, user_id: userId, product_id: productId, variant_id: variantId, quantity })
        .select('*')
        .single(),
    )
  },
  remove: (userId: string, productId: string, variantId: string | null = null) => {
    let query = client().from('cart_items').delete().eq('user_id', userId).eq('product_id', productId)
    query = variantId ? query.eq('variant_id', variantId) : query.is('variant_id', null)
    return readResult<null>(query)
  },
  clear: (userId: string) =>
    readResult<null>(client().from('cart_items').delete().eq('user_id', userId)),
}

export const wishlist = {
  list: (userId: string) =>
    readResult<WishlistItemRow[]>(
      client()
        .from('wishlist_items')
        .select('*, product:products(*)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
    ),
  add: (userId: string, wishlistId: string, productId: string) =>
    readResult<WishlistItemRow>(
      client()
        .from('wishlist_items')
        .upsert({ wishlist_id: wishlistId, user_id: userId, product_id: productId }, { onConflict: 'wishlist_id,product_id' })
        .select('*')
        .single(),
    ),
  remove: (userId: string, productId: string) =>
    readResult<null>(client().from('wishlist_items').delete().eq('user_id', userId).eq('product_id', productId)),
}

export const addresses = {
  list: (userId: string) =>
    readResult<Address[]>(
      client().from('addresses').select('*').eq('user_id', userId).order('is_default', { ascending: false }).order('created_at'),
    ),
  create: (userId: string, fields: AddressFields) => {
    const parsed = parseFields(addressSchema, fields)
    return readResult<Address>(
      client()
        .from('addresses')
        .insert({ ...parsed, country: 'India', user_id: userId })
        .select('*')
        .single(),
    )
  },
  update: (userId: string, id: string, fields: AddressFields) => {
    const parsed = parseFields(addressSchema, fields)
    return readResult<Address>(
      client()
        .from('addresses')
        .update(parsed)
        .eq('user_id', userId)
        .eq('id', id)
        .select('*')
        .single(),
    )
  },
  setDefault: (userId: string, id: string) =>
    readResult<Address>(
      client()
        .from('addresses')
        .update({ is_default: true })
        .eq('user_id', userId)
        .eq('id', id)
        .select('*')
        .single(),
    ),
  remove: (userId: string, id: string) =>
    deleteOne(client().from('addresses').delete().eq('user_id', userId).eq('id', id).select('id')),
}

export const customerOrders = {
  list: (userId: string) =>
    readResult<Order[]>(
      client()
        .from('orders')
        .select('*, order_items(*)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
    ),
  detail: (userId: string, id: string) =>
    readResult<Order | null>(
      client()
        .from('orders')
        .select('*, order_items(*), order_status_history(*)')
        .eq('user_id', userId)
        .eq('id', id)
        .maybeSingle(),
    ),
  findByNumber: (userId: string, orderNumber: string) =>
    readResult<Order | null>(
      client()
        .from('orders')
        .select('*, order_items(*), order_status_history(*)')
        .eq('user_id', userId)
        .ilike('order_number', orderNumber.trim())
        .maybeSingle(),
    ),
  placeOrder: (params: {
    items: { product_id: string; variant_id?: string | null; quantity: number }[]
    delivery: OrderDeliveryFields
    idempotencyKey: string
    paymentMethod?: 'cod' | 'order_request'
    couponCode?: string | null
    billingAddress?: DeliveryAddressSnapshot | null
    clearCart?: boolean
  }) => {
    const parsed = parseFields(orderDeliverySchema, params.delivery)
    return readResult<Order>(
      client().rpc('place_order', {
        p_items: params.items.map(i => ({
          product_id: i.product_id,
          variant_id: i.variant_id || null,
          quantity: i.quantity,
        })),
        p_customer_name: parsed.customer_name,
        p_customer_email: parsed.customer_email,
        p_customer_phone: parsed.customer_phone,
        p_delivery_address: {
          line1: parsed.line1,
          line2: parsed.line2 || '',
          city: parsed.city,
          state: parsed.state,
          postal_code: parsed.postal_code,
          country: 'India',
        },
        p_idempotency_key: params.idempotencyKey,
        p_notes: parsed.notes || '',
        p_clear_cart: params.clearCart ?? true,
        p_payment_method: params.paymentMethod ?? 'cod',
        p_coupon_code: params.couponCode || null,
        p_billing_address: params.billingAddress || null,
      }),
    )
  },
  cancelOrder: (orderId: string, reason = 'Cancelled by customer') =>
    readResult<Order>(client().rpc('cancel_order', { p_order_id: orderId, p_reason: reason })),
}

export const couponsRepo = {
  validate: (code: string, subtotalPaise: number) =>
    readResult<ValidatedCoupon>(
      client().rpc('validate_coupon', { p_code: code.trim().toUpperCase(), p_subtotal_paise: subtotalPaise }),
    ),
  listAdmin: () =>
    readResult<CouponRow[]>(client().from('coupons').select('*').order('created_at', { ascending: false })),
  createAdmin: (fields: Omit<CouponRow, 'id' | 'times_used' | 'created_at' | 'updated_at'>) =>
    readResult<CouponRow>(
      client()
        .from('coupons')
        .insert(parseFields(couponSchema, fields))
        .select('*')
        .single(),
    ),
  updateAdmin: (id: string, fields: Omit<CouponRow, 'id' | 'times_used' | 'created_at' | 'updated_at'>) =>
    readResult<CouponRow>(
      client()
        .from('coupons')
        .update(parseFields(couponSchema, fields))
        .eq('id', id)
        .select('*')
        .single(),
    ),
  listRedemptionsAdmin: () =>
    readResult<CouponRedemptionRow[]>(
      client()
        .from('coupon_redemptions')
        .select('*, coupon:coupons(code), order:orders(order_number, customer_name)')
        .order('created_at', { ascending: false })
        .limit(100),
    ),
  toggleActive: (id: string, isActive: boolean) =>
    readResult<CouponRow>(
      client().from('coupons').update({ is_active: isActive }).eq('id', id).select('*').single(),
    ),
  deleteAdmin: (id: string) =>
    deleteOne(client().from('coupons').delete().eq('id', id).select('id')),
}

export const adminOrders = {
  listAll: () =>
    readResult<Order[]>(
      client()
        .from('orders')
        .select('*, order_items(*), order_status_history(*)')
        .order('created_at', { ascending: false }),
    ),
  updateStatus: (orderId: string, nextStatus: OrderStatus, note = '', paymentStatus?: OrderPaymentStatus) =>
    readResult<Order>(
      client().rpc('admin_update_order_status', {
        p_order_id: orderId,
        p_next_status: nextStatus,
        p_note: note,
        p_payment_status: paymentStatus ?? null,
      }),
    ),
  updateFulfillment: (orderId: string, trackingNumber: string, shippingProvider: string, internalNotes: string) =>
    readResult<Order>(
      client().rpc('admin_update_order_fulfillment', {
        p_order_id: orderId,
        p_tracking_number: trackingNumber,
        p_shipping_provider: shippingProvider,
        p_internal_notes: internalNotes,
      }),
    ),
  dashboardSummary: () => readResult<AdminDashboardSummary>(client().rpc('admin_dashboard_summary')),
}

export const customersRepo = {
  listSummaries: () => readResult<CustomerSummaryRow[]>(client().rpc('admin_customer_summaries')),
  listCustomerOrders: (userId: string) =>
    readResult<Order[]>(
      client()
        .from('orders')
        .select('*, order_items(*)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
    ),
}

export const settingsRepo = {
  get: () => readResult<StoreSettings>(client().from('store_settings').select('*').eq('id', true).single()),
  update: (
    fields: Omit<StoreSettings, 'id' | 'store_logo_url' | 'currency' | 'updated_at' | 'social_links' | 'policy_content'> & {
      social_links?: Record<string, string>
      policy_content?: Record<string, string>
    },
  ) => {
    const parsed = parseFields(storeSettingsSchema, fields)
    return readResult<StoreSettings>(
      client()
        .from('store_settings')
        .update({
          ...parsed,
          social_links: fields.social_links ?? {},
          policy_content: fields.policy_content ?? {},
        })
        .eq('id', true)
        .select('*')
        .single(),
    )
  },
}

export const auditRepo = {
  list: () =>
    readResult<AdminAuditLog[]>(
      client().from('admin_audit_logs').select('*').order('created_at', { ascending: false }).limit(100),
    ),
}

export const contactRepo = {
  submit: (fields: ContactFields, userId?: string | null) => {
    const parsed = parseFields(contactSchema, fields)
    return readResult<unknown>(
      client().from('contact_messages').insert({
        ...parsed,
        user_id: userId ?? null,
      }),
    )
  },
  listAdmin: () =>
    readResult<ContactMessage[]>(
      client().from('contact_messages').select('*').order('created_at', { ascending: false }),
    ),
  updateStatus: (id: string, status: ContactMessage['status']) =>
    readResult<ContactMessage>(
      client().from('contact_messages').update({ status }).eq('id', id).select('*').single(),
    ),
}

export const inventoryRepo = {
  listAll: () =>
    readResult<InventoryRow[]>(
      client()
        .from('inventory')
        .select('*, product:products(id, name, sku, slug, is_active), variant:product_variants(id, name, sku, is_active)')
        .order('quantity_available', { ascending: true }),
    ),
  listHistory: (productId?: string) => {
    let query = client()
      .from('inventory_history')
      .select('*, product:products(name, sku), variant:product_variants(name, sku)')
      .order('created_at', { ascending: false })
      .limit(100)
    if (productId) query = query.eq('product_id', productId)
    return readResult<InventoryLog[]>(query)
  },
  adjustStock: (params: {
    productId: string
    variantId?: string | null
    delta: number
    reason: string
    lowStockThreshold?: number
  }) => {
    const parsed = parseFields(inventoryAdjustmentSchema, {
      delta: params.delta,
      reason: params.reason,
      low_stock_threshold: params.lowStockThreshold,
    })
    return readResult<InventoryRow>(
      client().rpc('admin_adjust_inventory', {
        p_product_id: params.productId,
        p_variant_id: params.variantId ?? null,
        p_delta: parsed.delta,
        p_reason: parsed.reason,
        p_low_stock_threshold: parsed.low_stock_threshold ?? null,
      }),
    )
  },
}

export const newsletterRepo = {
  subscribe: async (email: string): Promise<'subscribed' | 'already_subscribed'> => {
    const trimmed = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      throw new Error('Enter a valid email address.')
    }
    const { error } = await client().from('newsletter_subscribers').insert({ email: trimmed })
    if (!error) return 'subscribed'
    if (error.code === '23505') return 'already_subscribed'
    throw new Error(error.message)
  },
}

export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'] as const
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024

export const storageRepo = {
  validateImageFile: (file: File) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type as typeof ALLOWED_IMAGE_MIME_TYPES[number])) {
      throw new Error('Only JPEG, PNG, WebP, and AVIF images are supported.')
    }
    if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
      throw new Error('Image size must be under 5 MB.')
    }
  },
  uploadProductImage: async (productId: string, file: File): Promise<{ storagePath: string; publicUrl: string }> => {
    storageRepo.validateImageFile(file)
    const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg'
    const safeBase =
      file.name
        .replace(/\.[^.]+$/, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 40) || 'image'
    const storagePath = `products/${productId}/${Date.now()}-${safeBase}.${ext}`
    const { error } = await client().storage.from('product-images').upload(storagePath, file, {
      cacheControl: '3600',
      contentType: file.type,
      upsert: false,
    })
    if (error) throw new Error(error.message)
    const { data } = client().storage.from('product-images').getPublicUrl(storagePath)
    return { storagePath, publicUrl: data.publicUrl }
  },
  uploadCategoryImage: async (slug: string, file: File): Promise<{ storagePath: string; publicUrl: string }> => {
    storageRepo.validateImageFile(file)
    const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg'
    const safeSlug = slug.replace(/[^a-z0-9-]/g, '') || 'category'
    const storagePath = `categories/${safeSlug}-${Date.now()}.${ext}`
    const { error } = await client().storage.from('product-images').upload(storagePath, file, {
      cacheControl: '3600',
      contentType: file.type,
      upsert: false,
    })
    if (error) throw new Error(error.message)
    const { data } = client().storage.from('product-images').getPublicUrl(storagePath)
    return { storagePath, publicUrl: data.publicUrl }
  },
  deleteStorageObject: async (storagePath: string) => {
    if (!storagePath) return
    const { error } = await client().storage.from('product-images').remove([storagePath])
    if (error) throw new Error(error.message)
  },
}
