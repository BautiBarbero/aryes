import { useEffect, useMemo, useState } from 'react'
import './App.css'
import { initialProducts } from './data/initialProducts'
import {
  PRODUCT_BUCKET,
  mapSupabaseProduct,
  supabase,
} from './lib/supabaseClient'

const formatCurrency = (value) =>
  value.toLocaleString('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  })

const placeholderImage =
  'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=80'

const themeOptions = ['normal', 'navidad', 'primavera']
const ADMIN_PASSWORD = 'ornella28'

const hydrateProduct = (product) => ({
  ...product,
  image: product.image || placeholderImage,
})

const CartIcon = () => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path
      d="M6 6h15l-1.5 7.5H7.5M6 6 4.5 3H2"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="9" cy="20" r="1.5" fill="currentColor" />
    <circle cx="18" cy="20" r="1.5" fill="currentColor" />
  </svg>
)

function App() {
  const [products, setProducts] = useState(initialProducts.map(hydrateProduct))
  const [loadingProducts, setLoadingProducts] = useState(Boolean(supabase))
  const [typeFilter, setTypeFilter] = useState('todos')
  const [sizeFilter, setSizeFilter] = useState('todos')
  const [cart, setCart] = useState({})
  const [adminMode, setAdminMode] = useState(false)
  const [adminStatus, setAdminStatus] = useState('')
  const [theme, setTheme] = useState('normal')
  const [draftProduct, setDraftProduct] = useState({
    name: '',
    type: 'Lona',
    size: '',
    price: '',
    description: '',
    badge: '',
  })
  const [draftFile, setDraftFile] = useState(null)
  const [adminUnlocked, setAdminUnlocked] = useState(false)
  const [showPasswordField, setShowPasswordField] = useState(false)
  const [passwordInput, setPasswordInput] = useState('')
  const [passwordError, setPasswordError] = useState('')

  useEffect(() => {
    document.body.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    return () => {
      delete document.body.dataset.theme
    }
  }, [])

  useEffect(() => {
    if (!supabase) return

    let isMounted = true
    const loadProducts = async () => {
      setLoadingProducts(true)
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false })

      if (!isMounted) return

      if (error) {
        setAdminStatus('No pudimos sincronizar con Supabase. Mostramos el catálogo base.')
        setProducts(initialProducts.map(hydrateProduct))
      } else if (data) {
        setProducts(data.map((record) => hydrateProduct(mapSupabaseProduct(record))))
        setAdminStatus('Inventario sincronizado con Supabase.')
      }
      setLoadingProducts(false)
    }

    loadProducts()
    return () => {
      isMounted = false
    }
  }, [])

  const sizeOptions = useMemo(
    () => ['todos', ...new Set(products.map((product) => product.size))],
    [products],
  )

  const filteredProducts = products.filter((product) => {
    const typeMatch = typeFilter === 'todos' || product.type === typeFilter
    const sizeMatch = sizeFilter === 'todos' || product.size === sizeFilter
    return typeMatch && sizeMatch
  })

  const cartItems = Object.values(cart)
  const cartTotal = cartItems.reduce(
    (acc, item) => acc + item.price * item.quantity,
    0,
  )

  const whatsappMessage =
    cartItems.length === 0
      ? 'Hola! Quiero recibir asesoramiento sobre lonas y manteles.'
      : `Hola! Quiero finalizar mi compra:\n\n${cartItems
          .map(
            (item) =>
              `• ${item.name} (${item.type} ${item.size}) x${item.quantity} - ${formatCurrency(item.price * item.quantity)}`,
          )
          .join('\n')}\n\nTotal: ${formatCurrency(cartTotal)}`

  const whatsappLink = `https://wa.me/543513972585?text=${encodeURIComponent(
    whatsappMessage,
  )}`

  const addToCart = (product) => {
    setCart((prev) => {
      const item = prev[product.id]
      const quantity = item ? item.quantity + 1 : 1
      return {
        ...prev,
        [product.id]: {
          ...product,
          quantity,
        },
      }
    })
  }

  const updateQuantity = (id, delta) => {
    setCart((prev) => {
      const next = { ...prev }
      if (!next[id]) return prev
      const updatedQty = next[id].quantity + delta
      if (updatedQty <= 0) {
        delete next[id]
      } else {
        next[id] = { ...next[id], quantity: updatedQty }
      }
      return next
    })
  }

  const clearCart = () => setCart({})

  const handleDraftChange = (field, value) =>
    setDraftProduct((prev) => ({
      ...prev,
      [field]: value,
    }))

  const handleAddProduct = async (event) => {
    event.preventDefault()
    if (!draftProduct.name.trim() || !draftProduct.size.trim()) {
      return
    }

    const priceValue = Number(draftProduct.price)
    if (Number.isNaN(priceValue) || priceValue <= 0) {
      return
    }

    if (!draftFile) {
      setAdminStatus('Necesitás subir una imagen para el producto.')
      return
    }

    let imageUrl = ''

    if (supabase && draftFile) {
      setAdminStatus('Subiendo imagen a Supabase...')
      const uniquePath = `${Date.now()}-${draftFile.name}`
      const { error: uploadError } = await supabase.storage
        .from(PRODUCT_BUCKET)
        .upload(uniquePath, draftFile, {
          contentType: draftFile.type,
          upsert: true,
        })

      if (uploadError) {
        setAdminStatus('No se pudo subir la imagen. Revisá el bucket y permisos.')
        return
      }

      const { data: publicData } = supabase.storage
        .from(PRODUCT_BUCKET)
        .getPublicUrl(uniquePath)

      imageUrl = publicData?.publicUrl ?? imageUrl
    } else if (draftFile && !supabase) {
      setAdminStatus(
        'Supabase no está configurado; completá las variables VITE_SUPABASE_* para subir imágenes.',
      )
      return
    }

    const newProduct = hydrateProduct({
      ...draftProduct,
      id: `custom-${Date.now()}`,
      price: priceValue,
      description: draftProduct.description || 'Producto personalizado Aryes.',
      badge: draftProduct.badge || 'Nuevo',
      image: imageUrl,
    })

    if (supabase) {
      setAdminStatus('Publicando en Supabase...')
      const { data, error } = await supabase
        .from('products')
        .insert({
          name: newProduct.name,
          type: newProduct.type,
          size: newProduct.size,
          price: newProduct.price,
          description: newProduct.description,
          badge: newProduct.badge,
          image: newProduct.image,
        })
        .select('*')
        .single()

      if (error) {
        setAdminStatus('No se pudo publicar en Supabase. Revisa las llaves y la tabla.')
        return
      }

      setProducts((prev) => [hydrateProduct(mapSupabaseProduct(data)), ...prev])
      setAdminStatus('Producto sincronizado en Supabase.')
    } else {
      setProducts((prev) => [newProduct, ...prev])
      setAdminStatus('Supabase no configurado. Producto solo local.')
    }

    setDraftProduct({
      name: '',
      type: 'Lona',
      size: '',
      price: '',
      description: '',
      badge: '',
    })
    setDraftFile(null)
  }

  const removeProduct = async (id) => {
    if (supabase) {
      setAdminStatus('Eliminando desde Supabase...')
      const { error } = await supabase.from('products').delete().eq('id', id)
      if (error) {
        setAdminStatus('No pudimos eliminar en Supabase.')
        return
      }
      setAdminStatus('Producto eliminado en Supabase.')
    } else {
      setAdminStatus('Producto eliminado localmente.')
    }

    setProducts((prev) => prev.filter((product) => product.id !== id))
  }

  const requestAdminAccess = () => {
    if (adminUnlocked) {
      setAdminMode((prev) => !prev)
    } else {
      setShowPasswordField(true)
      setPasswordError('')
    }
  }

  const handlePasswordSubmit = (event) => {
    event.preventDefault()
    if (passwordInput === ADMIN_PASSWORD) {
      setAdminUnlocked(true)
      setAdminMode(true)
      setShowPasswordField(false)
      setPasswordInput('')
      setPasswordError('')
    } else {
      setPasswordError('Contraseña incorrecta.')
    }
  }

  const cancelPasswordPrompt = () => {
    setShowPasswordField(false)
    setPasswordInput('')
    setPasswordError('')
  }

  return (
    <div className={`page theme-${theme}`}>
      <header className="hero">
        <p className="hero-chip">Aryes · Lonas + Manteles a medida</p>
        <h1>
          Aryes Textil Studio
          <span>Protegé y vestí tus espacios con texturas suaves.</span>
        </h1>
        <p className="hero-text">
          Diseñamos lonas y manteles pensados para eventos, terrazas y mesas de
          diario. Combina tamaños y terminaciones, filtrá lo que necesitás y
          cerrá tu compra directo por WhatsApp.
        </p>
      </header>

      {adminMode && (
        <section className="admin-panel">
          <div className="admin-panel-head">
            <div>
              <p className="admin-label">Panel interno Aryes</p>
              <span>
                {supabase
                  ? 'Conectado a Supabase. Cada alta impacta en la base.'
                  : 'Completa VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY para sincronizar.'}
              </span>
            </div>
            {adminStatus && <p className="admin-status">{adminStatus}</p>}
          </div>

          <div className="theme-switcher">
            <p>Estilo del sitio</p>
            <div>
              {themeOptions.map((option) => (
                <button
                  type="button"
                  key={option}
                  className={option === theme ? 'active' : ''}
                  onClick={() => setTheme(option)}
                >
                  {option.charAt(0).toUpperCase() + option.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <form className="admin-form" onSubmit={handleAddProduct}>
            <div className="form-grid">
              <label>
                Nombre
                <input
                  type="text"
                  value={draftProduct.name}
                  onChange={(event) =>
                    handleDraftChange('name', event.target.value)
                  }
                  placeholder="Ej: Lona Boreal"
                  required
                />
              </label>
              <label>
                Tipo
                <select
                  value={draftProduct.type}
                  onChange={(event) =>
                    handleDraftChange('type', event.target.value)
                  }
                >
                  <option value="Lona">Lona</option>
                  <option value="Mantel">Mantel</option>
                </select>
              </label>
              <label>
                Tamaño
                <input
                  type="text"
                  value={draftProduct.size}
                  onChange={(event) =>
                    handleDraftChange('size', event.target.value)
                  }
                  placeholder="Ej: 2 x 3 m"
                  required
                />
              </label>
              <label>
                Precio (ARS)
                <input
                  type="number"
                  min="1"
                  value={draftProduct.price}
                  onChange={(event) =>
                    handleDraftChange('price', event.target.value)
                  }
                  placeholder="60000"
                  required
                />
              </label>
            </div>
            <label>
              Archivo de imagen
              <input
                type="file"
                accept="image/*"
                onChange={(event) => setDraftFile(event.target.files?.[0] ?? null)}
              />
            </label>
            <label>
              Descripción
              <textarea
                value={draftProduct.description}
                onChange={(event) =>
                  handleDraftChange('description', event.target.value)
                }
                placeholder="Textura, usos y detalles de confección."
                rows={2}
              />
            </label>
            <label>
              Distintivo
              <input
                type="text"
                value={draftProduct.badge}
                onChange={(event) =>
                  handleDraftChange('badge', event.target.value)
                }
                placeholder="Edición limitada"
              />
            </label>
            <div className="admin-actions">
              <button type="submit">Publicar producto</button>
              <span>Se agrega en la primera posición del catálogo.</span>
            </div>
          </form>

          <div className="admin-list">
            <p className="admin-list-title">
              Inventario actual ({products.length})
            </p>
            <div className="admin-list-grid">
              {products.map((product) => (
                <div key={product.id}>
                  <strong>{product.name}</strong>
                  <span>
                    {product.type} · {product.size}
                  </span>
                  <span>{formatCurrency(product.price)}</span>
                  <button onClick={() => removeProduct(product.id)}>
                    Quitar
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <div className="layout">
        <section className="catalog-section">
          <div className="filters">
            <div className="filter">
              <label>Tipo</label>
              <select
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value)}
              >
                <option value="todos">Todos</option>
                <option value="Lona">Lonas</option>
                <option value="Mantel">Manteles</option>
              </select>
            </div>

            <div className="filter">
              <label>Tamaño</label>
              <select
                value={sizeFilter}
                onChange={(event) => setSizeFilter(event.target.value)}
              >
                {sizeOptions.map((size) => (
                  <option key={size} value={size}>
                    {size === 'todos' ? 'Todos' : size}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loadingProducts ? (
            <p className="loading-state">Cargando inventario desde Supabase...</p>
          ) : (
            <div className="catalog">
              {filteredProducts.map((product) => (
                <article key={product.id} className="product-card">
                  <div className="product-tag">{product.badge}</div>
                  <div className="product-media">
                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                    />
                  </div>
                  <h3>{product.name}</h3>
                  <p className="product-type">
                    {product.type} · {product.size}
                  </p>
                  <p className="product-description">{product.description}</p>
                  <div className="product-footer">
                    <span className="product-price">
                      {formatCurrency(product.price)}
                    </span>
                    <button
                      className="product-add-btn"
                      onClick={() => addToCart(product)}
                      aria-label={`Agregar ${product.name} al carrito`}
                    >
                      <CartIcon />
                    </button>
                  </div>
                </article>
              ))}
              {filteredProducts.length === 0 && (
                <p className="empty-state">
                  No encontramos productos con esos filtros. Probá combinaciones
                  distintas.
                </p>
              )}
            </div>
          )}
        </section>

        <aside className="cart">
          <div>
            <h2>Carrito</h2>
            <p className="cart-subtitle">
              Confirmá cantidades y finalizá por WhatsApp.
            </p>
          </div>

          {cartItems.length === 0 ? (
            <p className="cart-empty">
              Todavía no agregaste productos. Sumá lonas o manteles para ver el
              resumen.
            </p>
          ) : (
            <>
              <ul className="cart-list">
                {cartItems.map((item) => (
                  <li key={item.id}>
                    <div>
                      <strong>{item.name}</strong>
                      <span>
                        {item.type} · {item.size}
                      </span>
                      <span className="cart-price">
                        {formatCurrency(item.price * item.quantity)}
                      </span>
                    </div>
                    <div className="cart-quantity">
                      <button onClick={() => updateQuantity(item.id, -1)}>
                        −
                      </button>
                      <span>{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.id, 1)}>
                        +
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="cart-total">
                <span>Total</span>
                <strong>{formatCurrency(cartTotal)}</strong>
              </div>
              <button className="cart-clear" onClick={clearCart}>
                Vaciar carrito
              </button>
            </>
          )}

          <a
            className="whatsapp-btn"
            href={whatsappLink}
            target="_blank"
            rel="noreferrer"
          >
            Finalizar por WhatsApp
          </a>
        </aside>
      </div>

      <footer className="admin-toggle">
        <div>
          <strong>Equipo Aryes</strong>
          <span>Modo interno. Activalo solo para editar el catálogo.</span>
          {adminUnlocked && <em className="admin-auth-badge">Acceso otorgado</em>}
        </div>
        <div className="admin-toggle-actions">
          {showPasswordField && !adminUnlocked ? (
            <form className="admin-password" onSubmit={handlePasswordSubmit}>
              <input
                type="password"
                value={passwordInput}
                placeholder="Contraseña"
                onChange={(event) => setPasswordInput(event.target.value)}
              />
              <button type="submit">Entrar</button>
              <button type="button" onClick={cancelPasswordPrompt}>
                Cancelar
              </button>
              {passwordError && <span className="password-error">{passwordError}</span>}
            </form>
          ) : (
            <button onClick={requestAdminAccess}>
              {adminMode ? 'Ocultar modo admin' : 'Modo admin'}
            </button>
          )}
        </div>
      </footer>
    </div>
  )
}

export default App
