import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Heart,
  LogOut,
  MapPin,
  Package,
  Pencil,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  User,
} from 'lucide-react'
import { useAuth } from './auth'
import { useCart } from './cart'
import { useWishlist } from './wishlist'
import {
  addressSchema,
  paymentMethodLabel,
  paymentStatusLabel,
  profileSchema,
  type AddressFields,
  type OrderStatus,
  type ProfileFields,
} from './commerce'
import { imageUrl, money } from './data'
import { addresses as addressRepo, customerOrders, profiles, type Address, type Order } from './repositories'
import { useSeo } from './seo'

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`status-badge status-${status}`}>{status.replaceAll('_', ' ')}</span>
}

export function AccountPage() {
  const { user, profile, isAdmin, signOut, refreshProfile } = useAuth()
  const { notify } = useCart()
  const navigate = useNavigate()
  const [addressList, setAddressList] = useState<Address[]>([])
  const [addrLoading, setAddrLoading] = useState(true)
  const [editingAddr, setEditingAddr] = useState<Address | null>(null)
  const [showAddrForm, setShowAddrForm] = useState(false)
  const [addrError, setAddrError] = useState('')
  const [profileStatus, setProfileStatus] = useState('')
  const [profileError, setProfileError] = useState('')

  useSeo({
    title: 'My Account',
    description: 'Manage your NOVAMART profile and saved delivery addresses.',
    path: '/account',
    noindex: true,
  })

  const profileForm = useForm<ProfileFields>({
    resolver: zodResolver(profileSchema),
    values: {
      full_name: profile?.full_name ?? '',
      phone: profile?.phone ?? '',
    },
  })

  const addrForm = useForm<AddressFields>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      label: 'Home',
      recipient_name: profile?.full_name ?? '',
      phone: profile?.phone ?? '',
      line1: '',
      line2: '',
      city: '',
      state: '',
      postal_code: '',
      is_default: false,
    },
  })

  const loadAddresses = useCallback(async () => {
    if (!user) return
    setAddrLoading(true)
    try {
      const list = await addressRepo.list(user.id)
      setAddressList(list)
    } catch (err) {
      setAddrError(err instanceof Error ? err.message : 'Unable to load addresses.')
    } finally {
      setAddrLoading(false)
    }
  }, [user])

  useEffect(() => {
    void loadAddresses()
  }, [loadAddresses])

  const saveProfile = async (values: ProfileFields) => {
    if (!user) return
    setProfileStatus('')
    setProfileError('')
    try {
      await profiles.update(user.id, values)
      await refreshProfile()
      setProfileStatus('Profile updated successfully.')
      notify('Profile saved.')
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Could not update profile.')
    }
  }

  const openNewAddress = () => {
    setEditingAddr(null)
    setAddrError('')
    addrForm.reset({
      label: 'Home',
      recipient_name: profile?.full_name ?? '',
      phone: profile?.phone ?? '',
      line1: '',
      line2: '',
      city: '',
      state: '',
      postal_code: '',
      is_default: addressList.length === 0,
    })
    setShowAddrForm(true)
  }

  const openEditAddress = (addr: Address) => {
    setEditingAddr(addr)
    setAddrError('')
    addrForm.reset({
      label: addr.label,
      recipient_name: addr.recipient_name,
      phone: addr.phone,
      line1: addr.line1,
      line2: addr.line2,
      city: addr.city,
      state: addr.state,
      postal_code: addr.postal_code,
      is_default: addr.is_default,
    })
    setShowAddrForm(true)
  }

  const saveAddress = async (values: AddressFields) => {
    if (!user) return
    setAddrError('')
    try {
      if (editingAddr) {
        await addressRepo.update(user.id, editingAddr.id, values)
        notify('Address updated.')
      } else {
        await addressRepo.create(user.id, values)
        notify('Address added.')
      }
      setShowAddrForm(false)
      setEditingAddr(null)
      await loadAddresses()
    } catch (err) {
      setAddrError(err instanceof Error ? err.message : 'Could not save address.')
    }
  }

  const removeAddress = async (addr: Address) => {
    if (!user || !window.confirm(`Delete "${addr.label}" address?`)) return
    try {
      await addressRepo.remove(user.id, addr.id)
      notify('Address removed.')
      await loadAddresses()
    } catch (err) {
      setAddrError(err instanceof Error ? err.message : 'Could not remove address.')
    }
  }

  const setDefaultAddress = async (id: string) => {
    if (!user) return
    try {
      await addressRepo.setDefault(user.id, id)
      notify('Default shipping address updated.')
      await loadAddresses()
    } catch (err) {
      setAddrError(err instanceof Error ? err.message : 'Could not update default address.')
    }
  }

  const handleSignOut = async () => {
    await signOut()
    navigate('/', { replace: true })
  }

  return (
    <section className="section">
      <div className="section-heading">
        <div>
          <div className="eyebrow">CUSTOMER ACCOUNT</div>
          <h2>My account</h2>
        </div>
        <div className="hero-actions">
          <Link className="secondary" to="/orders">
            <Package size={16} /> Order history
          </Link>
          <Link className="secondary" to="/wishlist">
            <Heart size={16} /> Wishlist
          </Link>
          {isAdmin && (
            <Link className="primary" to="/admin">
              <ShieldCheck size={16} /> Admin dashboard
            </Link>
          )}
          <button className="secondary" type="button" onClick={handleSignOut}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </div>

      <div className="account-grid">
        <div className="checkout-panel">
          <h3>
            <User size={18} /> Profile details
          </h3>
          <p className="muted-copy">Signed in as {user?.email}</p>
          {profileStatus && (
            <div className="form-banner success" role="status">
              {profileStatus}
            </div>
          )}
          {profileError && (
            <div className="form-banner error" role="alert">
              {profileError}
            </div>
          )}
          <form className="checkout-form" onSubmit={profileForm.handleSubmit(saveProfile)} noValidate>
            <label>
              Full name
              <input
                type="text"
                {...profileForm.register('full_name')}
                aria-invalid={!!profileForm.formState.errors.full_name}
              />
              {profileForm.formState.errors.full_name && (
                <span role="alert">{profileForm.formState.errors.full_name.message}</span>
              )}
            </label>
            <label>
              Mobile number (10 digits)
              <input
                type="tel"
                placeholder="9876543210"
                {...profileForm.register('phone')}
                aria-invalid={!!profileForm.formState.errors.phone}
              />
              {profileForm.formState.errors.phone && (
                <span role="alert">{profileForm.formState.errors.phone.message}</span>
              )}
            </label>
            <button className="primary" type="submit" disabled={profileForm.formState.isSubmitting}>
              {profileForm.formState.isSubmitting ? 'Saving…' : 'Save profile'}
            </button>
          </form>
        </div>

        <div className="checkout-panel">
          <div className="panel-header-row">
            <h3>
              <MapPin size={18} /> Saved addresses
            </h3>
            {!showAddrForm && (
              <button className="secondary small" type="button" onClick={openNewAddress}>
                <Plus size={15} /> Add address
              </button>
            )}
          </div>
          {addrError && (
            <div className="form-banner error" role="alert">
              {addrError}
            </div>
          )}

          {showAddrForm ? (
            <form className="checkout-form" onSubmit={addrForm.handleSubmit(saveAddress)} noValidate>
              <div className="form-two-col">
                <label>
                  Label
                  <input type="text" placeholder="Home / Office" {...addrForm.register('label')} aria-invalid={!!addrForm.formState.errors.label} />
                  {addrForm.formState.errors.label && <span role="alert">{addrForm.formState.errors.label.message}</span>}
                </label>
                <label>
                  Recipient name
                  <input type="text" {...addrForm.register('recipient_name')} aria-invalid={!!addrForm.formState.errors.recipient_name} />
                  {addrForm.formState.errors.recipient_name && (
                    <span role="alert">{addrForm.formState.errors.recipient_name.message}</span>
                  )}
                </label>
              </div>
              <label>
                Mobile number
                <input type="tel" {...addrForm.register('phone')} aria-invalid={!!addrForm.formState.errors.phone} />
                {addrForm.formState.errors.phone && <span role="alert">{addrForm.formState.errors.phone.message}</span>}
              </label>
              <label>
                Address line 1
                <input type="text" {...addrForm.register('line1')} aria-invalid={!!addrForm.formState.errors.line1} />
                {addrForm.formState.errors.line1 && <span role="alert">{addrForm.formState.errors.line1.message}</span>}
              </label>
              <label>
                Landmark / Apartment (optional)
                <input type="text" {...addrForm.register('line2')} />
              </label>
              <div className="form-three-col">
                <label>
                  City
                  <input type="text" {...addrForm.register('city')} aria-invalid={!!addrForm.formState.errors.city} />
                  {addrForm.formState.errors.city && <span role="alert">{addrForm.formState.errors.city.message}</span>}
                </label>
                <label>
                  State
                  <input type="text" {...addrForm.register('state')} aria-invalid={!!addrForm.formState.errors.state} />
                  {addrForm.formState.errors.state && <span role="alert">{addrForm.formState.errors.state.message}</span>}
                </label>
                <label>
                  PIN code
                  <input type="text" maxLength={6} {...addrForm.register('postal_code')} aria-invalid={!!addrForm.formState.errors.postal_code} />
                  {addrForm.formState.errors.postal_code && (
                    <span role="alert">{addrForm.formState.errors.postal_code.message}</span>
                  )}
                </label>
              </div>
              <label className="check-label">
                <input type="checkbox" {...addrForm.register('is_default')} /> Set as default shipping address
              </label>
              <div className="hero-actions">
                <button className="primary" type="submit" disabled={addrForm.formState.isSubmitting}>
                  {addrForm.formState.isSubmitting ? 'Saving…' : editingAddr ? 'Update address' : 'Save address'}
                </button>
                <button
                  className="secondary"
                  type="button"
                  onClick={() => {
                    setShowAddrForm(false)
                    setEditingAddr(null)
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : addrLoading ? (
            <div className="skeleton-grid">
              <i />
              <i />
            </div>
          ) : addressList.length === 0 ? (
            <div className="empty">
              No saved addresses yet. Add a delivery address for faster checkout.
              <button className="primary small" type="button" onClick={openNewAddress}>
                Add your first address
              </button>
            </div>
          ) : (
            <div className="address-list">
              {addressList.map(addr => (
                <article className={`address-card ${addr.is_default ? 'is-default' : ''}`} key={addr.id}>
                  <div className="address-card-head">
                    <strong>{addr.label}</strong>
                    {addr.is_default && <span className="pill">Default</span>}
                  </div>
                  <p>
                    {addr.recipient_name} · {addr.phone}
                  </p>
                  <p>
                    {addr.line1}
                    {addr.line2 ? `, ${addr.line2}` : ''}
                  </p>
                  <p>
                    {addr.city}, {addr.state} — {addr.postal_code}
                  </p>
                  <div className="address-actions">
                    {!addr.is_default && (
                      <button className="text-button" type="button" onClick={() => setDefaultAddress(addr.id)}>
                        Make default
                      </button>
                    )}
                    <button className="text-button" type="button" onClick={() => openEditAddress(addr)}>
                      <Pencil size={14} /> Edit
                    </button>
                    <button className="text-button danger-text" type="button" onClick={() => removeAddress(addr)}>
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export function WishlistPage() {
  const { items, loading, remove } = useWishlist()
  const { add } = useCart()

  useSeo({
    title: 'My Wishlist',
    description: 'View and manage your saved NOVAMART products.',
    path: '/wishlist',
    noindex: true,
  })

  return (
    <section className="section">
      <div className="section-heading">
        <div>
          <div className="eyebrow">SAVED ITEMS</div>
          <h2>My wishlist</h2>
        </div>
        <Link className="inline-link" to="/shop">
          Explore catalogue <ArrowRight size={17} />
        </Link>
      </div>

      {loading ? (
        <div className="skeleton-grid">
          <i />
          <i />
          <i />
        </div>
      ) : items.length === 0 ? (
        <div className="empty">
          <Heart size={28} />
          <h3>Your wishlist is empty</h3>
          <p>Tap the heart icon on any product to save it for later.</p>
          <Link className="primary" to="/shop">
            Browse products <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <div className="product-grid">
          {items.map(item => {
            const product = item.product
            const available = Boolean(product && product.is_active && product.stock_quantity > 0)
            return (
              <article className="product-card" key={item.id}>
                {product ? (
                  <Link to={`/product/${encodeURIComponent(product.slug)}`} className="product-photo">
                    {product.image_url ? (
                      <img src={imageUrl(product.image_url)} alt={product.name} loading="lazy" />
                    ) : (
                      <span>No image</span>
                    )}
                  </Link>
                ) : (
                  <div className="product-photo">
                    <span>Product unavailable</span>
                  </div>
                )}
                <div className="product-body">
                  <div className="product-meta">
                    {!product || !product.is_active
                      ? 'UNAVAILABLE'
                      : product.stock_quantity > 0
                        ? 'IN STOCK'
                        : 'OUT OF STOCK'}
                  </div>
                  <h3>{product ? product.name : 'Removed item'}</h3>
                  {product && (
                    <div className="price-row">
                      <strong>{money(product.price_paise)}</strong>
                    </div>
                  )}
                  <div className="wishlist-card-actions">
                    {product && (
                      <button
                        className="primary small"
                        type="button"
                        disabled={!available}
                        onClick={() => add(product, 1)}
                      >
                        <ShoppingBag size={15} /> {available ? 'Move to cart' : 'Unavailable'}
                      </button>
                    )}
                    <button className="secondary small" type="button" onClick={() => remove(item.product_id)}>
                      <Trash2 size={15} /> Remove
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}

export function OrdersPage() {
  const { user } = useAuth()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useSeo({
    title: 'Order History',
    description: 'View your NOVAMART orders and delivery status.',
    path: '/orders',
    noindex: true,
  })

  useEffect(() => {
    if (!user) return
    let active = true
    setLoading(true)
    customerOrders
      .list(user.id)
      .then(data => {
        if (active) setOrders(data)
      })
      .catch(err => {
        if (active) setError(err instanceof Error ? err.message : 'Could not load orders.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [user])

  return (
    <section className="section">
      <div className="section-heading">
        <div>
          <div className="eyebrow">PURCHASE HISTORY</div>
          <h2>Your orders</h2>
        </div>
        <Link className="inline-link" to="/account">
          Back to account <ArrowRight size={17} />
        </Link>
      </div>

      {loading ? (
        <div className="skeleton-grid">
          <i />
          <i />
        </div>
      ) : error ? (
        <div className="state">
          <div>
            <strong>Orders unavailable</strong>
            <p>{error}</p>
          </div>
        </div>
      ) : orders.length === 0 ? (
        <div className="empty">
          <Package size={28} />
          <h3>No orders placed yet</h3>
          <Link className="primary" to="/shop">
            Start shopping <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map(order => (
            <article className="checkout-panel order-row-card" key={order.id}>
              <div className="order-row-top">
                <div>
                  <span className="product-meta">ORDER #{order.order_number}</span>
                  <h3>{money(order.total_paise)}</h3>
                  <small>Placed on {new Date(order.created_at).toLocaleString('en-IN')}</small>
                </div>
                <div className="order-row-right">
                  <OrderStatusBadge status={order.status} />
                  <span className="pill subtle">{paymentMethodLabel(order.payment_method)}</span>
                  <Link className="secondary small" to={`/orders/${order.id}`}>
                    View details <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
              {order.order_items && order.order_items.length > 0 && (
                <p className="muted-copy">
                  {order.order_items.map(i => `${i.product_name_snapshot} × ${i.quantity}`).join(' · ')}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

export function OrderDetailPage() {
  const { id = '' } = useParams()
  const [params] = useSearchParams()
  const justPlaced = params.get('placed') === '1'
  const { user } = useAuth()
  const { notify } = useCart()
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cancelling, setCancelling] = useState(false)

  useSeo({
    title: order ? `Order #${order.order_number}` : 'Order Details',
    description: 'Order items, delivery tracking, and status timeline.',
    path: `/orders/${id}`,
    noindex: true,
  })

  const loadOrder = useCallback(async () => {
    if (!user || !id) return
    setLoading(true)
    setError('')
    try {
      const data = await customerOrders.detail(user.id, id)
      setOrder(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load order details.')
    } finally {
      setLoading(false)
    }
  }, [user, id])

  useEffect(() => {
    void loadOrder()
  }, [loadOrder])

  const handleCancel = async () => {
    if (!order || !window.confirm(`Cancel order ${order.order_number} and restore item stock?`)) return
    setCancelling(true)
    try {
      await customerOrders.cancelOrder(order.id, 'Cancelled by customer from order detail')
      notify('Order cancelled and stock restored.')
      await loadOrder()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not cancel order.')
    } finally {
      setCancelling(false)
    }
  }

  return (
    <section className="section">
      <Link className="inline-link" to="/orders">
        <ArrowLeft size={17} /> All orders
      </Link>

      {justPlaced && order && (
        <div className="form-banner success" role="status" style={{ marginTop: 18 }}>
          <CheckCircle2 size={20} />
          <div>
            <strong>Order confirmed: #{order.order_number}</strong>
            <p>
              {paymentMethodLabel(order.payment_method)} · {paymentStatusLabel(order.payment_status)}.
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="skeleton-grid" style={{ marginTop: 20 }}>
          <i />
          <i />
        </div>
      ) : error ? (
        <div className="state" style={{ marginTop: 20 }}>
          <div>
            <strong>Order unavailable</strong>
            <p>{error}</p>
          </div>
        </div>
      ) : !order ? (
        <div className="empty" style={{ marginTop: 20 }}>
          Order not found.
        </div>
      ) : (
        <div className="checkout-layout">
          <div className="checkout-panel">
            <div className="panel-header-row">
              <div>
                <div className="eyebrow">ORDER #{order.order_number}</div>
                <h2>Order details</h2>
              </div>
              <OrderStatusBadge status={order.status} />
            </div>

            <div className="order-items-table">
              {(order.order_items ?? []).map(item => (
                <div className="summary-line" key={item.id}>
                  <div>
                    <strong>{item.product_name_snapshot}</strong>
                    {item.variant_name_snapshot && <small>Option: {item.variant_name_snapshot}</small>}
                    <small>
                      SKU: {item.product_sku_snapshot} · {money(item.unit_price_paise)} × {item.quantity}
                    </small>
                  </div>
                  <strong>{money(item.line_total_paise)}</strong>
                </div>
              ))}
            </div>

            <div className="summary-line">
              <span>Subtotal</span>
              <span>{money(order.subtotal_paise)}</span>
            </div>
            {order.discount_paise > 0 && (
              <div className="summary-line">
                <span>Discount{order.coupon_code ? ` (${order.coupon_code})` : ''}</span>
                <span className="ok-text">-{money(order.discount_paise)}</span>
              </div>
            )}
            <div className="summary-line">
              <span>Shipping</span>
              <span>{order.shipping_paise === 0 ? 'Free' : money(order.shipping_paise)}</span>
            </div>
            {order.tax_paise > 0 && (
              <div className="summary-line">
                <span>Tax</span>
                <span>{money(order.tax_paise)}</span>
              </div>
            )}
            <div className="summary-line summary-total">
              <strong>Total</strong>
              <strong>{money(order.total_paise)}</strong>
            </div>

            {['pending', 'confirmed', 'processing', 'packed'].includes(order.status) && (
              <div style={{ marginTop: 18 }}>
                <button className="secondary danger-btn" type="button" disabled={cancelling} onClick={handleCancel}>
                  {cancelling ? 'Cancelling…' : 'Cancel order'}
                </button>
              </div>
            )}
          </div>

          <aside className="checkout-panel">
            <h3>Shipping &amp; status</h3>
            <p>
              <strong>{order.customer_name}</strong>
              <br />
              {order.customer_email} · {order.customer_phone}
            </p>
            <p>
              {order.delivery_address.line1}
              {order.delivery_address.line2 ? `, ${order.delivery_address.line2}` : ''}
              <br />
              {order.delivery_address.city}, {order.delivery_address.state} — {order.delivery_address.postal_code}
            </p>
            <p className="checkout-notice">
              Method: <strong>{paymentMethodLabel(order.payment_method)}</strong>
              <br />
              Status: {paymentStatusLabel(order.payment_status)}
            </p>

            {order.tracking_number && (
              <p className="checkout-notice">
                Courier: <strong>{order.shipping_provider || 'Assigned carrier'}</strong>
                <br />
                Tracking #: <strong>{order.tracking_number}</strong>
              </p>
            )}

            <h3 style={{ marginTop: 22 }}>Status timeline</h3>
            <div className="timeline-list">
              {(order.order_status_history ?? [])
                .slice()
                .sort((a, b) => a.created_at.localeCompare(b.created_at))
                .map(entry => (
                  <div className="timeline-item" key={entry.id}>
                    <strong>{entry.to_status.replaceAll('_', ' ')}</strong>
                    <small>{new Date(entry.created_at).toLocaleString('en-IN')}</small>
                    {entry.note && <p>{entry.note}</p>}
                  </div>
                ))}
            </div>
          </aside>
        </div>
      )}
    </section>
  )
}
