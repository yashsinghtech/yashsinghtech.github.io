import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { getStoreSettings, type StoreSettings } from './data'
import { useSeo } from './seo'

const policies: Record<string, { eyebrow: string; title: string; points: string[] }> = {
  shipping: {
    eyebrow: 'STORE POLICY',
    title: 'Shipping & Delivery',
    points: [
      'Orders meeting the free-shipping threshold (₹999+ by default) qualify for complimentary delivery.',
      'Orders below the threshold carry a flat shipping fee calculated transparently at checkout from live store settings.',
      'Inventory is reserved atomically in PostgreSQL when an order is placed so in-stock items are never oversold.',
      'When your order ships, the tracking number and courier name appear on your Order Detail and Track Order pages.',
    ],
  },
  returns: {
    eyebrow: 'STORE POLICY',
    title: 'Cancellations & Refunds',
    points: [
      'Orders in Pending, Confirmed, Processing, or Packed status can be cancelled directly from your Order Detail page.',
      'Cancelling or rejecting an eligible order atomically restores reserved inventory to the catalogue.',
      'Because NOVAMART operates on Cash on Delivery (COD) and Order Request checkout without online prepayment, no online refund transfer is required for cancelled uncollected orders.',
    ],
  },
  privacy: {
    eyebrow: 'LEGAL & SECURITY',
    title: 'Privacy & Data Isolation',
    points: [
      'Customer profiles, saved addresses, carts, wishlists, and orders are protected by PostgreSQL Row Level Security.',
      'Customers can read and update only their own records; administrators operate under verified database role checks.',
      'NOVAMART never collects payment card numbers, UPI PINs, or banking passwords.',
    ],
  },
  terms: {
    eyebrow: 'LEGAL',
    title: 'Terms & Conditions',
    points: [
      'Orders placed via Cash on Delivery (COD) or Order Request are subject to store confirmation and stock availability.',
      'All pricing in INR, coupon discounts, shipping charges, and totals are calculated authoritatively on the server.',
      'Store administrators reserve the right to reject or cancel unfulfilled orders with automatic inventory restoration.',
    ],
  },
}

export function PolicyPage() {
  const { slug = 'shipping' } = useParams()
  const policy = policies[slug] ?? policies.shipping
  const [settings, setSettings] = useState<StoreSettings | null>(null)

  useEffect(() => {
    let active = true
    getStoreSettings()
      .then(res => {
        if (active) setSettings(res)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const customNote = settings?.policy_content?.[slug]?.trim()

  useSeo({
    title: policy.title,
    description: customNote || policy.points[0],
    path: `/policies/${slug}`,
  })

  return (
    <section className="section">
      <Link className="inline-link" to="/">
        <ArrowLeft size={17} /> Back to store
      </Link>
      <div className="checkout-panel" style={{ marginTop: 22, maxWidth: 820 }}>
        <div className="eyebrow">{policy.eyebrow}</div>
        <h2 style={{ marginTop: 8 }}>{policy.title}</h2>
        {customNote && (
          <p style={{ marginTop: 14, whiteSpace: 'pre-line', lineHeight: 1.7 }}>
            {customNote}
          </p>
        )}
        <ul className="policy-list">
          {policy.points.map(point => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      </div>
    </section>
  )
}
