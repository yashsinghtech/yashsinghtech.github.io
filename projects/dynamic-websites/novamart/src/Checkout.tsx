import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, ClipboardList } from 'lucide-react'
import { checkoutSchema, type CheckoutFields } from './commerce'
import { useCart } from './cart'
import { money } from './data'

// Review stays in memory. No order is submitted by this preview.
export function Checkout() {
  const { lines, subtotal } = useCart()
  const [review, setReview] = useState<CheckoutFields | null>(null)
  const { register, handleSubmit, formState: { errors } } = useForm<CheckoutFields>({
    resolver: zodResolver(checkoutSchema), defaultValues: { name: '', email: '', phone: '', address: '' },
  })
  return <section className="section">
    <Link className="inline-link" to="/cart"><ArrowLeft size={17}/> Back to cart</Link>
    <div className="eyebrow" style={{ marginTop: 24 }}>FICTIONAL DEMONSTRATION</div>
    <h2>Demo checkout</h2>
    {!lines.length ? <div className="empty">Your cart is empty. <Link className="inline-link" to="/shop">Browse products</Link></div>
      : <div className="checkout-layout">
        <div className="checkout-panel">
          {review ? <>
            <h3>Review details</h3>
            <p>{review.name} · {review.email}</p><p>{review.phone}</p><p>{review.address}</p>
            <p className="checkout-notice">Order submission is unavailable until the demo backend is complete. No order has been placed.</p>
            <button className="secondary" onClick={() => setReview(null)}>Edit details</button>
          </> : <form className="checkout-form" onSubmit={handleSubmit(setReview)} noValidate>
            <h3>Delivery details</h3>
            <p>Use fictional details for this demonstration. No payment information is requested.</p>
            <label>Name<input autoComplete="off" {...register('name')} aria-invalid={!!errors.name}/>{errors.name && <span role="alert">{errors.name.message}</span>}</label>
            <label>Email<input type="email" autoComplete="off" {...register('email')} aria-invalid={!!errors.email}/>{errors.email && <span role="alert">{errors.email.message}</span>}</label>
            <label>Mobile number<input type="tel" autoComplete="off" {...register('phone')} aria-invalid={!!errors.phone}/>{errors.phone && <span role="alert">{errors.phone.message}</span>}</label>
            <label>Demo address<textarea rows={3} autoComplete="off" {...register('address')} aria-invalid={!!errors.address}/>{errors.address && <span role="alert">{errors.address.message}</span>}</label>
            <button className="primary" type="submit">Review demo details <ClipboardList size={17}/></button>
          </form>}
        </div>
        <aside className="checkout-panel"><h3>Order summary</h3>
          {lines.map(({ product, quantity }) => <div className="summary-line" key={product.id}><span>{product.name} × {quantity}</span><strong>{money(product.price_paise * quantity)}</strong></div>)}
          <div className="summary-line summary-total"><strong>Estimated subtotal</strong><strong>{money(subtotal)}</strong></div>
          <p>Prices and availability require confirmation by the demo backend.</p>
        </aside>
      </div>}
  </section>
}
