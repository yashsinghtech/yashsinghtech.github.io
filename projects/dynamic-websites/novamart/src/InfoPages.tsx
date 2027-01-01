import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, CheckCircle2, Mail, MapPin, PackageSearch, Send, ShieldCheck, Truck } from 'lucide-react'
import { useAuth } from './auth'
import { contactSchema, paymentMethodLabel, paymentStatusLabel, type ContactFields } from './commerce'
import { money } from './data'
import { contactRepo, customerOrders, type Order } from './repositories'
import { useSeo } from './seo'

export function AboutPage() {
  useSeo({
    title: 'About NOVAMART',
    description: 'Learn about NOVAMART, our curated product standards, transparent COD & Order Request workflow, and data privacy.',
    path: '/about',
  })

  return (
    <section className="section">
      <div className="eyebrow">ABOUT THE STORE</div>
      <h2>Thoughtfully curated everyday essentials</h2>
      <p className="muted-copy" style={{ maxWidth: 720, marginTop: 10 }}>
        NOVAMART brings together electronics, fashion, home lighting, personal care, accessories, and training gear with transparent pricing in INR, real-time inventory verification, and a simple Cash on Delivery or Order Request workflow.
      </p>

      <div className="promo-strip" style={{ margin: '28px 0 0' }}>
        <div className="promo-item">
          <Truck size={20} />
          <div>
            <strong>Cash on Delivery &amp; Order Requests</strong>
            <small>No online payment required at checkout</small>
          </div>
        </div>
        <div className="promo-item">
          <ShieldCheck size={20} />
          <div>
            <strong>Verified Inventory &amp; Totals</strong>
            <small>Server-side stock checks prevent overselling</small>
          </div>
        </div>
        <div className="promo-item">
          <Mail size={20} />
          <div>
            <strong>Direct Support</strong>
            <small>Need help with an order? Reach out anytime</small>
          </div>
        </div>
      </div>

      <div className="hero-actions" style={{ marginTop: 28 }}>
        <Link className="primary" to="/shop">
          Explore the catalogue <ArrowRight size={16} />
        </Link>
        <Link className="secondary" to="/contact">
          Contact support
        </Link>
      </div>
    </section>
  )
}

export function ContactPage() {
  const { user, profile } = useAuth()
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  useSeo({
    title: 'Contact Support',
    description: 'Send a question about your NOVAMART order, shipping availability, or product catalogue.',
    path: '/contact',
  })

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFields>({
    resolver: zodResolver(contactSchema),
    values: {
      name: profile?.full_name ?? '',
      email: user?.email ?? '',
      subject: '',
      message: '',
    },
  })

  const onSubmit = async (values: ContactFields) => {
    setError('')
    try {
      await contactRepo.submit(values, user?.id ?? null)
      setSent(true)
      reset({ name: values.name, email: values.email, subject: '', message: '' })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send your message.')
    }
  }

  return (
    <section className="section">
      <div className="eyebrow">CUSTOMER SUPPORT</div>
      <h2>Contact NOVAMART</h2>
      <div className="checkout-layout">
        <div className="checkout-panel">
          {sent && (
            <div className="form-banner success" role="status">
              <CheckCircle2 size={18} />
              <div>
                <strong>Message received</strong>
                <p>Your inquiry has been logged for our store team.</p>
              </div>
            </div>
          )}
          {error && (
            <div className="form-banner error" role="alert">
              {error}
            </div>
          )}
          <form className="checkout-form" onSubmit={handleSubmit(onSubmit)} noValidate>
            <label>
              Your name
              <input type="text" {...register('name')} aria-invalid={!!errors.name} />
              {errors.name && <span role="alert">{errors.name.message}</span>}
            </label>
            <label>
              Email address
              <input type="email" {...register('email')} aria-invalid={!!errors.email} />
              {errors.email && <span role="alert">{errors.email.message}</span>}
            </label>
            <label>
              Subject
              <input type="text" placeholder="Order inquiry, sizing, or delivery question" {...register('subject')} aria-invalid={!!errors.subject} />
              {errors.subject && <span role="alert">{errors.subject.message}</span>}
            </label>
            <label>
              Message
              <textarea rows={4} {...register('message')} aria-invalid={!!errors.message} />
              {errors.message && <span role="alert">{errors.message.message}</span>}
            </label>
            <button className="primary" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Sending…' : 'Send message'} <Send size={16} />
            </button>
          </form>
        </div>

        <aside className="checkout-panel">
          <h3>Store information</h3>
          <p>
            <MapPin size={15} style={{ verticalAlign: 'text-bottom' }} /> Ships across India via standard courier partners.
          </p>
          <p>
            For order-specific updates or cancellations, you can also sign in to view your{' '}
            <Link className="inline-link" to="/orders">
              Order History
            </Link>{' '}
            or use the{' '}
            <Link className="inline-link" to="/track-order">
              Order Tracker
            </Link>
            .
          </p>
        </aside>
      </div>
    </section>
  )
}

export function TrackOrderPage() {
  const { user } = useAuth()
  const [orderNumber, setOrderNumber] = useState('')
  const [order, setOrder] = useState<Order | null>(null)
  const [searched, setSearched] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useSeo({
    title: 'Track Order',
    description: 'Track the status, courier details, and timeline of your NOVAMART order.',
    path: '/track-order',
  })

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) return
    setLoading(true)
    setError('')
    setSearched(true)
    try {
      const found = await customerOrders.findByNumber(user.id, orderNumber)
      setOrder(found)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to look up order.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="section">
      <div className="eyebrow">SHIPMENT &amp; STATUS</div>
      <h2>Track your order</h2>
      {!user ? (
        <div className="checkout-panel" style={{ marginTop: 18, maxWidth: 620 }}>
          <p>
            For your privacy, order tracking is protected by customer authentication so only you can view your order status and delivery address.
          </p>
          <Link className="primary" to="/login?redirect=%2Ftrack-order">
            Sign in to track your orders <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <div className="checkout-panel" style={{ marginTop: 18, maxWidth: 760 }}>
          <form className="newsletter-input-row" onSubmit={handleLookup}>
            <PackageSearch size={18} />
            <input
              required
              placeholder="Enter Order Number (e.g. NM-20270101-A1B2C3)"
              value={orderNumber}
              onChange={e => setOrderNumber(e.target.value)}
            />
            <button className="primary small" type="submit" disabled={loading}>
              {loading ? 'Searching…' : 'Track'}
            </button>
          </form>

          {error && (
            <div className="form-banner error" role="alert" style={{ marginTop: 14 }}>
              {error}
            </div>
          )}

          {searched && !loading && !order && !error && (
            <p className="muted-copy" style={{ marginTop: 14 }}>
              No order matching <strong>{orderNumber}</strong> was found on your account.
            </p>
          )}

          {order && (
            <div style={{ marginTop: 20 }}>
              <div className="order-row-top">
                <div>
                  <span className="product-meta">ORDER #{order.order_number}</span>
                  <h3>{money(order.total_paise)}</h3>
                </div>
                <span className={`status-badge status-${order.status}`}>{order.status.replaceAll('_', ' ')}</span>
              </div>
              <p className="muted-copy" style={{ marginTop: 8 }}>
                {paymentMethodLabel(order.payment_method)} · {paymentStatusLabel(order.payment_status)}
              </p>
              {order.tracking_number && (
                <p className="checkout-notice" style={{ marginTop: 10 }}>
                  Courier: <strong>{order.shipping_provider || 'Assigned carrier'}</strong> · Tracking #:{' '}
                  <strong>{order.tracking_number}</strong>
                </p>
              )}
              <div className="timeline-list" style={{ marginTop: 16 }}>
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
              <div style={{ marginTop: 16 }}>
                <Link className="inline-link" to={`/orders/${order.id}`}>
                  Open full order details <ArrowRight size={15} />
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
