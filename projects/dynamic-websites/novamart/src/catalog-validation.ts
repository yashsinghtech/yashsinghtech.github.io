import { z } from 'zod'

const slug = z.string().trim().min(1).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens.')
const name = z.string().trim().min(2).max(160)
const image = z.string().trim().min(1).max(2048).nullable()
const paise = z.number().int().nonnegative()
const productFields = z.object({
  category_id: z.uuid(), name, slug, description: z.string().trim().min(1).max(5000),
  price_paise: paise, compare_at_price_paise: paise.nullable(),
  image_url: image, is_active: z.boolean(),
})
const priceCheck = (value: { price_paise?: number; compare_at_price_paise?: number | null }) =>
  value.price_paise === undefined || value.compare_at_price_paise == null || value.compare_at_price_paise >= value.price_paise
export const productCreateSchema = productFields.extend({ sku: z.string().trim().min(1).max(64) })
  .refine(priceCheck, { message: 'The comparison price must be at least the selling price.', path: ['compare_at_price_paise'] })
export const productUpdateSchema = productFields.partial()
  .refine(priceCheck, { message: 'The comparison price must be at least the selling price.', path: ['compare_at_price_paise'] })
export const categorySchema = z.object({ name, slug, description: z.string().trim().max(2000), image_url: image })
export const categoryUpdateSchema = categorySchema.partial()
export function parseFields<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value)
  if (!result.success) throw new Error(result.error.issues[0]?.message || 'Invalid fields.')
  return result.data
}
