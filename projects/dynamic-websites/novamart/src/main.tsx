import { StrictMode, Suspense, lazy, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Link, NavLink, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Compass,
  Headphones,
  Heart,
  LayoutGrid,
  Mail,
  Menu,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  User,
  X,
} from 'lucide-react'
import { AuthProvider, RequireAdmin, RequireAuth, useAuth } from './auth'
import { CartProvider, useCart } from './cart'
import { FREE_SHIPPING_THRESHOLD_PAISE, lineKey, lineMaxStock, lineUnitPricePaise, shippingFeePaise } from './commerce'
import {
  getCategories,
  getHomeCollections,
  getProduct,
  getProducts,
  getStoreSettings,
  imageUrl,
  money,
  type Category,
  type Product,
  type ProductFilters,
  type ProductVariant,
  type StoreSettings,
} from './data'
import { ProductGallery } from './ProductGallery'
import { newsletterRepo } from './repositories'
import { useSeo } from './seo'
import { WishlistProvider, useWishlist } from './wishlist'
import './style.css'

const AdminDashboard = lazy(() => import('./AdminDashboard').then(m => ({ default: m.AdminDashboard })))
const AccountPage = lazy(() => import('./AccountPages').then(m => ({ default: m.AccountPage })))
const OrdersPage = lazy(() => import('./AccountPages').then(m => ({ default: m.OrdersPage })))
const OrderDetailPage = lazy(() => import('./AccountPages').then(m => ({ default: m.OrderDetailPage })))
const WishlistPage = lazy(() => import('./AccountPages').then(m => ({ default: m.WishlistPage })))
const LoginPage = lazy(() => import('./AuthPages').then(m => ({ default: m.LoginPage })))
const RegisterPage = lazy(() => import('./AuthPages').then(m => ({ default: m.RegisterPage })))
const ForgotPasswordPage = lazy(() => import('./AuthPages').then(m => ({ default: m.ForgotPasswordPage })))
const ResetPasswordPage = lazy(() => import('./AuthPages').then(m => ({ default: m.ResetPasswordPage })))
const Checkout = lazy(() => import('./Checkout').then(m => ({ default: m.Checkout })))
const AboutPage = lazy(() => import('./InfoPages').then(m => ({ default: m.AboutPage })))
const ContactPage = lazy(() => import('./InfoPages').then(m => ({ default: m.ContactPage })))
const TrackOrderPage = lazy(() => import('./InfoPages').then(m => ({ default: m.TrackOrderPage })))
const PolicyPage = lazy(() => import('./PolicyPages').then(m => ({ default: m.PolicyPage })))

function Brand() {
  return (
    <Link to="/" className="brand" aria-label="NOVAMART home">
      <img src={import.meta.env.BASE_URL + 'mark.svg'} alt="" />
      <span>
        NOVA<span>MART</span>
      </span>
    </Link>
  )
}

function Header() {
  const { count } = useCart()
  const { user, isAdmin } = useAuth()
  const { items: wishlistItems } = useWishlist()
  const [announcement, setAnnouncement] = useState(true)
  const [menu, setMenu] = useState(false)
  const [search, setSearch] = useState('')
  const navigate = useNavigate()

  const submitSearch = () => {
    navigate('/shop?' + new URLSearchParams({ q: search }))
    setMenu(false)
  }

  return (
    <header>
      {announcement && (
        <div className="announcement">
          <Sparkles size={15} />
          <span>Free shipping over ₹999 · Cash on Delivery (COD) &amp; Order Request checkout</span>
          <button aria-label="Dismiss announcement" onClick={() => setAnnouncement(false)}>
            <X size={16} />
          </button>
        </div>
      )}
      <div className="nav-wrap">
        <Brand />
        <nav className={menu ? 'nav open' : 'nav'} aria-label="Main navigation">
          <NavLink to="/" end onClick={() => setMenu(false)}>
            Home
          </NavLink>
          <NavLink to="/shop" onClick={() => setMenu(false)}>
            Shop
          </NavLink>
          <NavLink to="/categories" onClick={() => setMenu(false)}>
            Categories
          </NavLink>
          <NavLink to="/about" onClick={() => setMenu(false)}>
            About
          </NavLink>
          <NavLink to="/contact" onClick={() => setMenu(false)}>
            Contact
          </NavLink>
          {user && (
            <NavLink to="/orders" onClick={() => setMenu(false)}>
              Orders
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin" onClick={() => setMenu(false)}>
              Admin
            </NavLink>
          )}
        </nav>
        <div className="nav-actions">
          <form
            className="search-box"
            onSubmit={e => {
              e.preventDefault()
              submitSearch()
            }}
          >
            <Search size={18} />
            <input
              aria-label="Search products"
              placeholder="Search products or SKU"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            <button className="search-submit" aria-label="Search" type="submit">
              <ArrowRight size={16} />
            </button>
          </form>
          <Link className="icon-link" to="/wishlist" aria-label={`Wishlist, ${wishlistItems.length} saved`}>
            <Heart size={20} />
            {user && wishlistItems.length > 0 && <b>{wishlistItems.length}</b>}
          </Link>
          <Link
            className="icon-link"
            to={user ? '/account' : '/login'}
            aria-label={user ? 'Customer account' : 'Sign in'}
          >
            <User size={20} />
          </Link>
          <Link className="cart-link" to="/cart" aria-label={`Shopping cart, ${count} items`}>
            <ShoppingBag size={22} />
            <b>{count}</b>
          </Link>
          <button
            className="menu-toggle"
            aria-label={menu ? 'Close menu' : 'Open menu'}
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      <div className="mobile-search">
        <form
          onSubmit={e => {
            e.preventDefault()
            submitSearch()
          }}
        >
          <input
            aria-label="Search products"
            placeholder="Search products or SKU"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <button aria-label="Search">
            <Search size={18} />
          </button>
        </form>
      </div>
    </header>
  )
}

function Hero() {
  return (
    <section className="hero">
      <div className="hero-copy">
        <div className="eyebrow">
          <span className="dot" /> THE NOVAMART EDIT
        </div>
        <h1>
          Discover more.
          <br />
          <em>Shop smarter.</em>
        </h1>
        <p>Explore a thoughtfully curated world of everyday essentials, from tech and style to home and wellness.</p>
        <div className="hero-actions">
          <Link className="primary" to="/shop">
            Shop now <ArrowRight size={19} />
          </Link>
          <Link className="secondary" to="/categories">
            <LayoutGrid size={18} /> Explore categories
          </Link>
        </div>
        <div className="hero-note">
          <span className="note-icon">
            <Compass size={19} />
          </span>
          <span>
            Curated discovery <small>One place, many categories</small>
          </span>
        </div>
      </div>
      <div className="hero-image">
        <img src={import.meta.env.BASE_URL + 'images/headphones.jpg'} alt="Studio headphones on a warm yellow backdrop" />
        <div className="image-tag">
          <Headphones size={20} />
          <span>
            Everyday edit<small>Studio audio &amp; essentials</small>
          </span>
        </div>
        <span className="image-index">01 / 06</span>
      </div>
    </section>
  )
}

function PromoStrip() {
  return (
    <section className="promo-strip" aria-label="Store highlights">
      <div className="promo-item">
        <Truck size={18} />
        <div>
          <strong>Free shipping over ₹999</strong>
          <small>Flat ₹79 delivery below threshold</small>
        </div>
      </div>
      <div className="promo-item">
        <ShieldCheck size={18} />
        <div>
          <strong>Cash on Delivery &amp; Order Requests</strong>
          <small>No online payment required at checkout</small>
        </div>
      </div>
      <div className="promo-item">
        <Sparkles size={18} />
        <div>
          <strong>Account &amp; wishlist sync</strong>
          <small>Guest carts merge seamlessly on sign-in</small>
        </div>
      </div>
    </section>
  )
}

function AsyncState({
  loading,
  error,
  retry,
  children,
}: {
  loading: boolean
  error: string
  retry: () => void
  children: ReactNode
}) {
  if (loading)
    return (
      <div className="skeleton-grid" aria-label="Loading">
        <i />
        <i />
        <i />
      </div>
    )
  if (error)
    return (
      <div className="state">
        <CircleAlert size={22} />
        <div>
          <strong>Collection unavailable</strong>
          <p>{error}</p>
          <button className="text-button" onClick={retry}>
            Try again <ArrowRight size={15} />
          </button>
        </div>
      </div>
    )
  return <>{children}</>
}

function useCategories() {
  const [items, setItems] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    getCategories()
      .then(data => {
        if (active) setItems(data)
      })
      .catch(e => {
        if (active) setError(e.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [attempt])

  return { items, loading, error, retry: () => setAttempt(n => n + 1) }
}

function Categories({ standalone = false }: { standalone?: boolean }) {
  useSeo(
    standalone
      ? {
          title: 'Categories',
          description: 'Browse NOVAMART product categories across electronics, fashion, home, beauty, accessories, and sports.',
          path: '/categories',
        }
      : {
          title: 'NOVAMART | Discover More. Shop Smarter.',
          description: 'Explore curated electronics, fashion, home lighting, personal care, accessories, and training gear with Cash on Delivery.',
          path: '/',
          structuredData: {
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: 'NOVAMART',
            url: typeof window !== 'undefined' ? window.location.origin : '',
          },
        },
  )

  const cats = useCategories()
  return (
    <section className="section">
      <div className="section-heading">
        <div>
          <div className="eyebrow">BROWSE THE STORE</div>
          <h2>Shop by category</h2>
        </div>
        {!standalone && (
          <Link className="inline-link" to="/categories">
            All categories <ArrowRight size={17} />
          </Link>
        )}
      </div>
      <AsyncState {...cats}>
        {cats.items.length ? (
          <div className="category-grid">
            {cats.items.map(cat => (
              <Link className="category-card" key={cat.id} to={`/shop?category=${encodeURIComponent(cat.id)}`}>
                {cat.image_url && <img src={imageUrl(cat.image_url)} alt={cat.name} loading="lazy" />}
                <strong>{cat.name}</strong>
                <ArrowRight size={17} />
              </Link>
            ))}
          </div>
        ) : (
          <p className="empty">No categories have been added yet.</p>
        )}
      </AsyncState>
    </section>
  )
}

function ProductCard({ product }: { product: Product }) {
  const { add } = useCart()
  const { hasProduct, toggle } = useWishlist()
  const [added, setAdded] = useState(false)
  const saved = hasProduct(product.id)

  useEffect(() => {
    if (!added) return
    const timer = setTimeout(() => setAdded(false), 1800)
    return () => clearTimeout(timer)
  }, [added])

  return (
    <article className="product-card">
      <div className="product-photo-wrap">
        <Link to={`/product/${encodeURIComponent(product.slug)}`} className="product-photo">
          {product.image_url ? (
            <img src={imageUrl(product.image_url)} alt={product.name} loading="lazy" />
          ) : (
            <span>No image</span>
          )}
        </Link>
        <button
          type="button"
          className={saved ? 'wishlist-fab active' : 'wishlist-fab'}
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          aria-pressed={saved}
          onClick={() => void toggle(product.id)}
        >
          <Heart size={16} fill={saved ? 'currentColor' : 'none'} />
        </button>
      </div>
      <div className="product-body">
        <div className="product-meta">
          {product.brand ? `${product.brand} · ` : product.sku ? `${product.sku} · ` : ''}
          {product.stock_quantity > 0 ? 'IN STOCK' : 'SOLD OUT'}
        </div>
        <Link to={`/product/${encodeURIComponent(product.slug)}`}>
          <h3>{product.name}</h3>
        </Link>
        <div className="price-row">
          <strong>{money(product.price_paise)}</strong>
          {product.compare_at_price_paise && product.compare_at_price_paise > product.price_paise ? (
            <del>{money(product.compare_at_price_paise)}</del>
          ) : null}
        </div>
        <button
          className="primary small"
          disabled={!product.stock_quantity}
          onClick={() => setAdded(add(product, 1))}
        >
          {added ? (
            <>
              <Check size={16} /> Added
            </>
          ) : (
            <>
              <Plus size={16} /> Add to cart
            </>
          )}
        </button>
      </div>
    </article>
  )
}

function HomeShowcase() {
  const [data, setData] = useState<{
    featured: Product[]
    bestSellers: Product[]
    latest: Product[]
    recommended: Product[]
  } | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    getHomeCollections()
      .then(res => {
        if (active) setData(res)
      })
      .catch(e => {
        if (active) setError(e.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [attempt])

  return (
    <>
      <section className="section">
        <div className="section-heading">
          <div>
            <div className="eyebrow">CURATED HIGHLIGHTS</div>
            <h2>Featured products</h2>
          </div>
          <Link className="inline-link" to="/shop">
            View all products <ArrowRight size={17} />
          </Link>
        </div>
        <AsyncState loading={loading} error={error} retry={() => setAttempt(n => n + 1)}>
          {data?.featured.length ? (
            <div className="product-grid">
              {data.featured.map(p => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <p className="empty">No featured products available.</p>
          )}
        </AsyncState>
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <div className="eyebrow">CUSTOMER FAVORITES</div>
            <h2>Best sellers</h2>
          </div>
          <Link className="inline-link" to="/shop?sort=popular">
            Shop best sellers <ArrowRight size={17} />
          </Link>
        </div>
        <AsyncState loading={loading} error={error} retry={() => setAttempt(n => n + 1)}>
          {data?.bestSellers.length ? (
            <div className="product-grid">
              {data.bestSellers.map(p => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <p className="empty">No best sellers available yet.</p>
          )}
        </AsyncState>
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <div className="eyebrow">JUST ARRIVED</div>
            <h2>Latest additions</h2>
          </div>
          <Link className="inline-link" to="/shop?sort=new">
            See latest <ArrowRight size={17} />
          </Link>
        </div>
        <AsyncState loading={loading} error={error} retry={() => setAttempt(n => n + 1)}>
          {data?.latest.length ? (
            <div className="product-grid">
              {data.latest.map(p => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <p className="empty">No recent arrivals available.</p>
          )}
        </AsyncState>
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <div className="eyebrow">PICKED FOR YOU</div>
            <h2>Recommended products</h2>
          </div>
          <Link className="inline-link" to="/shop">
            Explore full catalogue <ArrowRight size={17} />
          </Link>
        </div>
        <AsyncState loading={loading} error={error} retry={() => setAttempt(n => n + 1)}>
          {data?.recommended.length ? (
            <div className="product-grid">
              {data.recommended.map(p => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <p className="empty">Recommendations will appear once more products are published.</p>
          )}
        </AsyncState>
      </section>
    </>
  )
}

function NewsletterSection() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setStatus('submitting')
    setMessage('')
    try {
      const outcome = await newsletterRepo.subscribe(email)
      setStatus('success')
      setMessage(
        outcome === 'already_subscribed'
          ? 'This email is already subscribed to NOVAMART updates.'
          : 'Subscribed! Thank you for joining the NOVAMART dispatch.',
      )
      setEmail('')
    } catch (err) {
      setStatus('error')
      setMessage(err instanceof Error ? err.message : 'Unable to subscribe right now.')
    }
  }

  return (
    <section className="section">
      <div className="newsletter-card">
        <div>
          <div className="eyebrow">STAY UPDATED</div>
          <h2>Get new collection drops</h2>
          <p className="muted-copy">Receive occasional catalogue highlights and restock updates.</p>
        </div>
        <form className="newsletter-form" onSubmit={handleSubmit} noValidate>
          <div className="newsletter-input-row">
            <Mail size={18} />
            <input
              type="email"
              required
              aria-label="Email address for newsletter"
              placeholder="you@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
            <button className="primary" type="submit" disabled={status === 'submitting'}>
              {status === 'submitting' ? 'Joining…' : 'Subscribe'}
            </button>
          </div>
          {message && (
            <p className={status === 'error' ? 'newsletter-msg error' : 'newsletter-msg ok'} role="status">
              {message}
            </p>
          )}
        </form>
      </div>
    </section>
  )
}

function ProductList() {
  useSeo({
    title: 'Shop All Products',
    description: 'Search and filter the full NOVAMART product catalogue by category, price, availability, and popularity.',
    path: '/shop',
  })

  const [params, setParams] = useSearchParams()
  const cats = useCategories()
  const filters: ProductFilters = {
    search: params.get('q') || '',
    category: params.get('category') || '',
    min: Math.max(0, Number(params.get('min')) || 0),
    max: Math.max(0, Number(params.get('max')) || 0),
    stock: params.get('stock') === '1',
    sort: params.get('sort') || 'new',
    page: Math.max(1, Math.floor(Number(params.get('page')) || 1)),
  }
  const key = params.toString()
  const [items, setItems] = useState<Product[]>([])
  const [count, setCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    const current = new URLSearchParams(key)
    const f: ProductFilters = {
      search: current.get('q') || '',
      category: current.get('category') || '',
      min: Math.max(0, Number(current.get('min')) || 0),
      max: Math.max(0, Number(current.get('max')) || 0),
      stock: current.get('stock') === '1',
      sort: current.get('sort') || 'new',
      page: Math.max(1, Math.floor(Number(current.get('page')) || 1)),
    }
    setLoading(true)
    setError('')
    getProducts(f)
      .then(result => {
        if (active) {
          setItems(result.items)
          setCount(result.count)
        }
      })
      .catch(e => {
        if (active) setError(e.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [key, attempt])

  function change(name: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(name, value)
    else next.delete(name)
    if (name !== 'page') next.delete('page')
    setParams(next)
  }

  return (
    <section className="section">
      <div className="section-heading">
        <div>
          <div className="eyebrow">STORE COLLECTION</div>
          <h2>Shop products</h2>
        </div>
        <span className="muted-copy">{count} items</span>
      </div>
      <div className="filters">
        <label>
          Search
          <input value={filters.search} onChange={e => change('q', e.target.value)} placeholder="Name, SKU, brand" />
        </label>
        <label>
          Category
          <select value={filters.category} onChange={e => change('category', e.target.value)}>
            <option value="">All categories</option>
            {cats.items.map(c => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Min ₹
          <input type="number" min="0" value={params.get('min') || ''} onChange={e => change('min', e.target.value)} />
        </label>
        <label>
          Max ₹
          <input type="number" min="0" value={params.get('max') || ''} onChange={e => change('max', e.target.value)} />
        </label>
        <label>
          Sort
          <select value={filters.sort} onChange={e => change('sort', e.target.value)}>
            <option value="new">Newest</option>
            <option value="popular">Most popular</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
          </select>
        </label>
        <label className="check-label">
          <input
            type="checkbox"
            checked={filters.stock}
            onChange={e => change('stock', e.target.checked ? '1' : '')}
          />{' '}
          In stock only
        </label>
        <button className="text-button" onClick={() => setParams({})}>
          Clear filters
        </button>
      </div>
      <AsyncState loading={loading} error={error} retry={() => setAttempt(n => n + 1)}>
        {items.length ? (
          <div className="product-grid">
            {items.map(p => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <div className="empty">No products match this collection. Try another filter.</div>
        )}
        {count > 12 && (
          <div className="pagination">
            <button disabled={filters.page <= 1} onClick={() => change('page', String(filters.page - 1))}>
              <ChevronLeft size={16} /> Previous
            </button>
            <span>
              Page {filters.page} of {Math.ceil(count / 12)}
            </span>
            <button disabled={filters.page * 12 >= count} onClick={() => change('page', String(filters.page + 1))}>
              Next <ChevronRight size={16} />
            </button>
          </div>
        )}
      </AsyncState>
    </section>
  )
}

function ProductDetail() {
  const { slug = '' } = useParams()
  const { add } = useCart()
  const { hasProduct, toggle } = useWishlist()
  const [product, setProduct] = useState<Product | null>(null)
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    setQuantity(1)
    setAdded(false)
    getProduct(slug)
      .then(p => {
        if (!active) return
        setProduct(p)
        const variants = p?.product_variants ?? []
        const firstAvailable = variants.find(v => v.stock_quantity > 0) ?? variants[0] ?? null
        setSelectedVariant(firstAvailable)
      })
      .catch(e => {
        if (active) setError(e.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [slug, attempt])

  const activePrice = selectedVariant ? selectedVariant.price_paise : product?.price_paise ?? 0
  const activeCompare = selectedVariant ? selectedVariant.compare_at_price_paise : product?.compare_at_price_paise ?? null
  const activeStock = selectedVariant ? selectedVariant.stock_quantity : product?.stock_quantity ?? 0
  const activeSku = selectedVariant ? selectedVariant.sku : product?.sku
  const saved = product ? hasProduct(product.id) : false

  useSeo({
    title: product ? product.seo_title || product.name : 'Product Details',
    description: product ? product.seo_description || product.short_description || product.description.slice(0, 155) : 'View NOVAMART product details.',
    path: `/product/${slug}`,
    ogType: 'product',
    ogImage: product?.image_url ? imageUrl(product.image_url) : undefined,
    structuredData: product
      ? [
          {
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: product.name,
            sku: activeSku || product.slug,
            description: product.description,
            brand: product.brand ? { '@type': 'Brand', name: product.brand } : undefined,
            offers: {
              '@type': 'Offer',
              priceCurrency: 'INR',
              price: (activePrice / 100).toFixed(2),
              availability: activeStock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
            },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${window.location.origin}${import.meta.env.BASE_URL}#/` },
              { '@type': 'ListItem', position: 2, name: 'Shop', item: `${window.location.origin}${import.meta.env.BASE_URL}#/shop` },
              { '@type': 'ListItem', position: 3, name: product.name },
            ],
          },
        ]
      : undefined,
  })

  return (
    <section className="section">
      <Link className="inline-link" to="/shop">
        <ArrowLeft size={17} /> Back to shop
      </Link>
      <AsyncState loading={loading} error={error} retry={() => setAttempt(n => n + 1)}>
        {product ? (
          <>
            <div className="detail">
              <ProductGallery key={product.id} product={product} />
              <div>
                <div className="eyebrow">
                  {product.brand ? `${product.brand} · ` : ''}
                  {activeSku ? `SKU: ${activeSku}` : 'NOVAMART CATALOGUE'} · {activeStock > 0 ? 'IN STOCK' : 'OUT OF STOCK'}
                </div>
                <h1>{product.name}</h1>
                <div className="price-row" style={{ marginBottom: 12 }}>
                  <h2>{money(activePrice)}</h2>
                  {activeCompare && activeCompare > activePrice ? <del>{money(activeCompare)}</del> : null}
                </div>
                {product.short_description && <p style={{ fontWeight: 600, color: '#2b2d42' }}>{product.short_description}</p>}
                <p>{product.description}</p>

                {product.product_variants && product.product_variants.length > 0 && (
                  <div className="variant-picker">
                    <strong>Select option:</strong>
                    <div className="variant-pills">
                      {product.product_variants.map(variant => (
                        <button
                          key={variant.id}
                          type="button"
                          className={selectedVariant?.id === variant.id ? 'variant-pill selected' : 'variant-pill'}
                          onClick={() => {
                            setSelectedVariant(variant)
                            setQuantity(1)
                          }}
                        >
                          {variant.name} {variant.stock_quantity === 0 ? '(Sold out)' : ''}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <p>Available stock: {activeStock}</p>
                {(product.weight_grams || product.dimensions_cm) && (
                  <small>
                    {product.weight_grams ? `Weight: ${product.weight_grams}g` : ''}
                    {product.weight_grams && product.dimensions_cm ? ' · ' : ''}
                    {product.dimensions_cm ? `Dimensions: ${product.dimensions_cm}` : ''}
                  </small>
                )}

                <div className="quantity">
                  <button aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity(n => n - 1)}>
                    <Minus size={16} />
                  </button>
                  {quantity}
                  <button aria-label="Increase quantity" disabled={quantity >= activeStock} onClick={() => setQuantity(n => n + 1)}>
                    <Plus size={16} />
                  </button>
                </div>
                <div className="hero-actions">
                  <button className="primary" disabled={activeStock <= 0} onClick={() => setAdded(add(product, quantity, selectedVariant))}>
                    {added ? 'Added to cart' : activeStock > 0 ? 'Add to cart' : 'Out of stock'} <ShoppingBag size={18} />
                  </button>
                  <button type="button" className="secondary" aria-pressed={saved} onClick={() => void toggle(product.id)}>
                    <Heart size={18} fill={saved ? 'currentColor' : 'none'} /> {saved ? 'Saved in wishlist' : 'Save to wishlist'}
                  </button>
                </div>
              </div>
            </div>
            <RelatedProducts key={product.id} product={product} />
          </>
        ) : (
          <p className="empty">Product not found.</p>
        )}
      </AsyncState>
    </section>
  )
}

function RelatedProducts({ product }: { product: Product }) {
  const [items, setItems] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    getProducts({ search: '', category: product.category_id, min: 0, max: 0, stock: false, sort: 'new', page: 1 })
      .then(result => {
        if (active) setItems(result.items.filter(item => item.id !== product.id).slice(0, 4))
      })
      .catch(e => {
        if (active) setError(e.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [product.id, product.category_id, attempt])

  return (
    <div className="related-products">
      <div className="section-heading">
        <div>
          <div className="eyebrow">CONTINUE EXPLORING</div>
          <h2>Related products</h2>
        </div>
        <Link className="inline-link" to={`/shop?category=${encodeURIComponent(product.category_id)}`}>
          View category <ArrowRight size={17} />
        </Link>
      </div>
      <AsyncState loading={loading} error={error} retry={() => setAttempt(n => n + 1)}>
        {items.length ? (
          <div className="product-grid">
            {items.map(item => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        ) : (
          <p className="empty">No related products are available.</p>
        )}
      </AsyncState>
    </div>
  )
}

function Cart() {
  useSeo({
    title: 'Shopping Cart',
    description: 'Review your selected NOVAMART items before placing a Cash on Delivery or Order Request order.',
    path: '/cart',
    noindex: true,
  })

  const { lines, update, remove, subtotal, loading } = useCart()
  const shipping = shippingFeePaise(subtotal)
  const total = subtotal + shipping

  return (
    <section className="section">
      <div className="eyebrow">YOUR SELECTION</div>
      <h2>Shopping cart</h2>
      {loading ? (
        <div className="skeleton-grid">
          <i />
          <i />
        </div>
      ) : lines.length ? (
        <>
          <div className="cart-lines">
            {lines.map(line => {
              const { product, variant, quantity } = line
              const unitPrice = lineUnitPricePaise(line)
              const maxStock = lineMaxStock(line)
              return (
                <article className="cart-line" key={lineKey(product.id, variant?.id)}>
                  {product.image_url && <img src={imageUrl(product.image_url)} alt="" />}
                  <div>
                    <Link to={`/product/${product.slug}`}>
                      <h3>{product.name}</h3>
                    </Link>
                    {variant && <small>Option: {variant.name}</small>}
                    <p>
                      {money(unitPrice)} each · Line total: <strong>{money(unitPrice * quantity)}</strong>
                    </p>
                  </div>
                  <div className="quantity">
                    <button aria-label="Decrease quantity" onClick={() => update(product.id, quantity - 1, variant?.id ?? null)}>
                      <Minus size={16} />
                    </button>
                    {quantity}
                    <button
                      aria-label="Increase quantity"
                      disabled={quantity >= maxStock}
                      onClick={() => update(product.id, quantity + 1, variant?.id ?? null)}
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                  <button
                    className="remove"
                    aria-label={`Remove ${product.name}`}
                    onClick={() => {
                      if (window.confirm('Remove this item from your cart?')) remove(product.id, variant?.id ?? null)
                    }}
                  >
                    <Trash2 size={18} />
                  </button>
                </article>
              )
            })}
          </div>
          <div className="cart-summary">
            <div className="summary-line">
              <span>Subtotal</span>
              <strong>{money(subtotal)}</strong>
            </div>
            <div className="summary-line">
              <span>Estimated shipping</span>
              <strong>{shipping === 0 ? 'Free' : money(shipping)}</strong>
            </div>
            <div className="summary-line summary-total">
              <strong>Estimated total</strong>
              <strong>{money(total)}</strong>
            </div>
            {subtotal < FREE_SHIPPING_THRESHOLD_PAISE && (
              <p>Add {money(FREE_SHIPPING_THRESHOLD_PAISE - subtotal)} more for complimentary delivery.</p>
            )}
            <p>Available checkout options: Cash on Delivery (COD) and Order Request (no online payment required).</p>
            <div className="hero-actions">
              <Link className="primary" to="/checkout">
                Proceed to checkout <ArrowRight size={16} />
              </Link>
              <Link className="secondary" to="/shop">
                Continue shopping
              </Link>
            </div>
          </div>
        </>
      ) : (
        <div className="empty">
          <ShoppingBag size={30} />
          <h3>Your cart is empty</h3>
          <Link className="primary" to="/shop">
            Browse products <ArrowRight size={17} />
          </Link>
        </div>
      )}
    </section>
  )
}

function NotFoundPage() {
  useSeo({
    title: 'Page Not Found',
    description: 'The requested NOVAMART page could not be found.',
    path: '/404',
    noindex: true,
  })
  return (
    <section className="section">
      <h2>Page not found</h2>
      <p className="muted-copy" style={{ margin: '10px 0 18px' }}>
        The page you requested does not exist or may have moved.
      </p>
      <Link className="primary" to="/">
        Return home
      </Link>
    </section>
  )
}

function Footer() {
  const { user } = useAuth()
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

  const socialEntries = Object.entries(settings?.social_links ?? {}).filter(
    ([, url]) => typeof url === 'string' && /^https?:\/\//i.test(url.trim()),
  )

  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div>
          <Brand />
          <p className="muted-copy" style={{ marginTop: 10 }}>
            Multi-category e-commerce storefront powered by React, TypeScript, and Supabase PostgreSQL. Cash on Delivery &amp; Order Request checkout — no online payment required.
          </p>
          {socialEntries.length > 0 && (
            <div className="footer-links" style={{ marginTop: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              {socialEntries.map(([network, url]) => (
                <a key={network} href={url} target="_blank" rel="noopener noreferrer">
                  {network.toUpperCase()}
                </a>
              ))}
            </div>
          )}
        </div>
        <div>
          <strong>Shop</strong>
          <nav className="footer-links" aria-label="Shop footer links">
            <Link to="/shop">All products</Link>
            <Link to="/categories">Categories</Link>
            <Link to="/cart">Shopping cart</Link>
            <Link to="/wishlist">Wishlist</Link>
          </nav>
        </div>
        <div>
          <strong>Customer &amp; Support</strong>
          <nav className="footer-links" aria-label="Account footer links">
            <Link to={user ? '/account' : '/login'}>{user ? 'My account' : 'Sign in'}</Link>
            <Link to="/orders">Order history</Link>
            <Link to="/track-order">Track order</Link>
            <Link to="/about">About NOVAMART</Link>
            <Link to="/contact">Contact support</Link>
          </nav>
        </div>
        <div>
          <strong>Policies</strong>
          <nav className="footer-links" aria-label="Policy footer links">
            <Link to="/policies/shipping">Shipping &amp; delivery</Link>
            <Link to="/policies/returns">Cancellations &amp; refunds</Link>
            <Link to="/policies/privacy">Privacy &amp; RLS security</Link>
            <Link to="/policies/terms">Terms &amp; conditions</Link>
          </nav>
        </div>
      </div>
      <div className="footer-bottom">
        <span>{settings?.store_name || 'NOVAMART'} · Cash on Delivery &amp; Order Request checkout</span>
        <span>© YASH SINGH TECH</span>
      </div>
    </footer>
  )
}

function PageFallback() {
  return (
    <section className="section">
      <div className="skeleton-grid" aria-label="Loading page">
        <i />
        <i />
        <i />
      </div>
    </section>
  )
}

function App() {
  return (
    <HashRouter>
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <Header />
            <main>
              <Suspense fallback={<PageFallback />}>
                <Routes>
                  <Route
                    path="/"
                    element={
                      <>
                        <Hero />
                        <PromoStrip />
                        <Categories />
                        <HomeShowcase />
                        <NewsletterSection />
                      </>
                    }
                  />
                  <Route path="/shop" element={<ProductList />} />
                  <Route path="/categories" element={<Categories standalone />} />
                  <Route path="/product/:slug" element={<ProductDetail />} />
                  <Route path="/cart" element={<Cart />} />
                  <Route path="/checkout" element={<Checkout />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/track-order" element={<TrackOrderPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />
                  <Route path="/policies/:slug" element={<PolicyPage />} />
                  <Route
                    path="/account"
                    element={
                      <RequireAuth>
                        <AccountPage />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/wishlist"
                    element={
                      <RequireAuth>
                        <WishlistPage />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/orders"
                    element={
                      <RequireAuth>
                        <OrdersPage />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/orders/:id"
                    element={
                      <RequireAuth>
                        <OrderDetailPage />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/admin"
                    element={
                      <RequireAdmin>
                        <AdminDashboard />
                      </RequireAdmin>
                    }
                  />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </main>
            <Footer />
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </HashRouter>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
