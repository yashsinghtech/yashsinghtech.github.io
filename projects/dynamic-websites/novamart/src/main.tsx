import { StrictMode, useEffect, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Link, NavLink, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, CircleAlert, Compass, Headphones, LayoutGrid, Menu, Minus, Plus, Search, ShoppingBag, Sparkles, Trash2, X } from 'lucide-react'
import { CartProvider, useCart } from './cart'
import { Checkout } from './Checkout'
import { ProductGallery } from './ProductGallery'
import { getCategories, getProduct, getProducts, imageUrl, money, type Category, type Product, type ProductFilters } from './data'
import './style.css'

function Brand() {
  return <Link to="/" className="brand" aria-label="NOVAMART home"><img src={import.meta.env.BASE_URL + 'mark.svg'} alt="" /><span>NOVA<span>MART</span></span></Link>
}
function Header() {
  const { count } = useCart()
  const [announcement, setAnnouncement] = useState(true)
  const [menu, setMenu] = useState(false)
  const [search, setSearch] = useState('')
  const navigate = useNavigate()
  const submitSearch = () => { navigate('/shop?' + new URLSearchParams({ q: search })); setMenu(false) }
  return <header>
    {announcement && <div className="announcement"><Sparkles size={15} /><span>Fictional demo store · Explore the NOVAMART collection</span><button aria-label="Dismiss announcement" onClick={() => setAnnouncement(false)}><X size={16}/></button></div>}
    <div className="nav-wrap">
      <Brand />
      <nav className={menu ? 'nav open' : 'nav'} aria-label="Main navigation">
        {[['/', 'Home'], ['/shop', 'Shop'], ['/categories', 'Categories']].map(([path, name]) =>
          <NavLink key={path} to={path} end={path === '/'} onClick={() => setMenu(false)}>{name}</NavLink>)}
      </nav>
      <div className="nav-actions">
        <form className="search-box" onSubmit={e => { e.preventDefault(); submitSearch() }}>
          <Search size={18}/><input aria-label="Search products" placeholder="Search products" value={search} onChange={e => setSearch(e.target.value)} />
          <button className="search-submit" aria-label="Search" type="submit"><ArrowRight size={16}/></button>
        </form>
        <Link className="cart-link" to="/cart" aria-label={`Shopping cart, ${count} items`}><ShoppingBag size={22}/><b>{count}</b></Link>
        <button className="menu-toggle" aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X/> : <Menu/>}</button>
      </div>
    </div>
    <div className="mobile-search"><form onSubmit={e => { e.preventDefault(); submitSearch() }}>
      <input aria-label="Search products" placeholder="Search products" value={search} onChange={e => setSearch(e.target.value)} /><button aria-label="Search"><Search size={18}/></button>
    </form></div>
  </header>
}
function Hero() {
  return <section className="hero">
    <div className="hero-copy">
      <div className="eyebrow"><span className="dot"/> THE NOVAMART EDIT</div>
      <h1>Discover more.<br/><em>Shop smarter.</em></h1>
      <p>Explore a thoughtfully curated world of everyday essentials, from tech and style to home and wellness.</p>
      <div className="hero-actions"><Link className="primary" to="/shop">Shop now <ArrowRight size={19}/></Link><Link className="secondary" to="/categories"><LayoutGrid size={18}/> Explore categories</Link></div>
      <div className="hero-note"><span className="note-icon"><Compass size={19}/></span><span>Curated discovery <small>One place, many categories</small></span></div>
    </div>
    <div className="hero-image">
      <img src={import.meta.env.BASE_URL + 'images/headphones.jpg'} alt="Studio headphones on a warm yellow backdrop" />
      <div className="image-tag"><Headphones size={20}/><span>Everyday edit<small>Product photography</small></span></div>
      <span className="image-index">01 / 06</span>
    </div>
  </section>
}
function AsyncState({ loading, error, retry, children }: { loading: boolean; error: string; retry: () => void; children: ReactNode }) {
  if (loading) return <div className="skeleton-grid" aria-label="Loading"><i/><i/><i/></div>
  if (error) return <div className="state"><CircleAlert size={22}/><div><strong>Collection unavailable</strong><p>{error}</p><button className="text-button" onClick={retry}>Try again <ArrowRight size={15}/></button></div></div>
  return <>{children}</>
}
function useCategories() {
  const [items, setItems] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    setLoading(true); setError('')
    getCategories().then(data => { if (active) setItems(data) }).catch(e => { if (active) setError(e.message) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [attempt])
  return { items, loading, error, retry: () => setAttempt(n => n + 1) }
}
function Categories() {
  const cats = useCategories()
  return <section className="section"><div className="section-heading"><div><div className="eyebrow">BROWSE THE STORE</div><h2>Shop by category</h2></div><Link className="inline-link" to="/categories">All categories <ArrowRight size={17}/></Link></div>
    <AsyncState {...cats}>{cats.items.length ? <div className="category-grid">{cats.items.map(cat =>
      <Link className="category-card" key={cat.id} to={`/shop?category=${encodeURIComponent(cat.id)}`}>
        {cat.image_url && <img src={imageUrl(cat.image_url)} alt=""/>}<strong>{cat.name}</strong><ArrowRight size={17}/>
      </Link>)}</div> : <p className="empty">No categories have been added yet.</p>}</AsyncState>
  </section>
}
function ProductCard({ product }: { product: Product }) {
  const { add } = useCart()
  const [added, setAdded] = useState(false)
  useEffect(() => { if (!added) return; const timer = setTimeout(() => setAdded(false), 1800); return () => clearTimeout(timer) }, [added])
  return <article className="product-card">
    <Link to={`/product/${encodeURIComponent(product.slug)}`} className="product-photo">
      {product.image_url ? <img src={imageUrl(product.image_url)} alt={product.name} loading="lazy"/> : <span>No image</span>}
    </Link>
    <div className="product-body"><div className="product-meta">DEMO PRODUCT · {product.stock_quantity > 0 ? 'IN STOCK' : 'SOLD OUT'}</div>
      <Link to={`/product/${encodeURIComponent(product.slug)}`}><h3>{product.name}</h3></Link>
      <div className="price-row"><strong>{money(product.price_paise)}</strong>{product.compare_at_price_paise && product.compare_at_price_paise > product.price_paise ? <del>{money(product.compare_at_price_paise)}</del> : null}</div>
      <button className="primary small" disabled={!product.stock_quantity} onClick={() => setAdded(add(product, 1))}>{added ? <><Check size={16}/> Added</> : <><Plus size={16}/> Add to cart</>}</button>
    </div>
  </article>
}
function ProductList({ featured = false }: { featured?: boolean }) {
  const [params, setParams] = useSearchParams()
  const cats = useCategories()
  const filters: ProductFilters = { search: params.get('q') || '', category: params.get('category') || '',
    min: Math.max(0, Number(params.get('min')) || 0), max: Math.max(0, Number(params.get('max')) || 0),
    stock: params.get('stock') === '1', sort: params.get('sort') || 'new', page: Math.max(1, Math.floor(Number(params.get('page')) || 1)) }
  const key = featured ? '' : params.toString()
  const [items, setItems] = useState<Product[]>([])
  const [count, setCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    const current = new URLSearchParams(key)
    const f: ProductFilters = { search: current.get('q') || '', category: current.get('category') || '',
      min: Math.max(0, Number(current.get('min')) || 0), max: Math.max(0, Number(current.get('max')) || 0),
      stock: current.get('stock') === '1', sort: current.get('sort') || 'new', page: Math.max(1, Math.floor(Number(current.get('page')) || 1)) }
    setLoading(true); setError('')
    getProducts(f).then(result => { if (active) { setItems(result.items); setCount(result.count) } })
      .catch(e => { if (active) setError(e.message) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [key, attempt])
  function change(name: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(name, value); else next.delete(name)
    if (name !== 'page') next.delete('page')
    setParams(next)
  }
  return <section className="section">
    <div className="section-heading"><div><div className="eyebrow">{featured ? 'THE LATEST EDIT' : 'STORE COLLECTION'}</div><h2>{featured ? 'Featured products' : 'Shop products'}</h2></div>
      {featured && <Link className="inline-link" to="/shop">View all products <ArrowRight size={17}/></Link>}</div>
    {!featured && <div className="filters">
      <label>Search<input value={filters.search} onChange={e => change('q', e.target.value)} placeholder="Product name"/></label>
      <label>Category<select value={filters.category} onChange={e => change('category', e.target.value)}><option value="">All categories</option>{cats.items.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <label>Min ₹<input type="number" min="0" value={params.get('min') || ''} onChange={e => change('min', e.target.value)} /></label>
      <label>Max ₹<input type="number" min="0" value={params.get('max') || ''} onChange={e => change('max', e.target.value)} /></label>
      <label>Sort<select value={filters.sort} onChange={e => change('sort', e.target.value)}><option value="new">Newest</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></label>
      <label className="check-label"><input type="checkbox" checked={filters.stock} onChange={e => change('stock', e.target.checked ? '1' : '')}/> In stock only</label>
      <button className="text-button" onClick={() => setParams({})}>Clear filters</button>
    </div>}
    <AsyncState loading={loading} error={error} retry={() => setAttempt(n => n + 1)}>
      {items.length ? <div className="product-grid">{(featured ? items.slice(0, 4) : items).map(p => <ProductCard key={p.id} product={p}/>)}</div>
        : <div className="empty">No products match this collection. Try another filter.</div>}
      {!featured && count > 12 && <div className="pagination"><button disabled={filters.page <= 1} onClick={() => change('page', String(filters.page - 1))}><ChevronLeft size={16}/> Previous</button><span>Page {filters.page} of {Math.ceil(count / 12)}</span><button disabled={filters.page * 12 >= count} onClick={() => change('page', String(filters.page + 1))}>Next <ChevronRight size={16}/></button></div>}
    </AsyncState>
  </section>
}
function ProductDetail() {
  const { slug = '' } = useParams()
  const { add } = useCart()
  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    setLoading(true); setError(''); setQuantity(1); setAdded(false)
    getProduct(slug).then(p => { if (active) setProduct(p) }).catch(e => { if (active) setError(e.message) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [slug, attempt])
  return <section className="section"><Link className="inline-link" to="/shop"><ArrowLeft size={17}/> Back to shop</Link>
    <AsyncState loading={loading} error={error} retry={() => setAttempt(n => n + 1)}>
      {product ? <><div className="detail"><ProductGallery key={product.id} product={product}/>
        <div><div className="eyebrow">DEMONSTRATION PRODUCT</div><h1>{product.name}</h1><h2>{money(product.price_paise)}</h2><p>{product.description}</p><p>Available stock: {product.stock_quantity}</p>
          <div className="quantity"><button aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity(n => n - 1)}><Minus size={16}/></button>{quantity}<button aria-label="Increase quantity" disabled={quantity >= product.stock_quantity} onClick={() => setQuantity(n => n + 1)}><Plus size={16}/></button></div>
          <button className="primary" disabled={!product.stock_quantity} onClick={() => setAdded(add(product, quantity))}>{added ? 'Added to cart' : 'Add to cart'} <ShoppingBag size={18}/></button></div></div>
        <RelatedProducts key={product.id} product={product}/></> : <p className="empty">Product not found.</p>}
    </AsyncState>
  </section>
}
function RelatedProducts({ product }: { product: Product }) {
  const [items, setItems] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    setLoading(true); setError('')
    getProducts({ search: '', category: product.category_id, min: 0, max: 0, stock: false, sort: 'new', page: 1 })
      .then(result => { if (active) setItems(result.items.filter(item => item.id !== product.id).slice(0, 4)) })
      .catch(e => { if (active) setError(e.message) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [product.id, product.category_id, attempt])
  return <div className="related-products">
    <div className="section-heading"><div><div className="eyebrow">CONTINUE EXPLORING</div><h2>Related products</h2></div>
      <Link className="inline-link" to={`/shop?category=${encodeURIComponent(product.category_id)}`}>View category <ArrowRight size={17}/></Link>
    </div>
    <AsyncState loading={loading} error={error} retry={() => setAttempt(n => n + 1)}>
      {items.length ? <div className="product-grid">{items.map(item => <ProductCard key={item.id} product={item}/>)}</div>
        : <p className="empty">No related products are available.</p>}
    </AsyncState>
  </div>
}
function Cart() {
  const { lines, update, remove, subtotal } = useCart()
  return <section className="section"><div className="eyebrow">YOUR SELECTION</div><h2>Shopping cart</h2>
    {lines.length ? <><div className="cart-lines">{lines.map(({ product, quantity }) => <article className="cart-line" key={product.id}>
      {product.image_url && <img src={imageUrl(product.image_url)} alt=""/>}<div><Link to={`/product/${product.slug}`}><h3>{product.name}</h3></Link><p>{money(product.price_paise)}</p></div>
      <div className="quantity"><button aria-label="Decrease quantity" onClick={() => update(product.id, quantity - 1)}><Minus size={16}/></button>{quantity}<button aria-label="Increase quantity" disabled={quantity >= product.stock_quantity} onClick={() => update(product.id, quantity + 1)}><Plus size={16}/></button></div>
      <button className="remove" aria-label={`Remove ${product.name}`} onClick={() => { if (window.confirm('Remove this item from your cart?')) remove(product.id) }}><Trash2 size={18}/></button>
    </article>)}</div><div className="cart-summary"><strong>Estimated subtotal {money(subtotal)}</strong><p>Prices and stock require verification before any demo order.</p><div className="hero-actions"><Link className="primary" to="/checkout">Review demo checkout <ArrowRight size={16}/></Link><Link className="secondary" to="/shop">Continue shopping</Link></div></div></>
      : <div className="empty"><ShoppingBag size={30}/><h3>Your cart is empty</h3><Link className="primary" to="/shop">Browse products <ArrowRight size={17}/></Link></div>}
  </section>
}
function App() {
  return <HashRouter><CartProvider><Header/><main><Routes>
    <Route path="/" element={<><Hero/><Categories/><ProductList featured/></>}/>
    <Route path="/shop" element={<ProductList/>}/><Route path="/categories" element={<Categories/>}/>
    <Route path="/product/:slug" element={<ProductDetail/>}/><Route path="/cart" element={<Cart/>}/>
    <Route path="/checkout" element={<Checkout/>}/>
    <Route path="*" element={<section className="section"><h2>Page not found</h2><Link className="primary" to="/">Return home</Link></section>}/>
  </Routes></main><footer><Brand/><p>Fictional demonstration · No real payments or fulfilment.</p><span>© YASH SINGH TECH</span></footer></CartProvider></HashRouter>
}
createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>)
