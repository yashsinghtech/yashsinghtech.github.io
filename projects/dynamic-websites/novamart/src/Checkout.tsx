import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, ArrowRight, CheckCircle2, ClipboardList, Lock, MapPin, ShieldCheck, Tag, Truck } from 'lucide-react'
import { useAuth } from './auth'
import { useCart } from './cart'
import {
  lineKey,
  lineUnitPricePaise,
  orderDeliverySchema,
  shippingFeePaise,
  type OrderDeliveryFields,
} from './commerce'
import { defaultStoreSettings, getStoreSettings, money, type StoreSettings } from './data'
import { addresses as addressRepo, couponsRepo, customerOrders, type Address, type ValidatedCoupon } from './repositories'
import { useSeo } from './seo'

function makeIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `nm-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`
}

export function Checkout() {
  const { user, profile } = useAuth()
  const { lines, subtotal, refreshFromServer, notify } = useCart()
  const navigate = useNavigate()

  useSeo({
    title: 'Checkout',
    description: 'Complete your NOVAMART order with Cash on Delivery or Order Request.',
    path: '/checkout',
    noindex: true,
  })

  const [settings, setSettings] = useState<StoreSettings>(defaultStoreSettings)
  const [savedAddresses, setSavedAddresses] = useState<Address[]>([])
  const [selectedAddressId, setSelectedAddressId] = useState<string>('new')
  const [saveAddressForFuture, setSaveAddressForFuture] = useState(true)
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'order_request'>('cod')
  const [couponInput, setCouponInput] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState<ValidatedCoupon | null>(null)
  const [couponError, setCouponError] = useState('')
  const [applyingCoupon, setApplyingCoupon] = useState(false)
  const [sameBilling, setSameBilling] = useState(true)
  const [billingLine1, setBillingLine1] = useState('')
  const [billingCity, setBillingCity] = useState('')
  const [billingState, setBillingState] = useState('')
  const [billingPin, setBillingPin] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const cartSignature = useMemo(
    () => lines.map(l => `${lineKey(l.product.id, l.variant?.id)}:${l.quantity}`).join('|'),
    [lines],
  )
  const [idempotencyKey, setIdempotencyKey] = useState<string>(makeIdempotencyKey)
  useEffect(() => {
    setIdempotencyKey(makeIdempotencyKey())
  }, [cartSignature])

  useEffect(() => {
    getStoreSettings().then(s => {
      setSettings(s)
      if (!s.cod_enabled && s.order_request_enabled) {
        setPaymentMethod('order_request')
      }
    })
  }, [])

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<OrderDeliveryFields>({
    resolver: zodResolver(orderDeliverySchema),
    defaultValues: {
      customer_name: profile?.full_name ?? '',
      customer_email: user?.email ?? '',
      customer_phone: profile?.phone ?? '',
      line1: '',
      line2: '',
      city: '',
      state: '',
      postal_code: '',
      notes: '',
    },
  })

  const applyAddress = useCallback(
    (addr: Address | null) => {
      if (!addr) {
        reset({
          customer_name: profile?.full_name ?? '',
          customer_email: user?.email ?? '',
          customer_phone: profile?.phone ?? '',
          line1: '',
          line2: '',
          city: '',
          state: '',
          postal_code: '',
          notes: '',
        })
        return
      }
      reset({
        customer_name: addr.recipient_name,
        customer_email: user?.email ?? '',
        customer_phone: addr.phone,
        line1: addr.line1,
        line2: addr.line2,
        city: addr.city,
        state: addr.state,
        postal_code: addr.postal_code,
        notes: '',
      })
    },
    [profile, user, reset],
  )

  useEffect(() => {
    if (!user) return
    let active = true
    addressRepo
      .list(user.id)
      .then(list => {
        if (!active) return
        setSavedAddresses(list)
        const def = list.find(a => a.is_default) ?? list[0] ?? null
        if (def) {
          setSelectedAddressId(def.id)
          applyAddress(def)
        } else {
          setSelectedAddressId('new')
          applyAddress(null)
        }
      })
      .catch(() => {
        if (active) applyAddress(null)
      })
    return () => {
      active = false
    }
  }, [user, applyAddress])

  // Re-validate coupon if subtotal changes
  useEffect(() => {
    if (!appliedCoupon || subtotal <= 0) return
    couponsRepo
      .validate(appliedCoupon.code, subtotal)
      .then(setAppliedCoupon)
      .catch(() => setAppliedCoupon(null))
  }, [subtotal])

  const discountPaise = appliedCoupon ? Math.min(appliedCoupon.discount_paise, subtotal) : 0
  const discountedSubtotal = Math.max(0, subtotal - discountPaise)
  const shippingPaise = shippingFeePaise(
    discountedSubtotal,
    settings.free_shipping_threshold_paise,
    settings.shipping_fee_paise,
  )
  const taxPaise = Math.floor((discountedSubtotal * settings.tax_rate_bps) / 10000)
  const totalPaise = Math.max(0, discountedSubtotal + shippingPaise + taxPaise)

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return
    setCouponError('')
    setApplyingCoupon(true)
    try {
      const validated = await couponsRepo.validate(couponInput, subtotal)
      setAppliedCoupon(validated)
      setCouponInput('')
      notify(`Coupon ${validated.code} applied.`)
    } catch (err) {
      setCouponError(err instanceof Error ? err.message : 'Invalid coupon code.')
    } finally {
      setApplyingCoupon(false)
    }
  }

  const onSubmit = async (values: OrderDeliveryFields) => {
    if (!user || !lines.length || submitting) return
    setSubmitError('')

    if (!sameBilling) {
      if (billingLine1.trim().length < 3 || billingCity.trim().length < 2 || billingState.trim().length < 2 || !/^[1-9]\d{5}$/.test(billingPin.trim())) {
        setSubmitError('Please complete all billing address fields with a valid 6-digit PIN code.')
        return
      }
    }

    setSubmitting(true)
    try {
      if (selectedAddressId === 'new' && saveAddressForFuture) {
        await addressRepo
          .create(user.id, {
            label: 'Checkout address',
            recipient_name: values.customer_name,
            phone: values.customer_phone,
            line1: values.line1,
            line2: values.line2 || '',
            city: values.city,
            state: values.state,
            postal_code: values.postal_code,
            is_default: savedAddresses.length === 0,
          })
          .catch(() => {})
      }

      const order = await customerOrders.placeOrder({
        items: lines.map(line => ({
          product_id: line.product.id,
          variant_id: line.variant?.id ?? null,
          quantity: line.quantity,
        })),
        delivery: values,
        idempotencyKey,
        paymentMethod,
        couponCode: appliedCoupon?.code ?? null,
        billingAddress: sameBilling
          ? null
          : {
              line1: billingLine1.trim(),
              city: billingCity.trim(),
              state: billingState.trim(),
              postal_code: billingPin.trim(),
              country: 'India',
            },
        clearCart: true,
      })

      await refreshFromServer()
      notify(`Order ${order.order_number} placed!`)
      navigate(`/orders/${order.id}?placed=1`, { replace: true })
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to place your order. Please verify stock and try again.')
      await refreshFromServer().catch(() => {})
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="section">
      <Link className="inline-link" to="/cart">
        <ArrowLeft size={17} /> Back to cart
      </Link>
      <div className="eyebrow" style={{ marginTop: 24 }}>
        ORDER CHECKOUT
      </div>
      <h2>Complete your order</h2>

      {!lines.length ? (
        <div className="empty">
          Your cart is empty.{' '}
          <Link className="inline-link" to="/shop">
            Browse products
          </Link>
        </div>
      ) : !user ? (
        <div className="checkout-panel" style={{ marginTop: 20 }}>
          <h3>Sign in to continue checkout</h3>
          <p>
            Customer accounts protect your delivery details, persist your cart across sessions, and verify stock &amp; pricing on the server. Your guest cart items will automatically merge when you sign in.
          </p>
          <div className="hero-actions">
            <Link className="primary" to="/login?redirect=%2Fcheckout">
              <Lock size={16} /> Sign in to checkout
            </Link>
            <Link className="secondary" to="/register?redirect=%2Fcheckout">
              Create account <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      ) : (
        <div className="checkout-layout">
          <div className="checkout-panel">
            {savedAddresses.length > 0 && (
              <div className="saved-address-picker">
                <h3>
                  <MapPin size={17} /> Select shipping address
                </h3>
                <div className="address-choice-grid">
                  {savedAddresses.map(addr => (
                    <button
                      type="button"
                      key={addr.id}
                      className={`address-choice ${selectedAddressId === addr.id ? 'selected' : ''}`}
                      onClick={() => {
                        setSelectedAddressId(addr.id)
                        applyAddress(addr)
                      }}
                    >
                      <strong>
                        {addr.label} {addr.is_default ? '(Default)' : ''}
                      </strong>
                      <span>
                        {addr.recipient_name}, {addr.line1}, {addr.city} — {addr.postal_code}
                      </span>
                    </button>
                  ))}
                  <button
                    type="button"
                    className={`address-choice ${selectedAddressId === 'new' ? 'selected' : ''}`}
                    onClick={() => {
                      setSelectedAddressId('new')
                      applyAddress(null)
                    }}
                  >
                    <strong>+ Use a different address</strong>
                    <span>Enter new delivery details</span>
                  </button>
                </div>
              </div>
            )}

            <form className="checkout-form" onSubmit={handleSubmit(onSubmit)} noValidate>
              <h3>Delivery &amp; contact information</h3>
              {submitError && (
                <div className="form-banner error" role="alert">
                  {submitError}
                </div>
              )}
              <div className="form-two-col">
                <label>
                  Recipient name
                  <input type="text" autoComplete="name" {...register('customer_name')} aria-invalid={!!errors.customer_name} />
                  {errors.customer_name && <span role="alert">{errors.customer_name.message}</span>}
                </label>
                <label>
                  Email for order updates
                  <input type="email" autoComplete="email" {...register('customer_email')} aria-invalid={!!errors.customer_email} />
                  {errors.customer_email && <span role="alert">{errors.customer_email.message}</span>}
                </label>
              </div>
              <label>
                Mobile number (10 digits)
                <input type="tel" autoComplete="tel" {...register('customer_phone')} aria-invalid={!!errors.customer_phone} />
                {errors.customer_phone && <span role="alert">{errors.customer_phone.message}</span>}
              </label>
              <label>
                Address line 1
                <input type="text" autoComplete="address-line1" {...register('line1')} aria-invalid={!!errors.line1} />
                {errors.line1 && <span role="alert">{errors.line1.message}</span>}
              </label>
              <label>
                Apartment, suite, landmark (optional)
                <input type="text" autoComplete="address-line2" {...register('line2')} />
              </label>
              <div className="form-three-col">
                <label>
                  City
                  <input type="text" autoComplete="address-level2" {...register('city')} aria-invalid={!!errors.city} />
                  {errors.city && <span role="alert">{errors.city.message}</span>}
                </label>
                <label>
                  State
                  <input type="text" autoComplete="address-level1" {...register('state')} aria-invalid={!!errors.state} />
                  {errors.state && <span role="alert">{errors.state.message}</span>}
                </label>
                <label>
                  PIN code
                  <input type="text" maxLength={6} autoComplete="postal-code" {...register('postal_code')} aria-invalid={!!errors.postal_code} />
                  {errors.postal_code && <span role="alert">{errors.postal_code.message}</span>}
                </label>
              </div>
              <label>
                Delivery note (optional)
                <input type="text" placeholder="Preferred delivery window or instructions" {...register('notes')} />
              </label>

              {selectedAddressId === 'new' && (
                <label className="check-label">
                  <input
                    type="checkbox"
                    checked={saveAddressForFuture}
                    onChange={e => setSaveAddressForFuture(e.target.checked)}
                  />
                  Save this address to my account
                </label>
              )}

              <label className="check-label">
                <input type="checkbox" checked={sameBilling} onChange={e => setSameBilling(e.target.checked)} />
                Billing address is the same as shipping address
              </label>

              {!sameBilling && (
                <div className="admin-subpanel">
                  <strong>Billing address</strong>
                  <label>
                    Billing street address
                    <input value={billingLine1} onChange={e => setBillingLine1(e.target.value)} />
                  </label>
                  <div className="form-three-col">
                    <label>
                      City
                      <input value={billingCity} onChange={e => setBillingCity(e.target.value)} />
                    </label>
                    <label>
                      State
                      <input value={billingState} onChange={e => setBillingState(e.target.value)} />
                    </label>
                    <label>
                      PIN code
                      <input maxLength={6} value={billingPin} onChange={e => setBillingPin(e.target.value)} />
                    </label>
                  </div>
                </div>
              )}

              <div className="saved-address-picker" style={{ marginTop: 6 }}>
                <h3>Order / Payment option</h3>
                <div className="address-choice-grid">
                  {settings.cod_enabled && (
                    <button
                      type="button"
                      className={`address-choice ${paymentMethod === 'cod' ? 'selected' : ''}`}
                      onClick={() => setPaymentMethod('cod')}
                    >
                      <strong>
                        <Truck size={15} style={{ verticalAlign: 'text-bottom' }} /> Cash on Delivery (COD)
                      </strong>
                      <span>Pay in cash when your order is delivered. No online payment required.</span>
                    </button>
                  )}
                  {settings.order_request_enabled && (
                    <button
                      type="button"
                      className={`address-choice ${paymentMethod === 'order_request' ? 'selected' : ''}`}
                      onClick={() => setPaymentMethod('order_request')}
                    >
                      <strong>
                        <ClipboardList size={15} style={{ verticalAlign: 'text-bottom' }} /> Order Request
                      </strong>
                      <span>Submit order for store confirmation. No online payment required.</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="checkout-notice">
                <strong>No online payment collected</strong>
                <p style={{ margin: '6px 0 0' }}>
                  NOVAMART accepts Cash on Delivery (COD) and Order Requests only. We never ask for card numbers, UPI PINs, or net-banking passwords.
                </p>
              </div>

              <button className="primary" type="submit" disabled={submitting || (!settings.cod_enabled && !settings.order_request_enabled)}>
                {submitting ? 'Submitting order…' : paymentMethod === 'cod' ? 'Place COD order' : 'Submit order request'}{' '}
                <CheckCircle2 size={17} />
              </button>
            </form>
          </div>

          <aside className="checkout-panel">
            <h3>Order summary</h3>
            {lines.map(line => (
              <div className="summary-line" key={lineKey(line.product.id, line.variant?.id)}>
                <span>
                  {line.product.name}
                  {line.variant ? ` (${line.variant.name})` : ''} × {line.quantity}
                </span>
                <strong>{money(lineUnitPricePaise(line) * line.quantity)}</strong>
              </div>
            ))}

            <div style={{ margin: '14px 0' }}>
              {appliedCoupon ? (
                <div className="form-banner success" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>
                    <Tag size={14} style={{ verticalAlign: 'text-bottom' }} /> Coupon <strong>{appliedCoupon.code}</strong> (-{money(discountPaise)})
                  </span>
                  <button type="button" className="text-button" onClick={() => setAppliedCoupon(null)}>
                    Remove
                  </button>
                </div>
              ) : (
                <div>
                  <div className="newsletter-input-row">
                    <Tag size={16} />
                    <input
                      placeholder="Have a coupon code?"
                      value={couponInput}
                      onChange={e => setCouponInput(e.target.value.toUpperCase())}
                    />
                    <button type="button" className="secondary small" disabled={applyingCoupon} onClick={handleApplyCoupon}>
                      {applyingCoupon ? 'Checking…' : 'Apply'}
                    </button>
                  </div>
                  {couponError && (
                    <span className="danger-text" style={{ fontSize: 12 }} role="alert">
                      {couponError}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="summary-line">
              <span>Subtotal</span>
              <strong>{money(subtotal)}</strong>
            </div>
            {discountPaise > 0 && (
              <div className="summary-line">
                <span>Coupon discount ({appliedCoupon?.code})</span>
                <strong className="ok-text">-{money(discountPaise)}</strong>
              </div>
            )}
            <div className="summary-line">
              <span>Delivery</span>
              <strong>{shippingPaise === 0 ? 'Free' : money(shippingPaise)}</strong>
            </div>
            {taxPaise > 0 && (
              <div className="summary-line">
                <span>Estimated tax ({(settings.tax_rate_bps / 100).toFixed(1)}%)</span>
                <strong>{money(taxPaise)}</strong>
              </div>
            )}
            {discountedSubtotal < settings.free_shipping_threshold_paise && (
              <p className="muted-copy">
                Add {money(settings.free_shipping_threshold_paise - discountedSubtotal)} more for free shipping.
              </p>
            )}
            <div className="summary-line summary-total">
              <strong>Total payable ({paymentMethod === 'cod' ? 'COD' : 'Order Request'})</strong>
              <strong>{money(totalPaise)}</strong>
            </div>
            <p className="muted-copy">
              <ShieldCheck size={15} style={{ verticalAlign: 'text-bottom' }} /> Final prices, coupon eligibility, and stock availability are verified atomically in PostgreSQL.
            </p>
          </aside>
        </div>
      )}
    </section>
  )
}
