// Pure calculations for order previews and transaction planning.
// These do not reserve stock or persist orders.
export type OrderProduct = {
  id: string; sku: string; name: string; price_paise: number
  stock_quantity: number; is_active: boolean
}
export type RequestedLine = { product_id: string; quantity: number }
export type PlannedLine = {
  product_id: string; product_name_snapshot: string; product_sku_snapshot: string
  unit_price_paise: number; quantity: number; line_total_paise: number
}
function nonnegativeInteger(value: number, label: string) {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error(`${label} must be a nonnegative safe integer.`)
  return value
}
export function planOrder(request: RequestedLine[], products: OrderProduct[]) {
  if (!request.length) throw new Error('The order must contain at least one item.')
  const catalogue = new Map(products.map(product => [product.id, product]))
  if (catalogue.size !== products.length) throw new Error('Duplicate product records.')
  const quantities = new Map<string, number>()
  for (const line of request) {
    if (!Number.isSafeInteger(line.quantity) || line.quantity < 1) throw new Error('Quantity must be a positive integer.')
    quantities.set(line.product_id, nonnegativeInteger((quantities.get(line.product_id) ?? 0) + line.quantity, 'Quantity'))
  }
  const items: PlannedLine[] = []
  const inventory: { product_id: string; change_quantity: number; remaining: number }[] = []
  let total = 0
  for (const [id, quantity] of quantities) {
    const product = catalogue.get(id)
    if (!product || !product.is_active) throw new Error('A requested product is unavailable.')
    const stock = nonnegativeInteger(product.stock_quantity, 'Stock')
    const price = nonnegativeInteger(product.price_paise, 'Price')
    if (quantity > stock) throw new Error(`Insufficient stock for ${product.name}.`)
    const lineTotal = nonnegativeInteger(price * quantity, 'Line total')
    total = nonnegativeInteger(total + lineTotal, 'Order total')
    items.push({ product_id: id, product_name_snapshot: product.name, product_sku_snapshot: product.sku,
      unit_price_paise: price, quantity, line_total_paise: lineTotal })
    inventory.push({ product_id: id, change_quantity: -quantity, remaining: stock - quantity })
  }
  return { items, inventory, subtotal_paise: total, total_paise: total }
}
