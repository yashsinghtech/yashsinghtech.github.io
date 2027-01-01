import { z } from 'zod'

const slug = z
  .string()
  .trim()
  .min(1, 'Slug is required.')
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens.')
const name = z.string().trim().min(2, 'Name must be at least 2 characters.').max(160)
const image = z.string().trim().min(1).max(2048).nullable()
const paise = z.number().int('Price must be an integer in paise.').nonnegative('Price cannot be negative.')

const productFields = z.object({
  category_id: z.uuid('Select a valid category.'),
  name,
  slug,
  description: z.string().trim().min(1, 'Description is required.').max(5000),
  short_description: z.string().trim().max(300).optional(),
  brand: z.string().trim().max(100).optional(),
  seo_title: z.string().trim().max(160).optional(),
  seo_description: z.string().trim().max(320).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).optional(),
  weight_grams: z.number().int().nonnegative().nullable().optional(),
  dimensions_cm: z.string().trim().max(80).optional(),
  price_paise: paise,
  compare_at_price_paise: paise.nullable(),
  image_url: image,
  is_active: z.boolean(),
  is_featured: z.boolean().optional(),
})

const priceCheck = (value: { price_paise?: number; compare_at_price_paise?: number | null }) =>
  value.price_paise === undefined ||
  value.compare_at_price_paise == null ||
  value.compare_at_price_paise >= value.price_paise

export const productCreateSchema = productFields
  .extend({
    sku: z.string().trim().min(1, 'SKU is required.').max(64),
    stock_quantity: z.number().int().nonnegative().optional(),
  })
  .refine(priceCheck, {
    message: 'The comparison price must be at least the selling price.',
    path: ['compare_at_price_paise'],
  })

export const productUpdateSchema = productFields
  .extend({ sku: z.string().trim().min(1).max(64) })
  .partial()
  .refine(priceCheck, {
    message: 'The comparison price must be at least the selling price.',
    path: ['compare_at_price_paise'],
  })

export const variantCreateSchema = z
  .object({
    product_id: z.uuid(),
    sku: z.string().trim().min(1, 'Variant SKU is required.').max(64),
    name: z.string().trim().min(1, 'Variant name is required.').max(120),
    option_values: z.record(z.string(), z.string()).default({}),
    price_paise: paise,
    compare_at_price_paise: paise.nullable().default(null),
    stock_quantity: z.number().int().nonnegative().default(0),
    is_active: z.boolean().default(true),
  })
  .refine(priceCheck, {
    message: 'The comparison price must be at least the selling price.',
    path: ['compare_at_price_paise'],
  })

export const variantUpdateSchema = z
  .object({
    sku: z.string().trim().min(1).max(64),
    name: z.string().trim().min(1).max(120),
    option_values: z.record(z.string(), z.string()),
    price_paise: paise,
    compare_at_price_paise: paise.nullable(),
    is_active: z.boolean(),
  })
  .partial()
  .refine(priceCheck, {
    message: 'The comparison price must be at least the selling price.',
    path: ['compare_at_price_paise'],
  })

export const categorySchema = z.object({
  name,
  slug,
  description: z.string().trim().max(2000),
  image_url: image,
  is_active: z.boolean().optional(),
  sort_order: z.number().int().optional(),
})

export const categoryUpdateSchema = categorySchema.partial()

export const inventoryAdjustmentSchema = z.object({
  delta: z.number().int('Adjustment must be a whole number.'),
  reason: z.string().trim().min(2, 'Enter a reason (at least 2 characters).').max(200),
  low_stock_threshold: z.number().int().nonnegative('Threshold cannot be negative.').optional(),
})

export const couponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9_-]{3,32}$/, 'Use 3–32 uppercase letters, numbers, hyphens, or underscores.'),
    description: z.string().trim().max(240),
    discount_type: z.enum(['percent', 'fixed']),
    discount_value: z.number().int().positive('Discount value must be greater than 0.'),
    min_order_paise: paise,
    max_discount_paise: paise.nullable(),
    expires_at: z.string().nullable().optional(),
    usage_limit: z.number().int().positive().nullable().optional(),
    per_customer_limit: z.number().int().positive(),
    is_active: z.boolean(),
  })
  .refine(v => v.discount_type !== 'percent' || v.discount_value <= 100, {
    message: 'Percentage discount cannot exceed 100%.',
    path: ['discount_value'],
  })

export const storeSettingsSchema = z.object({
  store_name: z.string().trim().min(2).max(80),
  store_email: z.email('Enter a valid store support email.'),
  business_phone: z.string().trim().max(20),
  shipping_fee_paise: paise,
  free_shipping_threshold_paise: paise,
  tax_rate_bps: z.number().int().min(0).max(5000),
  order_number_prefix: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{2,8}$/, 'Prefix must be 2–8 alphanumeric characters.'),
  cod_enabled: z.boolean(),
  order_request_enabled: z.boolean(),
})

export function parseFields<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value)
  if (!result.success) throw new Error(result.error.issues[0]?.message || 'Invalid fields.')
  return result.data
}
