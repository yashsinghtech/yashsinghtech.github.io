import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  AlertTriangle,
  Archive,
  BarChart3,
  Box,
  Check,
  Download,
  FolderTree,
  ImagePlus,
  LayoutDashboard,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Settings,
  Star,
  Tag,
  Trash2,
  Upload,
  Users,
} from 'lucide-react'
import { OrderStatusBadge } from './AccountPages'
import { useCart } from './cart'
import { allowedNextStatuses, paymentMethodLabel, paymentStatusLabel, type OrderStatus } from './commerce'
import { defaultStoreSettings, imageUrl, money, type Category, type Product, type StoreSettings } from './data'
import {
  adminOrders,
  auditRepo,
  catalog,
  contactRepo,
  couponsRepo,
  customersRepo,
  inventoryRepo,
  settingsRepo,
  storageRepo,
  type AdminAuditLog,
  type AdminDashboardSummary,
  type ContactMessage,
  type CouponRedemptionRow,
  type CouponRow,
  type CustomerSummaryRow,
  type InventoryLog,
  type InventoryRow,
  type Order,
} from './repositories'
import { useSeo } from './seo'

type AdminTab =
  | 'overview'
  | 'orders'
  | 'products'
  | 'categories'
  | 'inventory'
  | 'customers'
  | 'coupons'
  | 'reports'
  | 'settings'

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function rupeesToPaise(value: string): number {
  const num = Number(value)
  if (!Number.isFinite(num) || num < 0) throw new Error('Enter a valid non-negative INR price.')
  return Math.round(num * 100)
}

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (v: string | number) => `"${String(v).replaceAll('"', '""')}"`
  const csv = [headers.map(escape).join(','), ...rows.map(r => r.map(escape).join(','))].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function AdminDashboard() {
  useSeo({
    title: 'Admin Dashboard',
    description: 'NOVAMART store operations, orders, inventory, customers, coupons, and reports.',
    path: '/admin',
    noindex: true,
  })

  const { notify } = useCart()
  const [tab, setTab] = useState<AdminTab>('overview')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null)
  const [productsList, setProductsList] = useState<Product[]>([])
  const [categoriesList, setCategoriesList] = useState<Category[]>([])
  const [ordersList, setOrdersList] = useState<Order[]>([])
  const [inventoryList, setInventoryList] = useState<InventoryRow[]>([])
  const [inventoryLogs, setInventoryLogs] = useState<InventoryLog[]>([])
  const [customersList, setCustomersList] = useState<CustomerSummaryRow[]>([])
  const [couponsList, setCouponsList] = useState<CouponRow[]>([])
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([])
  const [contactList, setContactList] = useState<ContactMessage[]>([])
  const [settings, setSettings] = useState<StoreSettings>(defaultStoreSettings)

  const loadAll = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [sum, prods, cats, ords, inv, logs, custs, coups, audits, contacts, cfg] = await Promise.all([
        adminOrders.dashboardSummary(),
        catalog.listAllProductsAdmin(),
        catalog.listAllCategoriesAdmin(),
        adminOrders.listAll(),
        inventoryRepo.listAll(),
        inventoryRepo.listHistory(),
        customersRepo.listSummaries().catch(() => [] as CustomerSummaryRow[]),
        couponsRepo.listAdmin().catch(() => [] as CouponRow[]),
        auditRepo.list().catch(() => [] as AdminAuditLog[]),
        contactRepo.listAdmin().catch(() => [] as ContactMessage[]),
        settingsRepo.get().catch(() => defaultStoreSettings),
      ])
      setSummary(sum)
      setProductsList(prods)
      setCategoriesList(cats)
      setOrdersList(ords)
      setInventoryList(inv)
      setInventoryLogs(logs)
      setCustomersList(custs)
      setCouponsList(coups)
      setAuditLogs(audits)
      setContactList(contacts)
      setSettings(cfg)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin dashboard.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  const revenueByStatus = useMemo(() => {
    const groups = new Map<string, { status: string; count: number; totalInr: number }>()
    for (const st of ['pending', 'confirmed', 'processing', 'packed', 'shipped', 'delivered', 'rejected', 'cancelled']) {
      groups.set(st, { status: st, count: 0, totalInr: 0 })
    }
    for (const order of ordersList) {
      const entry = groups.get(order.status)
      if (entry) {
        entry.count += 1
        entry.totalInr += Math.round(order.total_paise / 100)
      }
    }
    return [...groups.values()]
  }, [ordersList])

  const lowStockRows = useMemo(
    () => inventoryList.filter(row => row.quantity_available <= row.low_stock_threshold),
    [inventoryList],
  )

  return (
    <section className="section">
      <div className="section-heading">
        <div>
          <div className="eyebrow">ADMINISTRATION</div>
          <h2>{settings.store_name} Operations</h2>
        </div>
        <button className="secondary" type="button" onClick={loadAll} disabled={loading}>
          <RefreshCw size={16} /> Refresh data
        </button>
      </div>

      <nav className="admin-tabs" aria-label="Admin sections">
        {[
          { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={15} /> },
          { id: 'orders', label: `Orders (${ordersList.length})`, icon: <Package size={15} /> },
          { id: 'products', label: `Products (${productsList.length})`, icon: <Box size={15} /> },
          { id: 'categories', label: `Categories (${categoriesList.length})`, icon: <FolderTree size={15} /> },
          { id: 'inventory', label: `Inventory (${lowStockRows.length} low)`, icon: <AlertTriangle size={15} /> },
          { id: 'customers', label: `Customers (${customersList.length})`, icon: <Users size={15} /> },
          { id: 'coupons', label: `Coupons (${couponsList.length})`, icon: <Tag size={15} /> },
          { id: 'reports', label: 'Reports', icon: <BarChart3 size={15} /> },
          { id: 'settings', label: `Settings & Inbox (${contactList.filter(c => c.status === 'new').length})`, icon: <Settings size={15} /> },
        ].map(item => (
          <button
            key={item.id}
            type="button"
            className={tab === item.id ? 'admin-tab active' : 'admin-tab'}
            onClick={() => setTab(item.id as AdminTab)}
          >
            {item.icon} {item.label}
          </button>
        ))}
      </nav>

      {error && (
        <div className="form-banner error" role="alert">
          {error}
        </div>
      )}

      {loading && !summary ? (
        <div className="skeleton-grid">
          <i />
          <i />
          <i />
        </div>
      ) : (
        <>
          {tab === 'overview' && summary && (
            <div className="admin-stack">
              <div className="kpi-grid">
                <div className="kpi-card">
                  <span>Total revenue (valid orders)</span>
                  <strong>{money(summary.total_revenue_paise)}</strong>
                  <small>
                    Today: {money(summary.today_revenue_paise)} · Month: {money(summary.monthly_revenue_paise)}
                  </small>
                </div>
                <div className="kpi-card">
                  <span>Orders ({summary.today_orders} today)</span>
                  <strong>{summary.total_orders}</strong>
                  <small>
                    {summary.pending_orders} pending · {summary.processing_orders} processing · {summary.shipped_orders} in transit
                  </small>
                </div>
                <div className="kpi-card">
                  <span>Fulfilled / Closed</span>
                  <strong>{summary.delivered_orders} delivered</strong>
                  <small>
                    {summary.cancelled_orders} cancelled · {summary.rejected_orders} rejected
                  </small>
                </div>
                <div className="kpi-card">
                  <span>Catalogue &amp; Customers</span>
                  <strong>
                    {summary.active_products}/{summary.total_products} active
                  </strong>
                  <small>
                    {summary.total_customers} customers · {summary.out_of_stock_products} out of stock · {summary.low_stock_count} low stock
                  </small>
                </div>
              </div>

              <div className="checkout-layout">
                <div className="checkout-panel">
                  <h3>Order value by status (₹)</h3>
                  <div style={{ width: '100%', height: 250, marginTop: 12 }}>
                    <ResponsiveContainer>
                      <BarChart data={revenueByStatus}>
                        <XAxis dataKey="status" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="totalInr" name="Value (₹)" fill="#5b4ae8" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="checkout-panel">
                  <div className="panel-header-row">
                    <h3>Low &amp; out-of-stock alerts</h3>
                    <button className="text-button" type="button" onClick={() => setTab('inventory')}>
                      Manage stock
                    </button>
                  </div>
                  {lowStockRows.length === 0 ? (
                    <p className="muted-copy">All products and variants are above their low-stock thresholds.</p>
                  ) : (
                    <div className="admin-mini-list">
                      {lowStockRows.slice(0, 7).map(row => (
                        <div className="summary-line" key={row.id}>
                          <span>
                            {row.product?.name ?? 'Product'}
                            {row.variant ? ` (${row.variant.name})` : ''}
                          </span>
                          <strong className="danger-text">
                            {row.quantity_available === 0 ? 'OUT OF STOCK' : `${row.quantity_available} left (min ${row.low_stock_threshold})`}
                          </strong>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="checkout-layout">
                <div className="checkout-panel table-scroll">
                  <div className="panel-header-row">
                    <h3>Recent orders</h3>
                    <button className="text-button" type="button" onClick={() => setTab('orders')}>
                      Manage orders
                    </button>
                  </div>
                  {ordersList.length === 0 ? (
                    <p className="muted-copy">No orders have been recorded yet.</p>
                  ) : (
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Order #</th>
                          <th>Customer</th>
                          <th>Method</th>
                          <th>Status</th>
                          <th>Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {ordersList.slice(0, 6).map(order => (
                          <tr key={order.id}>
                            <td>
                              <strong>{order.order_number}</strong>
                            </td>
                            <td>{order.customer_name}</td>
                            <td>{paymentMethodLabel(order.payment_method)}</td>
                            <td>
                              <OrderStatusBadge status={order.status} />
                            </td>
                            <td>{money(order.total_paise)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                <div className="checkout-panel">
                  <h3>Recent admin activity</h3>
                  {auditLogs.length === 0 ? (
                    <p className="muted-copy">No admin audit events recorded yet.</p>
                  ) : (
                    <div className="timeline-list">
                      {auditLogs.slice(0, 6).map(log => (
                        <div className="timeline-item" key={log.id}>
                          <strong>{log.action.replaceAll('_', ' ')}</strong>
                          <small>
                            {log.entity_type} · {new Date(log.created_at).toLocaleString('en-IN')}
                          </small>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'orders' && (
            <OrdersManager
              orders={ordersList}
              onChanged={async msg => {
                notify(msg)
                await loadAll()
              }}
            />
          )}

          {tab === 'products' && (
            <ProductsManager
              products={productsList}
              categories={categoriesList}
              onChanged={async msg => {
                notify(msg)
                await loadAll()
              }}
            />
          )}

          {tab === 'categories' && (
            <CategoriesManager
              categories={categoriesList}
              onChanged={async msg => {
                notify(msg)
                await loadAll()
              }}
            />
          )}

          {tab === 'inventory' && (
            <InventoryManager
              rows={inventoryList}
              logs={inventoryLogs}
              onChanged={async msg => {
                notify(msg)
                await loadAll()
              }}
            />
          )}

          {tab === 'customers' && <CustomersManager customers={customersList} />}

          {tab === 'coupons' && (
            <CouponsManager
              coupons={couponsList}
              onChanged={async msg => {
                notify(msg)
                await loadAll()
              }}
            />
          )}

          {tab === 'reports' && (
            <ReportsManager
              orders={ordersList}
              products={productsList}
              categories={categoriesList}
              inventory={inventoryList}
              customers={customersList}
            />
          )}

          {tab === 'settings' && (
            <SettingsAndInboxManager
              settings={settings}
              messages={contactList}
              onChanged={async msg => {
                notify(msg)
                await loadAll()
              }}
            />
          )}
        </>
      )}
    </section>
  )
}

function ProductsManager({
  products,
  categories,
  onChanged,
}: {
  products: Product[]
  categories: Category[]
  onChanged: (msg: string) => Promise<void>
}) {
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<Product | null>(null)
  const [creating, setCreating] = useState(false)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [sku, setSku] = useState('')
  const [brand, setBrand] = useState('')
  const [shortDesc, setShortDesc] = useState('')
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '')
  const [description, setDescription] = useState('')
  const [priceInr, setPriceInr] = useState('')
  const [compareInr, setCompareInr] = useState('')
  const [initialStock, setInitialStock] = useState('10')
  const [imageUrlInput, setImageUrlInput] = useState('')
  const [seoTitle, setSeoTitle] = useState('')
  const [seoDesc, setSeoDesc] = useState('')
  const [tagsInput, setTagsInput] = useState('')
  const [weightGrams, setWeightGrams] = useState('')
  const [dimensionsCm, setDimensionsCm] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [isFeatured, setIsFeatured] = useState(false)

  const [varName, setVarName] = useState('')
  const [varSku, setVarSku] = useState('')
  const [varPriceInr, setVarPriceInr] = useState('')
  const [varStock, setVarStock] = useState('5')
  const [uploadingImage, setUploadingImage] = useState(false)

  const openCreate = () => {
    setEditing(null)
    setCreating(true)
    setFormError('')
    setName('')
    setSlug('')
    setSku('')
    setBrand('')
    setShortDesc('')
    setCategoryId(categories[0]?.id ?? '')
    setDescription('')
    setPriceInr('')
    setCompareInr('')
    setInitialStock('10')
    setImageUrlInput('')
    setSeoTitle('')
    setSeoDesc('')
    setTagsInput('')
    setWeightGrams('')
    setDimensionsCm('')
    setIsActive(true)
    setIsFeatured(false)
  }

  const openEdit = (p: Product) => {
    setCreating(false)
    setEditing(p)
    setFormError('')
    setName(p.name)
    setSlug(p.slug)
    setSku(p.sku ?? '')
    setBrand(p.brand ?? '')
    setShortDesc(p.short_description ?? '')
    setCategoryId(p.category_id)
    setDescription(p.description)
    setPriceInr(String(p.price_paise / 100))
    setCompareInr(p.compare_at_price_paise != null ? String(p.compare_at_price_paise / 100) : '')
    setInitialStock(String(p.stock_quantity))
    setImageUrlInput(p.image_url ?? '')
    setSeoTitle(p.seo_title ?? '')
    setSeoDesc(p.seo_description ?? '')
    setTagsInput((p.tags ?? []).join(', '))
    setWeightGrams(p.weight_grams != null ? String(p.weight_grams) : '')
    setDimensionsCm(p.dimensions_cm ?? '')
    setIsActive(p.is_active)
    setIsFeatured(Boolean(p.is_featured))
  }

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault()
    setFormError('')
    setSaving(true)
    try {
      const price_paise = rupeesToPaise(priceInr)
      const compare_at_price_paise = compareInr.trim() ? rupeesToPaise(compareInr) : null
      const tags = tagsInput
        .split(',')
        .map(t => t.trim())
        .filter(Boolean)
      const weight_grams = weightGrams.trim() ? Math.max(0, Math.floor(Number(weightGrams))) : null
      const payload = {
        category_id: categoryId,
        sku: sku.trim(),
        name: name.trim(),
        slug: (slug.trim() || slugify(name)).toLowerCase(),
        brand: brand.trim(),
        short_description: shortDesc.trim(),
        description: description.trim(),
        seo_title: seoTitle.trim(),
        seo_description: seoDesc.trim(),
        tags,
        weight_grams,
        dimensions_cm: dimensionsCm.trim(),
        price_paise,
        compare_at_price_paise,
        image_url: imageUrlInput.trim() || null,
        is_active: isActive,
        is_featured: isFeatured,
      }
      if (editing) {
        await catalog.updateProduct(editing.id, payload)
        setEditing(null)
        await onChanged('Product updated.')
      } else {
        const stock = Math.max(0, Math.floor(Number(initialStock) || 0))
        await catalog.createProduct({ ...payload, stock_quantity: stock })
        setCreating(false)
        await onChanged('Product created.')
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save product.')
    } finally {
      setSaving(false)
    }
  }

  const handleImageUpload = async (file: File | undefined) => {
    if (!file || !editing) return
    setFormError('')
    setUploadingImage(true)
    try {
      const uploaded = await storageRepo.uploadProductImage(editing.id, file)
      const isPrimary = !editing.image_url && !(editing.product_images?.length)
      await catalog.addProductImage({
        product_id: editing.id,
        storage_path: uploaded.storagePath,
        image_url: uploaded.publicUrl,
        alt_text: editing.name,
        sort_order: editing.product_images?.length ?? 0,
        is_primary: isPrimary,
      })
      if (isPrimary) {
        await catalog.updateProduct(editing.id, { image_url: uploaded.publicUrl })
      }
      await onChanged('Product image uploaded to Supabase Storage.')
      setEditing(null)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Image upload failed.')
    } finally {
      setUploadingImage(false)
    }
  }

  const handleAddVariant = async () => {
    if (!editing) return
    setFormError('')
    try {
      await catalog.createVariant({
        product_id: editing.id,
        sku: varSku.trim(),
        name: varName.trim(),
        price_paise: rupeesToPaise(varPriceInr || priceInr),
        stock_quantity: Math.max(0, Math.floor(Number(varStock) || 0)),
        is_active: true,
      })
      setVarName('')
      setVarSku('')
      setVarPriceInr('')
      await onChanged('Product variant added.')
      setEditing(null)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not add variant.')
    }
  }

  const filtered = products.filter(p => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      p.name.toLowerCase().includes(q) ||
      (p.sku ?? '').toLowerCase().includes(q) ||
      (p.brand ?? '').toLowerCase().includes(q) ||
      p.slug.toLowerCase().includes(q)
    )
  })

  return (
    <div className="admin-stack">
      <div className="panel-header-row">
        <input
          className="admin-search-input"
          placeholder="Search products by name, SKU, brand, or slug"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <button className="primary" type="button" onClick={openCreate}>
          <Plus size={16} /> New product
        </button>
      </div>

      {(creating || editing) && (
        <div className="checkout-panel">
          <div className="panel-header-row">
            <h3>{editing ? `Edit: ${editing.name}` : 'Create product'}</h3>
            <button
              className="secondary small"
              type="button"
              onClick={() => {
                setCreating(false)
                setEditing(null)
              }}
            >
              Close
            </button>
          </div>
          {formError && (
            <div className="form-banner error" role="alert">
              {formError}
            </div>
          )}
          <form className="checkout-form" onSubmit={handleSaveProduct}>
            <div className="form-three-col">
              <label>
                Product name
                <input
                  required
                  value={name}
                  onChange={e => {
                    setName(e.target.value)
                    if (!editing) setSlug(slugify(e.target.value))
                  }}
                />
              </label>
              <label>
                URL slug
                <input required value={slug} onChange={e => setSlug(e.target.value)} />
              </label>
              <label>
                Brand (optional)
                <input value={brand} placeholder="NOVAMART Studio" onChange={e => setBrand(e.target.value)} />
              </label>
            </div>
            <div className="form-three-col">
              <label>
                SKU
                <input required value={sku} onChange={e => setSku(e.target.value)} />
              </label>
              <label>
                Category
                <select value={categoryId} onChange={e => setCategoryId(e.target.value)} required>
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Primary image URL / filename
                <input value={imageUrlInput} placeholder="headphones.jpg or https://..." onChange={e => setImageUrlInput(e.target.value)} />
              </label>
            </div>
            <div className="form-three-col">
              <label>
                Selling price (₹)
                <input required type="number" step="0.01" min="0" value={priceInr} onChange={e => setPriceInr(e.target.value)} />
              </label>
              <label>
                Compare-at MRP (₹, optional)
                <input type="number" step="0.01" min="0" value={compareInr} onChange={e => setCompareInr(e.target.value)} />
              </label>
              {!editing && (
                <label>
                  Initial stock
                  <input type="number" min="0" value={initialStock} onChange={e => setInitialStock(e.target.value)} />
                </label>
              )}
            </div>
            <label>
              Short description (optional)
              <input value={shortDesc} placeholder="Concise summary for cards and SEO" onChange={e => setShortDesc(e.target.value)} />
            </label>
            <label>
              Full description
              <textarea rows={3} required value={description} onChange={e => setDescription(e.target.value)} />
            </label>
            <div className="form-three-col">
              <label>
                Tags (comma-separated)
                <input value={tagsInput} placeholder="audio, wireless, studio" onChange={e => setTagsInput(e.target.value)} />
              </label>
              <label>
                Weight (grams)
                <input type="number" min="0" value={weightGrams} onChange={e => setWeightGrams(e.target.value)} />
              </label>
              <label>
                Dimensions (cm)
                <input value={dimensionsCm} placeholder="20 × 15 × 8 cm" onChange={e => setDimensionsCm(e.target.value)} />
              </label>
            </div>
            <div className="form-two-col">
              <label>
                SEO title (optional)
                <input value={seoTitle} onChange={e => setSeoTitle(e.target.value)} />
              </label>
              <label>
                SEO description (optional)
                <input value={seoDesc} onChange={e => setSeoDesc(e.target.value)} />
              </label>
            </div>
            <div className="hero-actions">
              <label className="check-label">
                <input type="checkbox" checked={isActive} onChange={e => setIsActive(e.target.checked)} /> Published (visible in store)
              </label>
              <label className="check-label">
                <input type="checkbox" checked={isFeatured} onChange={e => setIsFeatured(e.target.checked)} /> Featured on homepage
              </label>
            </div>
            <button className="primary" type="submit" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save product changes' : 'Create product'}
            </button>
          </form>

          {editing && (
            <div className="admin-subpanels">
              <div className="admin-subpanel">
                <h4>
                  <ImagePlus size={16} /> Product images (Supabase Storage)
                </h4>
                <p className="muted-copy">Upload JPEG, PNG, WebP, or AVIF images up to 5 MB.</p>
                <label className="upload-btn secondary small">
                  <Upload size={15} /> {uploadingImage ? 'Uploading…' : 'Upload image file'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    hidden
                    disabled={uploadingImage}
                    onChange={e => void handleImageUpload(e.target.files?.[0])}
                  />
                </label>
                <div className="admin-image-grid">
                  {(editing.product_images ?? []).map(img => (
                    <div className="admin-image-tile" key={img.id}>
                      <img src={imageUrl(img.image_url)} alt={img.alt_text || editing.name} />
                      <div className="admin-image-actions">
                        <button
                          type="button"
                          className="text-button"
                          disabled={img.is_primary}
                          onClick={async () => {
                            await catalog.setPrimaryProductImage(editing.id, img.id, img.image_url)
                            await onChanged('Primary product image updated.')
                            setEditing(null)
                          }}
                        >
                          <Star size={13} /> {img.is_primary ? 'Primary' : 'Make primary'}
                        </button>
                        <button
                          type="button"
                          className="text-button danger-text"
                          onClick={async () => {
                            if (img.storage_path) {
                              await storageRepo.deleteStorageObject(img.storage_path).catch(() => {})
                            }
                            await catalog.deleteProductImage(img.id)
                            await onChanged('Image removed.')
                            setEditing(null)
                          }}
                        >
                          <Trash2 size={13} /> Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="admin-subpanel">
                <h4>Variants ({editing.product_variants?.length ?? 0})</h4>
                {(editing.product_variants ?? []).map(v => (
                  <div className="summary-line" key={v.id}>
                    <span>
                      <strong>{v.name}</strong> ({v.sku}) · {money(v.price_paise)} · Stock: {v.stock_quantity}
                    </span>
                    <div className="address-actions">
                      <button
                        type="button"
                        className="text-button"
                        onClick={async () => {
                          await catalog.updateVariant(v.id, { is_active: !v.is_active })
                          await onChanged(v.is_active ? 'Variant archived.' : 'Variant activated.')
                          setEditing(null)
                        }}
                      >
                        {v.is_active ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        className="text-button danger-text"
                        onClick={async () => {
                          await catalog.deleteVariant(v.id)
                          await onChanged('Variant deleted.')
                          setEditing(null)
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
                <div className="form-three-col" style={{ marginTop: 12 }}>
                  <input placeholder="Option name (e.g. UK 10)" value={varName} onChange={e => setVarName(e.target.value)} />
                  <input placeholder="Variant SKU" value={varSku} onChange={e => setVarSku(e.target.value)} />
                  <input type="number" step="0.01" placeholder="Price ₹" value={varPriceInr} onChange={e => setVarPriceInr(e.target.value)} />
                </div>
                <div className="hero-actions" style={{ marginTop: 10 }}>
                  <input style={{ width: 110 }} type="number" min="0" placeholder="Stock" value={varStock} onChange={e => setVarStock(e.target.value)} />
                  <button className="secondary small" type="button" onClick={handleAddVariant}>
                    <Plus size={14} /> Add variant
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="checkout-panel table-scroll">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>SKU</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(p => (
              <tr key={p.id}>
                <td>
                  <div className="table-product-cell">
                    {p.image_url && <img src={imageUrl(p.image_url)} alt="" />}
                    <div>
                      <strong>{p.name}</strong>
                      <small>{p.slug}</small>
                    </div>
                  </div>
                </td>
                <td>{p.sku ?? '—'}</td>
                <td>{money(p.price_paise)}</td>
                <td>{p.stock_quantity}</td>
                <td>
                  <span className={`pill ${p.is_active ? 'ok' : 'subtle'}`}>{p.is_active ? 'Published' : 'Archived'}</span>
                </td>
                <td>
                  <div className="address-actions">
                    <button className="text-button" type="button" onClick={() => openEdit(p)}>
                      <Pencil size={14} /> Edit
                    </button>
                    <button
                      className="text-button"
                      type="button"
                      onClick={async () => {
                        await catalog.updateProduct(p.id, { is_active: !p.is_active })
                        await onChanged(p.is_active ? 'Product archived.' : 'Product restored & published.')
                      }}
                    >
                      <Archive size={14} /> {p.is_active ? 'Archive' : 'Restore'}
                    </button>
                    <button
                      className="text-button danger-text"
                      type="button"
                      onClick={async () => {
                        if (!window.confirm(`Permanently delete "${p.name}"?`)) return
                        try {
                          await catalog.deleteProduct(p.id)
                          await onChanged('Product deleted.')
                        } catch (err) {
                          window.alert(err instanceof Error ? err.message : 'Unable to delete product; archive it instead.')
                        }
                      }}
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function CategoriesManager({
  categories,
  onChanged,
}: {
  categories: Category[]
  onChanged: (msg: string) => Promise<void>
}) {
  const [editing, setEditing] = useState<Category | null>(null)
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [description, setDescription] = useState('')
  const [image, setImage] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [sortOrder, setSortOrder] = useState('0')
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  const startEdit = (cat: Category) => {
    setEditing(cat)
    setName(cat.name)
    setSlug(cat.slug)
    setDescription(cat.description)
    setImage(cat.image_url ?? '')
    setIsActive(cat.is_active ?? true)
    setSortOrder(String(cat.sort_order ?? 0))
    setError('')
  }

  const resetForm = () => {
    setEditing(null)
    setName('')
    setSlug('')
    setDescription('')
    setImage('')
    setIsActive(true)
    setSortOrder('0')
    setError('')
  }

  const handleCatUpload = async (file: File | undefined) => {
    if (!file) return
    setUploading(true)
    setError('')
    try {
      const targetSlug = slug.trim() || slugify(name) || 'category'
      const uploaded = await storageRepo.uploadCategoryImage(targetSlug, file)
      setImage(uploaded.publicUrl)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Category image upload failed.')
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    try {
      const payload = {
        name: name.trim(),
        slug: (slug.trim() || slugify(name)).toLowerCase(),
        description: description.trim(),
        image_url: image.trim() || null,
        is_active: isActive,
        sort_order: Math.floor(Number(sortOrder) || 0),
      }
      if (editing) {
        await catalog.updateCategory(editing.id, payload)
        resetForm()
        await onChanged('Category updated.')
      } else {
        await catalog.createCategory(payload)
        resetForm()
        await onChanged('Category created.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save category.')
    }
  }

  return (
    <div className="checkout-layout">
      <div className="checkout-panel">
        <h3>{editing ? `Edit category: ${editing.name}` : 'Add category'}</h3>
        {error && (
          <div className="form-banner error" role="alert">
            {error}
          </div>
        )}
        <form className="checkout-form" onSubmit={handleSubmit}>
          <label>
            Category name
            <input
              required
              value={name}
              onChange={e => {
                setName(e.target.value)
                if (!editing) setSlug(slugify(e.target.value))
              }}
            />
          </label>
          <label>
            Slug
            <input required value={slug} onChange={e => setSlug(e.target.value)} />
          </label>
          <label>
            Description
            <textarea rows={2} value={description} onChange={e => setDescription(e.target.value)} />
          </label>
          <div className="form-two-col">
            <label>
              Image filename or URL
              <input value={image} placeholder="lamp.jpg or https://..." onChange={e => setImage(e.target.value)} />
            </label>
            <label>
              Sort order
              <input type="number" value={sortOrder} onChange={e => setSortOrder(e.target.value)} />
            </label>
          </div>
          <label className="upload-btn secondary small" style={{ justifySelf: 'start' }}>
            <Upload size={14} /> {uploading ? 'Uploading…' : 'Upload category image'}
            <input
              type="file"
              hidden
              accept="image/jpeg,image/png,image/webp,image/avif"
              disabled={uploading}
              onChange={e => void handleCatUpload(e.target.files?.[0])}
            />
          </label>
          <label className="check-label">
            <input type="checkbox" checked={isActive} onChange={e => setIsActive(e.target.checked)} /> Visible on storefront
          </label>
          <div className="hero-actions">
            <button className="primary" type="submit">
              {editing ? 'Update category' : 'Create category'}
            </button>
            {editing && (
              <button className="secondary" type="button" onClick={resetForm}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="checkout-panel table-scroll">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Category</th>
              <th>Visibility</th>
              <th>Order</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.map(c => (
              <tr key={c.id}>
                <td>
                  <strong>{c.name}</strong>
                  <small>{c.slug}</small>
                </td>
                <td>
                  <span className={`pill ${c.is_active !== false ? 'ok' : 'subtle'}`}>
                    {c.is_active !== false ? 'Visible' : 'Hidden'}
                  </span>
                </td>
                <td>{c.sort_order ?? 0}</td>
                <td>
                  <div className="address-actions">
                    <button className="text-button" type="button" onClick={() => startEdit(c)}>
                      <Pencil size={14} /> Edit
                    </button>
                    <button
                      className="text-button danger-text"
                      type="button"
                      onClick={async () => {
                        if (!window.confirm(`Delete category "${c.name}"?`)) return
                        try {
                          await catalog.deleteCategory(c.id)
                          await onChanged('Category deleted.')
                        } catch {
                          window.alert('Cannot delete a category that still has products. Hide it or reassign products first.')
                        }
                      }}
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function OrdersManager({
  orders,
  onChanged,
}: {
  orders: Order[]
  onChanged: (msg: string) => Promise<void>
}) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selected, setSelected] = useState<Order | null>(orders[0] ?? null)
  const [note, setNote] = useState('')
  const [tracking, setTracking] = useState('')
  const [carrier, setCarrier] = useState('')
  const [internalNotes, setInternalNotes] = useState('')
  const [updating, setUpdating] = useState(false)
  const [error, setError] = useState('')

  const filtered = orders.filter(o => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      o.order_number.toLowerCase().includes(q) ||
      o.customer_name.toLowerCase().includes(q) ||
      o.customer_email.toLowerCase().includes(q) ||
      o.customer_phone.includes(q)
    )
  })
  const activeOrder = orders.find(o => o.id === selected?.id) ?? filtered[0] ?? null

  useEffect(() => {
    if (!activeOrder) return
    setTracking(activeOrder.tracking_number || '')
    setCarrier(activeOrder.shipping_provider || '')
    setInternalNotes(activeOrder.internal_notes || '')
  }, [activeOrder?.id])

  const updateOrderStatus = async (nextStatus: OrderStatus, paymentStatus?: Order['payment_status']) => {
    if (!activeOrder) return
    setUpdating(true)
    setError('')
    try {
      await adminOrders.updateStatus(activeOrder.id, nextStatus, note, paymentStatus)
      setNote('')
      await onChanged(`Order ${activeOrder.order_number} updated to ${nextStatus.replaceAll('_', ' ')}.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update order status.')
    } finally {
      setUpdating(false)
    }
  }

  const saveFulfillment = async (e: FormEvent) => {
    e.preventDefault()
    if (!activeOrder) return
    setUpdating(true)
    setError('')
    try {
      await adminOrders.updateFulfillment(activeOrder.id, tracking, carrier, internalNotes)
      await onChanged(`Fulfillment details saved for ${activeOrder.order_number}.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save fulfillment details.')
    } finally {
      setUpdating(false)
    }
  }

  return (
    <div className="admin-stack">
      <div className="panel-header-row">
        <input
          className="admin-search-input"
          placeholder="Search order #, customer, phone, or email"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <div className="hero-actions">
          {['all', 'pending', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'rejected', 'cancelled'].map(st => (
            <button
              key={st}
              type="button"
              className={statusFilter === st ? 'primary small' : 'secondary small'}
              onClick={() => setStatusFilter(st)}
            >
              {st.replaceAll('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      <div className="checkout-layout">
        <div className="checkout-panel table-scroll">
          {filtered.length === 0 ? (
            <p className="muted-copy">No orders match the current filter.</p>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Method</th>
                  <th>Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(order => (
                  <tr
                    key={order.id}
                    className={activeOrder?.id === order.id ? 'selected-row' : ''}
                    onClick={() => setSelected(order)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td>
                      <strong>{order.order_number}</strong>
                      <small>{new Date(order.created_at).toLocaleDateString('en-IN')}</small>
                    </td>
                    <td>
                      {order.customer_name}
                      <small>{order.customer_phone}</small>
                    </td>
                    <td>{paymentMethodLabel(order.payment_method)}</td>
                    <td>{money(order.total_paise)}</td>
                    <td>
                      <OrderStatusBadge status={order.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="checkout-panel">
          {!activeOrder ? (
            <p className="muted-copy">Select an order to inspect details and manage fulfillment.</p>
          ) : (
            <div className="admin-stack">
              <div className="panel-header-row">
                <div>
                  <div className="eyebrow">ORDER #{activeOrder.order_number}</div>
                  <h3>{money(activeOrder.total_paise)}</h3>
                </div>
                <OrderStatusBadge status={activeOrder.status} />
              </div>

              {error && (
                <div className="form-banner error" role="alert">
                  {error}
                </div>
              )}

              <div>
                <strong>Customer &amp; Addresses</strong>
                <p>
                  {activeOrder.customer_name} ({activeOrder.customer_email}) · {activeOrder.customer_phone}
                  <br />
                  Shipping: {activeOrder.delivery_address.line1}, {activeOrder.delivery_address.city},{' '}
                  {activeOrder.delivery_address.state} — {activeOrder.delivery_address.postal_code}
                </p>
                {activeOrder.notes && <p className="muted-copy">Customer note: {activeOrder.notes}</p>}
                <p className="checkout-notice">
                  Method: <strong>{paymentMethodLabel(activeOrder.payment_method)}</strong> ·{' '}
                  {paymentStatusLabel(activeOrder.payment_status)}
                </p>
              </div>

              <div>
                <strong>Items &amp; Breakdown</strong>
                {(activeOrder.order_items ?? []).map(item => (
                  <div className="summary-line" key={item.id}>
                    <span>
                      {item.product_name_snapshot}
                      {item.variant_name_snapshot ? ` (${item.variant_name_snapshot})` : ''} × {item.quantity}
                    </span>
                    <strong>{money(item.line_total_paise)}</strong>
                  </div>
                ))}
                <div className="summary-line">
                  <span>Subtotal / Shipping / Discount</span>
                  <span>
                    {money(activeOrder.subtotal_paise)} / {money(activeOrder.shipping_paise)} / -{money(activeOrder.discount_paise)}
                  </span>
                </div>
              </div>

              <div>
                <strong>Update order status</strong>
                <input
                  style={{ width: '100%', marginTop: 8, marginBottom: 10 }}
                  className="admin-search-input"
                  placeholder="Optional status or rejection reason"
                  value={note}
                  onChange={e => setNote(e.target.value)}
                />
                <div className="hero-actions">
                  {allowedNextStatuses(activeOrder.status).map(next => {
                    const label =
                      next === 'confirmed'
                        ? 'Accept order'
                        : next === 'rejected'
                          ? 'Reject order'
                          : next === 'delivered'
                            ? 'Mark delivered'
                            : `Mark ${next.replaceAll('_', ' ')}`
                    return (
                      <button
                        key={next}
                        type="button"
                        className={next === 'cancelled' || next === 'rejected' ? 'secondary danger-btn small' : 'primary small'}
                        disabled={updating}
                        onClick={() => updateOrderStatus(next)}
                      >
                        {label}
                      </button>
                    )
                  })}
                  {activeOrder.payment_method === 'cod' &&
                    activeOrder.payment_status === 'cod_pending' &&
                    !['cancelled', 'rejected'].includes(activeOrder.status) && (
                      <button
                        type="button"
                        className="secondary small"
                        disabled={updating}
                        onClick={() => updateOrderStatus(activeOrder.status, 'cod_collected')}
                      >
                        <Check size={14} /> Mark COD cash collected
                      </button>
                    )}
                </div>
              </div>

              <form className="checkout-form" onSubmit={saveFulfillment}>
                <strong>Shipping tracking &amp; internal notes</strong>
                <div className="form-two-col">
                  <label>
                    Carrier / Provider
                    <input value={carrier} placeholder="India Post / Delhivery" onChange={e => setCarrier(e.target.value)} />
                  </label>
                  <label>
                    Tracking number
                    <input value={tracking} placeholder="TRK..." onChange={e => setTracking(e.target.value)} />
                  </label>
                </div>
                <label>
                  Internal admin notes
                  <textarea rows={2} value={internalNotes} onChange={e => setInternalNotes(e.target.value)} />
                </label>
                <button className="secondary small" type="submit" disabled={updating}>
                  Save tracking &amp; notes
                </button>
              </form>

              <div>
                <strong>Status history</strong>
                <div className="timeline-list">
                  {(activeOrder.order_status_history ?? []).map(h => (
                    <div className="timeline-item" key={h.id}>
                      <strong>{h.to_status.replaceAll('_', ' ')}</strong>
                      <small>{new Date(h.created_at).toLocaleString('en-IN')}</small>
                      {h.note && <p>{h.note}</p>}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function InventoryManager({
  rows,
  logs,
  onChanged,
}: {
  rows: InventoryRow[]
  logs: InventoryLog[]
  onChanged: (msg: string) => Promise<void>
}) {
  const [search, setSearch] = useState('')
  const [filterMode, setFilterMode] = useState<'all' | 'low' | 'out'>('all')
  const [selected, setSelected] = useState<InventoryRow | null>(rows[0] ?? null)
  const [delta, setDelta] = useState('5')
  const [threshold, setThreshold] = useState('5')
  const [reason, setReason] = useState('Restock adjustment')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const filtered = rows.filter(r => {
    if (filterMode === 'low' && r.quantity_available > r.low_stock_threshold) return false
    if (filterMode === 'out' && r.quantity_available !== 0) return false
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      (r.product?.name ?? '').toLowerCase().includes(q) ||
      (r.product?.sku ?? '').toLowerCase().includes(q) ||
      (r.variant?.sku ?? '').toLowerCase().includes(q)
    )
  })
  const target = rows.find(r => r.id === selected?.id) ?? filtered[0] ?? null

  const applyAdjustment = async (e: FormEvent) => {
    e.preventDefault()
    if (!target) return
    setError('')
    setSaving(true)
    try {
      await inventoryRepo.adjustStock({
        productId: target.product_id,
        variantId: target.variant_id,
        delta: Math.trunc(Number(delta) || 0),
        reason,
        lowStockThreshold: Math.max(0, Math.trunc(Number(threshold) || 0)),
      })
      await onChanged('Inventory updated.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Inventory adjustment failed.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="admin-stack">
      <div className="panel-header-row">
        <input
          className="admin-search-input"
          placeholder="Lookup by product name or SKU"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <div className="hero-actions">
          <button type="button" className={filterMode === 'all' ? 'primary small' : 'secondary small'} onClick={() => setFilterMode('all')}>
            All ({rows.length})
          </button>
          <button type="button" className={filterMode === 'low' ? 'primary small' : 'secondary small'} onClick={() => setFilterMode('low')}>
            Low stock
          </button>
          <button type="button" className={filterMode === 'out' ? 'primary small' : 'secondary small'} onClick={() => setFilterMode('out')}>
            Out of stock
          </button>
        </div>
      </div>

      <div className="checkout-layout">
        <div className="checkout-panel table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>SKU</th>
                <th>Available</th>
                <th>Threshold</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(row => {
                const isLow = row.quantity_available <= row.low_stock_threshold
                return (
                  <tr
                    key={row.id}
                    className={target?.id === row.id ? 'selected-row' : ''}
                    style={{ cursor: 'pointer' }}
                    onClick={() => {
                      setSelected(row)
                      setThreshold(String(row.low_stock_threshold))
                      setError('')
                    }}
                  >
                    <td>
                      <strong>{row.product?.name ?? 'Product'}</strong>
                      {row.variant && <small>{row.variant.name}</small>}
                    </td>
                    <td>{row.variant?.sku ?? row.product?.sku ?? '—'}</td>
                    <td>
                      <span className={`pill ${row.quantity_available === 0 ? 'danger' : isLow ? 'subtle' : 'ok'}`}>
                        {row.quantity_available}
                      </span>
                    </td>
                    <td>{row.low_stock_threshold}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="checkout-panel">
          {!target ? (
            <p className="muted-copy">Select a product or variant to adjust stock.</p>
          ) : (
            <form className="checkout-form" onSubmit={applyAdjustment}>
              <h3>Adjust stock: {target.product?.name}</h3>
              {target.variant && <p className="muted-copy">Variant: {target.variant.name}</p>}
              <p className="muted-copy">Current available: {target.quantity_available}</p>
              {error && (
                <div className="form-banner error" role="alert">
                  {error}
                </div>
              )}
              <div className="form-two-col">
                <label>
                  Stock change (+ / -)
                  <input type="number" required value={delta} onChange={e => setDelta(e.target.value)} />
                </label>
                <label>
                  Low-stock threshold
                  <input type="number" min="0" value={threshold} onChange={e => setThreshold(e.target.value)} />
                </label>
              </div>
              <label>
                Audit reason
                <input required value={reason} onChange={e => setReason(e.target.value)} />
              </label>
              <button className="primary" type="submit" disabled={saving}>
                {saving ? 'Updating…' : 'Record stock adjustment'}
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="checkout-panel table-scroll">
        <h3>Recent inventory history</h3>
        {logs.length === 0 ? (
          <p className="muted-copy">No inventory adjustments or order deductions recorded yet.</p>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Change</th>
                <th>Before → After</th>
                <th>Reason</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(log => (
                <tr key={log.id}>
                  <td>
                    {log.product?.name ?? log.product_id}
                    {log.variant ? ` (${log.variant.name})` : ''}
                  </td>
                  <td>
                    <strong className={log.change_quantity < 0 ? 'danger-text' : 'ok-text'}>
                      {log.change_quantity > 0 ? `+${log.change_quantity}` : log.change_quantity}
                    </strong>
                  </td>
                  <td>
                    {log.quantity_before} → {log.quantity_after}
                  </td>
                  <td>{log.reason}</td>
                  <td>{new Date(log.created_at).toLocaleString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

function CustomersManager({ customers }: { customers: CustomerSummaryRow[] }) {
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<CustomerSummaryRow | null>(null)
  const [custOrders, setCustOrders] = useState<Order[]>([])
  const [loadingOrders, setLoadingOrders] = useState(false)

  const inspectCustomer = async (c: CustomerSummaryRow) => {
    setSelected(c)
    setLoadingOrders(true)
    try {
      const list = await customersRepo.listCustomerOrders(c.id)
      setCustOrders(list)
    } finally {
      setLoadingOrders(false)
    }
  }

  const filtered = customers.filter(c => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      (c.full_name || '').toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      (c.phone || '').includes(q)
    )
  })

  return (
    <div className="checkout-layout">
      <div className="checkout-panel table-scroll">
        <div className="panel-header-row">
          <h3>Registered customers ({filtered.length})</h3>
          <input
            className="admin-search-input"
            placeholder="Search name, email, or phone"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Orders</th>
              <th>Total spent</th>
              <th>Joined</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(c => (
              <tr
                key={c.id}
                className={selected?.id === c.id ? 'selected-row' : ''}
                style={{ cursor: 'pointer' }}
                onClick={() => void inspectCustomer(c)}
              >
                <td>
                  <strong>{c.full_name || 'Customer'}</strong>
                  <small>{c.email}</small>
                </td>
                <td>{c.total_orders}</td>
                <td>{money(c.total_spent_paise)}</td>
                <td>{new Date(c.created_at).toLocaleDateString('en-IN')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="checkout-panel">
        {!selected ? (
          <p className="muted-copy">Select a customer to view their profile and order history.</p>
        ) : (
          <div className="admin-stack">
            <div>
              <div className="eyebrow">CUSTOMER DETAILS</div>
              <h3>{selected.full_name || 'Unnamed customer'}</h3>
              <p>
                {selected.email}
                {selected.phone ? ` · ${selected.phone}` : ''}
              </p>
              <small>
                Registered {new Date(selected.created_at).toLocaleString('en-IN')} · {selected.total_orders} orders ·{' '}
                {money(selected.total_spent_paise)} lifetime order total
              </small>
            </div>
            <div>
              <strong>Order history</strong>
              {loadingOrders ? (
                <p className="muted-copy">Loading orders…</p>
              ) : custOrders.length === 0 ? (
                <p className="muted-copy">No orders placed yet.</p>
              ) : (
                custOrders.map(o => (
                  <div className="summary-line" key={o.id}>
                    <span>
                      <strong>{o.order_number}</strong> · {o.status.replaceAll('_', ' ')}
                      <small>{new Date(o.created_at).toLocaleDateString('en-IN')}</small>
                    </span>
                    <strong>{money(o.total_paise)}</strong>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function CouponsManager({
  coupons,
  onChanged,
}: {
  coupons: CouponRow[]
  onChanged: (msg: string) => Promise<void>
}) {
  const [editing, setEditing] = useState<CouponRow | null>(null)
  const [redemptions, setRedemptions] = useState<CouponRedemptionRow[]>([])
  const [loadingRedemptions, setLoadingRedemptions] = useState(true)
  const [code, setCode] = useState('')
  const [description, setDescription] = useState('')
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>('percent')
  const [discountVal, setDiscountVal] = useState('10')
  const [minOrderInr, setMinOrderInr] = useState('500')
  const [maxDiscountInr, setMaxDiscountInr] = useState('')
  const [perCustomerLimit, setPerCustomerLimit] = useState('1')
  const [usageLimit, setUsageLimit] = useState('')
  const [expiresAt, setExpiresAt] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [error, setError] = useState('')

  const loadRedemptions = useCallback(async () => {
    setLoadingRedemptions(true)
    try {
      setRedemptions(await couponsRepo.listRedemptionsAdmin())
    } catch {
      setRedemptions([])
    } finally {
      setLoadingRedemptions(false)
    }
  }, [])

  useEffect(() => {
    void loadRedemptions()
  }, [loadRedemptions, coupons])

  const resetForm = () => {
    setEditing(null)
    setCode('')
    setDescription('')
    setDiscountType('percent')
    setDiscountVal('10')
    setMinOrderInr('500')
    setMaxDiscountInr('')
    setPerCustomerLimit('1')
    setUsageLimit('')
    setExpiresAt('')
    setIsActive(true)
    setError('')
  }

  const startEdit = (coupon: CouponRow) => {
    setEditing(coupon)
    setCode(coupon.code)
    setDescription(coupon.description)
    setDiscountType(coupon.discount_type)
    setDiscountVal(
      coupon.discount_type === 'percent' ? String(coupon.discount_value) : String(coupon.discount_value / 100),
    )
    setMinOrderInr(String(coupon.min_order_paise / 100))
    setMaxDiscountInr(coupon.max_discount_paise ? String(coupon.max_discount_paise / 100) : '')
    setPerCustomerLimit(String(coupon.per_customer_limit))
    setUsageLimit(coupon.usage_limit ? String(coupon.usage_limit) : '')
    setExpiresAt(coupon.expires_at ? coupon.expires_at.slice(0, 10) : '')
    setIsActive(coupon.is_active)
    setError('')
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    try {
      const valueInt =
        discountType === 'percent' ? Math.trunc(Number(discountVal)) : rupeesToPaise(discountVal)
      const payload = {
        code: code.trim().toUpperCase(),
        description: description.trim(),
        discount_type: discountType,
        discount_value: valueInt,
        min_order_paise: rupeesToPaise(minOrderInr || '0'),
        max_discount_paise: maxDiscountInr.trim() ? rupeesToPaise(maxDiscountInr) : null,
        starts_at: editing?.starts_at ?? new Date().toISOString(),
        expires_at: expiresAt ? new Date(`${expiresAt}T23:59:59Z`).toISOString() : null,
        usage_limit: usageLimit.trim() ? Math.max(1, Math.trunc(Number(usageLimit))) : null,
        per_customer_limit: Math.max(1, Math.trunc(Number(perCustomerLimit) || 1)),
        is_active: isActive,
      }
      if (editing) {
        await couponsRepo.updateAdmin(editing.id, payload)
        resetForm()
        await onChanged('Coupon updated.')
      } else {
        await couponsRepo.createAdmin(payload)
        resetForm()
        await onChanged('Coupon created.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save coupon.')
    }
  }

  return (
    <div className="admin-stack">
      <div className="checkout-layout">
        <div className="checkout-panel">
          <h3>{editing ? `Edit coupon: ${editing.code}` : 'Create coupon'}</h3>
          {error && (
            <div className="form-banner error" role="alert">
              {error}
            </div>
          )}
          <form className="checkout-form" onSubmit={handleSubmit}>
            <div className="form-two-col">
              <label>
                Coupon code
                <input required value={code} placeholder="SAVE10" onChange={e => setCode(e.target.value.toUpperCase())} />
              </label>
              <label>
                Type
                <select value={discountType} onChange={e => setDiscountType(e.target.value as 'percent' | 'fixed')}>
                  <option value="percent">Percentage (%)</option>
                  <option value="fixed">Fixed amount (₹)</option>
                </select>
              </label>
            </div>
            <div className="form-three-col">
              <label>
                {discountType === 'percent' ? 'Percent (1–100)' : 'Discount (₹)'}
                <input required type="number" min="1" value={discountVal} onChange={e => setDiscountVal(e.target.value)} />
              </label>
              <label>
                Min subtotal (₹)
                <input type="number" min="0" value={minOrderInr} onChange={e => setMinOrderInr(e.target.value)} />
              </label>
              <label>
                Max discount (₹, optional)
                <input type="number" min="0" value={maxDiscountInr} onChange={e => setMaxDiscountInr(e.target.value)} />
              </label>
            </div>
            <div className="form-three-col">
              <label>
                Per-customer limit
                <input type="number" min="1" value={perCustomerLimit} onChange={e => setPerCustomerLimit(e.target.value)} />
              </label>
              <label>
                Total limit (optional)
                <input type="number" min="1" value={usageLimit} onChange={e => setUsageLimit(e.target.value)} />
              </label>
              <label>
                Expiry date (optional)
                <input type="date" value={expiresAt} onChange={e => setExpiresAt(e.target.value)} />
              </label>
            </div>
            <label>
              Description
              <input value={description} placeholder="10% off orders above ₹500" onChange={e => setDescription(e.target.value)} />
            </label>
            <label className="check-label">
              <input type="checkbox" checked={isActive} onChange={e => setIsActive(e.target.checked)} /> Active on storefront
            </label>
            <div className="hero-actions">
              <button className="primary" type="submit">
                {editing ? 'Update coupon' : 'Create coupon'}
              </button>
              {editing && (
                <button className="secondary" type="button" onClick={resetForm}>
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="checkout-panel table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Rule</th>
                <th>Used</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {coupons.map(c => (
                <tr key={c.id}>
                  <td>
                    <strong>{c.code}</strong>
                    <small>{c.description}</small>
                  </td>
                  <td>
                    {c.discount_type === 'percent' ? `${c.discount_value}%` : money(c.discount_value)}
                    <small>Min {money(c.min_order_paise)}</small>
                  </td>
                  <td>
                    {c.times_used}
                    {c.usage_limit ? ` / ${c.usage_limit}` : ''}
                  </td>
                  <td>
                    <span className={`pill ${c.is_active ? 'ok' : 'subtle'}`}>{c.is_active ? 'Active' : 'Inactive'}</span>
                  </td>
                  <td>
                    <div className="address-actions">
                      <button type="button" className="text-button" onClick={() => startEdit(c)}>
                        <Pencil size={14} /> Edit
                      </button>
                      <button
                        type="button"
                        className="text-button"
                        onClick={async () => {
                          await couponsRepo.toggleActive(c.id, !c.is_active)
                          await onChanged(c.is_active ? 'Coupon disabled.' : 'Coupon activated.')
                        }}
                      >
                        {c.is_active ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        className="text-button danger-text"
                        onClick={async () => {
                          if (!window.confirm(`Delete coupon "${c.code}"?`)) return
                          await couponsRepo.deleteAdmin(c.id)
                          if (editing?.id === c.id) resetForm()
                          await onChanged('Coupon deleted.')
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="checkout-panel table-scroll">
        <h3>Coupon redemption history ({redemptions.length})</h3>
        {loadingRedemptions ? (
          <p className="muted-copy">Loading redemptions…</p>
        ) : redemptions.length === 0 ? (
          <p className="muted-copy">No coupons have been redeemed on orders yet.</p>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Coupon</th>
                <th>Order</th>
                <th>Customer</th>
                <th>Discount applied</th>
                <th>Redeemed at</th>
              </tr>
            </thead>
            <tbody>
              {redemptions.map(r => (
                <tr key={r.id}>
                  <td>
                    <strong>{r.coupon?.code ?? r.coupon_id}</strong>
                  </td>
                  <td>{r.order?.order_number ?? r.order_id}</td>
                  <td>{r.order?.customer_name ?? r.user_id.slice(0, 8)}</td>
                  <td>{money(r.discount_paise)}</td>
                  <td>{new Date(r.created_at).toLocaleString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

function ReportsManager({
  orders,
  products,
  categories,
  inventory,
  customers,
}: {
  orders: Order[]
  products: Product[]
  categories: Category[]
  inventory: InventoryRow[]
  customers: CustomerSummaryRow[]
}) {
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  const filteredOrders = useMemo(
    () =>
      orders.filter(o => {
        const d = o.created_at.slice(0, 10)
        if (fromDate && d < fromDate) return false
        if (toDate && d > toDate) return false
        return true
      }),
    [orders, fromDate, toDate],
  )

  const validOrders = filteredOrders.filter(o => o.status !== 'cancelled' && o.status !== 'rejected')
  const totalSales = validOrders.reduce((sum, o) => sum + o.total_paise, 0)
  const totalDiscounts = validOrders.reduce((sum, o) => sum + o.discount_paise, 0)

  const categoryPerformance = useMemo(() => {
    const map = new Map<string, { name: string; products: number; unitsSold: number }>()
    for (const c of categories) {
      map.set(c.id, { name: c.name, products: 0, unitsSold: 0 })
    }
    for (const p of products) {
      const entry = map.get(p.category_id)
      if (entry) {
        entry.products += 1
        entry.unitsSold += p.sales_count ?? 0
      }
    }
    return [...map.values()]
  }, [categories, products])

  return (
    <div className="admin-stack">
      <div className="filters">
        <label>
          From date
          <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} />
        </label>
        <label>
          To date
          <input type="date" value={toDate} onChange={e => setToDate(e.target.value)} />
        </label>
        <button className="text-button" type="button" onClick={() => { setFromDate(''); setToDate('') }}>
          Clear dates
        </button>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <span>Sales (filtered range)</span>
          <strong>{money(totalSales)}</strong>
          <small>{validOrders.length} active/completed orders</small>
        </div>
        <div className="kpi-card">
          <span>Discounts granted</span>
          <strong>{money(totalDiscounts)}</strong>
          <small>From validated coupons</small>
        </div>
        <div className="kpi-card">
          <span>Stock units on hand</span>
          <strong>{inventory.reduce((s, r) => s + r.quantity_available, 0)}</strong>
          <small>{inventory.filter(r => r.quantity_available <= r.low_stock_threshold).length} low-stock entries</small>
        </div>
        <div className="kpi-card">
          <span>Customers</span>
          <strong>{customers.length}</strong>
          <small>{customers.filter(c => c.total_orders > 0).length} with orders</small>
        </div>
      </div>

      <div className="checkout-panel">
        <div className="panel-header-row">
          <h3>CSV Report Exports</h3>
          <div className="hero-actions">
            <button
              type="button"
              className="secondary small"
              onClick={() =>
                downloadCsv(
                  'novamart-orders-report.csv',
                  ['OrderNumber', 'Date', 'Customer', 'Phone', 'Method', 'PaymentStatus', 'Status', 'SubtotalINR', 'DiscountINR', 'ShippingINR', 'TotalINR'],
                  filteredOrders.map(o => [
                    o.order_number,
                    o.created_at,
                    o.customer_name,
                    o.customer_phone,
                    o.payment_method,
                    o.payment_status,
                    o.status,
                    (o.subtotal_paise / 100).toFixed(2),
                    (o.discount_paise / 100).toFixed(2),
                    (o.shipping_paise / 100).toFixed(2),
                    (o.total_paise / 100).toFixed(2),
                  ]),
                )
              }
            >
              <Download size={14} /> Orders CSV
            </button>
            <button
              type="button"
              className="secondary small"
              onClick={() =>
                downloadCsv(
                  'novamart-inventory-report.csv',
                  ['Product', 'Variant', 'SKU', 'Available', 'LowStockThreshold'],
                  inventory.map(r => [
                    r.product?.name ?? '',
                    r.variant?.name ?? '',
                    r.variant?.sku ?? r.product?.sku ?? '',
                    r.quantity_available,
                    r.low_stock_threshold,
                  ]),
                )
              }
            >
              <Download size={14} /> Inventory CSV
            </button>
            <button
              type="button"
              className="secondary small"
              onClick={() =>
                downloadCsv(
                  'novamart-customers-report.csv',
                  ['Name', 'Email', 'Phone', 'TotalOrders', 'TotalSpentINR', 'Joined'],
                  customers.map(c => [
                    c.full_name,
                    c.email ?? '',
                    c.phone ?? '',
                    c.total_orders,
                    (c.total_spent_paise / 100).toFixed(2),
                    c.created_at,
                  ]),
                )
              }
            >
              <Download size={14} /> Customers CSV
            </button>
          </div>
        </div>
      </div>

      <div className="checkout-panel table-scroll">
        <h3>Category &amp; product performance</h3>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Category</th>
              <th>Products</th>
              <th>Recorded units ordered</th>
            </tr>
          </thead>
          <tbody>
            {categoryPerformance.map(row => (
              <tr key={row.name}>
                <td>
                  <strong>{row.name}</strong>
                </td>
                <td>{row.products}</td>
                <td>{row.unitsSold}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function SettingsAndInboxManager({
  settings,
  messages,
  onChanged,
}: {
  settings: StoreSettings
  messages: ContactMessage[]
  onChanged: (msg: string) => Promise<void>
}) {
  const [storeName, setStoreName] = useState(settings.store_name)
  const [storeEmail, setStoreEmail] = useState(settings.store_email)
  const [businessPhone, setBusinessPhone] = useState(settings.business_phone)
  const [shippingInr, setShippingInr] = useState(String(settings.shipping_fee_paise / 100))
  const [freeThresholdInr, setFreeThresholdInr] = useState(String(settings.free_shipping_threshold_paise / 100))
  const [taxPct, setTaxPct] = useState(String(settings.tax_rate_bps / 100))
  const [orderPrefix, setOrderPrefix] = useState(settings.order_number_prefix)
  const [codEnabled, setCodEnabled] = useState(settings.cod_enabled)
  const [orderRequestEnabled, setOrderRequestEnabled] = useState(settings.order_request_enabled)
  const [instagramUrl, setInstagramUrl] = useState(settings.social_links?.instagram ?? '')
  const [facebookUrl, setFacebookUrl] = useState(settings.social_links?.facebook ?? '')
  const [xUrl, setXUrl] = useState(settings.social_links?.x ?? '')
  const [youtubeUrl, setYoutubeUrl] = useState(settings.social_links?.youtube ?? '')
  const [shippingPolicy, setShippingPolicy] = useState(settings.policy_content?.shipping ?? '')
  const [returnsPolicy, setReturnsPolicy] = useState(settings.policy_content?.returns ?? '')
  const [privacyPolicy, setPrivacyPolicy] = useState(settings.policy_content?.privacy ?? '')
  const [termsPolicy, setTermsPolicy] = useState(settings.policy_content?.terms ?? '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      const social_links = Object.fromEntries(
        [
          ['instagram', instagramUrl.trim()],
          ['facebook', facebookUrl.trim()],
          ['x', xUrl.trim()],
          ['youtube', youtubeUrl.trim()],
        ].filter(([, url]) => Boolean(url)),
      )
      const policy_content = Object.fromEntries(
        [
          ['shipping', shippingPolicy.trim()],
          ['returns', returnsPolicy.trim()],
          ['privacy', privacyPolicy.trim()],
          ['terms', termsPolicy.trim()],
        ].filter(([, text]) => Boolean(text)),
      )
      await settingsRepo.update({
        store_name: storeName.trim(),
        store_email: storeEmail.trim(),
        business_phone: businessPhone.trim(),
        shipping_fee_paise: rupeesToPaise(shippingInr),
        free_shipping_threshold_paise: rupeesToPaise(freeThresholdInr),
        tax_rate_bps: Math.max(0, Math.min(5000, Math.round(Number(taxPct) * 100))),
        order_number_prefix: orderPrefix.trim().toUpperCase(),
        cod_enabled: codEnabled,
        order_request_enabled: orderRequestEnabled,
        social_links,
        policy_content,
      })
      await onChanged('Store settings updated.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save store settings.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="checkout-layout">
      <div className="checkout-panel">
        <h3>Store settings</h3>
        <p className="muted-copy">
          Configure shipping, tax, order prefix, COD / Order Request checkout options, social links, and store policies.
        </p>
        {error && (
          <div className="form-banner error" role="alert">
            {error}
          </div>
        )}
        <form className="checkout-form" onSubmit={handleSave}>
          <div className="form-two-col">
            <label>
              Store name
              <input required value={storeName} onChange={e => setStoreName(e.target.value)} />
            </label>
            <label>
              Support email
              <input required type="email" value={storeEmail} onChange={e => setStoreEmail(e.target.value)} />
            </label>
          </div>
          <div className="form-two-col">
            <label>
              Business phone
              <input value={businessPhone} onChange={e => setBusinessPhone(e.target.value)} />
            </label>
            <label>
              Order number prefix
              <input required maxLength={8} value={orderPrefix} onChange={e => setOrderPrefix(e.target.value.toUpperCase())} />
            </label>
          </div>
          <div className="form-three-col">
            <label>
              Shipping fee (₹)
              <input type="number" step="0.01" min="0" value={shippingInr} onChange={e => setShippingInr(e.target.value)} />
            </label>
            <label>
              Free shipping threshold (₹)
              <input type="number" step="0.01" min="0" value={freeThresholdInr} onChange={e => setFreeThresholdInr(e.target.value)} />
            </label>
            <label>
              Tax rate (%)
              <input type="number" step="0.1" min="0" max="50" value={taxPct} onChange={e => setTaxPct(e.target.value)} />
            </label>
          </div>
          <div className="form-two-col">
            <label>
              Instagram URL (optional)
              <input type="url" placeholder="https://instagram.com/..." value={instagramUrl} onChange={e => setInstagramUrl(e.target.value)} />
            </label>
            <label>
              Facebook URL (optional)
              <input type="url" placeholder="https://facebook.com/..." value={facebookUrl} onChange={e => setFacebookUrl(e.target.value)} />
            </label>
          </div>
          <div className="form-two-col">
            <label>
              X / Twitter URL (optional)
              <input type="url" placeholder="https://x.com/..." value={xUrl} onChange={e => setXUrl(e.target.value)} />
            </label>
            <label>
              YouTube URL (optional)
              <input type="url" placeholder="https://youtube.com/..." value={youtubeUrl} onChange={e => setYoutubeUrl(e.target.value)} />
            </label>
          </div>
          <label>
            Custom Shipping Policy note (optional, blank uses default)
            <textarea rows={2} value={shippingPolicy} onChange={e => setShippingPolicy(e.target.value)} />
          </label>
          <label>
            Custom Cancellations &amp; Returns note (optional, blank uses default)
            <textarea rows={2} value={returnsPolicy} onChange={e => setReturnsPolicy(e.target.value)} />
          </label>
          <label>
            Custom Privacy Policy note (optional, blank uses default)
            <textarea rows={2} value={privacyPolicy} onChange={e => setPrivacyPolicy(e.target.value)} />
          </label>
          <label>
            Custom Terms &amp; Conditions note (optional, blank uses default)
            <textarea rows={2} value={termsPolicy} onChange={e => setTermsPolicy(e.target.value)} />
          </label>
          <label className="check-label">
            <input type="checkbox" checked={codEnabled} onChange={e => setCodEnabled(e.target.checked)} /> Enable Cash on Delivery (COD)
          </label>
          <label className="check-label">
            <input type="checkbox" checked={orderRequestEnabled} onChange={e => setOrderRequestEnabled(e.target.checked)} /> Enable Order Request checkout
          </label>
          <button className="primary" type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save settings'}
          </button>
        </form>
      </div>

      <div className="checkout-panel">
        <h3>Customer inquiries ({messages.length})</h3>
        {messages.length === 0 ? (
          <p className="muted-copy">No contact form submissions yet.</p>
        ) : (
          <div className="admin-stack">
            {messages.map(msg => (
              <div className="address-card" key={msg.id}>
                <div className="address-card-head">
                  <strong>{msg.subject}</strong>
                  <span className="pill subtle">{msg.status}</span>
                </div>
                <small>
                  {msg.name} ({msg.email}) · {new Date(msg.created_at).toLocaleString('en-IN')}
                </small>
                <p style={{ marginTop: 8 }}>{msg.message}</p>
                <div className="address-actions">
                  {msg.status !== 'resolved' && (
                    <button
                      type="button"
                      className="text-button"
                      onClick={async () => {
                        await contactRepo.updateStatus(msg.id, 'resolved')
                        await onChanged('Inquiry marked resolved.')
                      }}
                    >
                      Mark resolved
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
