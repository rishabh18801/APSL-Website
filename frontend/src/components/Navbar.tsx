import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X, Phone, ChevronDown, ArrowRight } from 'lucide-react';
import { company } from '../lib/company';
import { api, type Category, type Product } from '../lib/api';
import { productImage } from '../lib/format';

// Mirrors the navigation on the client's live site (Home / About us / Products /
// Industries / Contact us).
const links = [
  { to: '/', label: 'Home' },
  { to: '/products', label: 'Products' },
  { to: '/industries', label: 'Industries' },
  { to: '/blog', label: 'Blog' },
  { to: '/about', label: 'About us' },
  { to: '/contact', label: 'Contact us' },
];

export function Logo({ dark = false }: { dark?: boolean } = {}) {
  return (
    <Link to="/" className="flex items-center" aria-label={`${company.name} home`}>
      {/* The client's full wordmark — swoosh, "APSL Solutions LLP" and the
          "A Positioning Solutions Leader" tagline in one lockup, so no separate
          text block is needed beside it. Two files: the black-lettered original
          for light surfaces and a white-lettered version (orange swoosh kept)
          for dark ones; a CSS invert would flatten the swoosh to white too. */}
      <img
        src={dark ? '/apsl-logo-full-dark.png' : '/apsl-logo-full.png'}
        alt={`${company.name} — a positioning solutions leader`}
        width={930}
        height={170}
        className="h-8 w-auto lg:h-9"
      />
    </Link>
  );
}

const EYEBROW = 'text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-mist';

/**
 * The catalogue drop-down: featured instruments as picture cards on the left,
 * the full category list on the right. Both come from the API, so whatever the
 * client features or adds in the admin panel shows up here.
 */
function ProductsPanel({ featured, categories, onNavigate }: {
  featured: Product[];
  categories: Category[];
  onNavigate: () => void;
}) {
  return (
    <div className="container-x pb-4">
      <div className="overflow-hidden rounded-3xl border border-sand bg-paper shadow-xl shadow-graphite/10">
        <div className="grid gap-7 p-6 lg:grid-cols-[1.75fr_1fr] lg:gap-9 lg:p-8">
          <div>
            <p className={EYEBROW}>Featured products</p>
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {featured.slice(0, 4).map((p) => (
                <Link
                  key={p.id}
                  to={`/products/${p.slug}`}
                  onClick={onNavigate}
                  className="group overflow-hidden rounded-2xl border border-sand bg-paper shadow-sm transition hover:-translate-y-0.5 hover:border-signal/50 hover:shadow-md"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-white to-sand/50">
                    <img
                      src={productImage(p.images)}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-contain p-2 transition duration-500 group-hover:scale-105"
                      onError={(e) => ((e.currentTarget as HTMLImageElement).src = '/placeholder.svg')}
                    />
                    {p.category_name && (
                      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-950/85 via-ink-950/55 to-transparent px-2.5 pb-1.5 pt-7 text-[0.625rem] font-bold uppercase tracking-wider text-white">
                        {p.category_name}
                      </span>
                    )}
                  </div>
                  <div className="p-3">
                    <div className="font-display text-sm font-semibold leading-snug text-graphite transition group-hover:text-signal">
                      {p.name}
                    </div>
                    {p.brand && <div className="mt-0.5 text-xs text-mist">{p.brand}</div>}
                  </div>
                </Link>
              ))}
              {!featured.length &&
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-44 animate-pulse rounded-2xl border border-sand bg-cream/60" />
                ))}
            </div>
          </div>

          <div className="lg:border-l lg:border-sand lg:pl-9">
            <p className={EYEBROW}>Browse by category</p>
            <ul className="mt-4 grid grid-cols-2 gap-x-5 gap-y-0.5 lg:grid-cols-2">
              {categories.map((c) => (
                <li key={c.id}>
                  <Link
                    to={`/products?category=${encodeURIComponent(c.slug)}`}
                    onClick={onNavigate}
                    className="flex items-baseline justify-between gap-2 rounded-lg px-2 py-1.5 text-sm text-copy transition hover:bg-cream hover:text-signal"
                  >
                    <span className="truncate">{c.name}</span>
                    <span className="shrink-0 text-xs text-mist">{c.product_count}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link to="/products" onClick={onNavigate} className="btn-ghost mt-5 w-full">
              View all products <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const [mobileProducts, setMobileProducts] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [featured, setFeatured] = useState<Product[]>([]);
  const fetched = useRef(false);
  const location = useLocation();

  // The panel's contents are only worth a request once somebody reaches for
  // the menu, so the catalogue is not fetched on every page load.
  const loadMenu = useCallback(() => {
    if (fetched.current) return;
    fetched.current = true;
    api.categories().then(setCategories).catch(() => {});
    api.products({ featured: true }).then(setFeatured).catch(() => {});
  }, []);

  const openMenu = useCallback(() => {
    loadMenu();
    setMenu(true);
  }, [loadMenu]);

  useEffect(() => {
    setOpen(false);
    setMenu(false);
    setMobileProducts(false);
  }, [location.pathname, location.search, location.hash]);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <header
      // The panel is a DOM descendant of the header even though it is painted
      // below it, so leaving the header closes the menu only once the pointer
      // has left the panel too.
      onMouseLeave={() => setMenu(false)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setMenu(false);
      }}
      className={`fixed inset-x-0 top-0 z-50 border-b bg-paper transition-all duration-300 ${
        scrolled || open || menu ? 'border-sand shadow-lg shadow-graphite/10' : 'border-sand/60'
      }`}
    >
      <nav className="container-x flex h-14 items-center justify-between lg:h-16">
        <Logo />
        <ul className="hidden items-center gap-1 md:flex">
          {links.map((l) => {
            const isProducts = l.to === '/products';
            return (
              <li key={l.to} onMouseEnter={isProducts ? openMenu : () => setMenu(false)}>
                <NavLink
                  to={l.to}
                  end
                  onFocus={isProducts ? openMenu : undefined}
                  aria-haspopup={isProducts || undefined}
                  aria-expanded={isProducts ? menu : undefined}
                  className={({ isActive }) =>
                    `flex items-center gap-1 rounded-full px-4 py-2 text-sm font-medium transition hover:text-signal ${
                      isActive && !l.to.includes('#') ? 'text-signal' : 'text-copy'
                    }`
                  }
                >
                  {l.label}
                  {isProducts && (
                    <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${menu ? 'rotate-180' : ''}`} aria-hidden />
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
        <div className="flex items-center gap-2">
          <Link to="/contact" className="btn-primary hidden sm:inline-flex">
            Get a quote
          </Link>
          <a
            href={company.phoneHref}
            className="btn hidden border border-sand bg-paper text-graphite shadow-sm transition hover:border-signal hover:text-signal lg:inline-flex"
            aria-label={`Call ${company.phoneDisplay}`}
          >
            <Phone className="h-4 w-4" /> Call us
          </a>
          <button className="rounded-full p-2 text-graphite md:hidden" onClick={() => setOpen((o) => !o)} aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </nav>

      {/* Desktop catalogue panel, dropped below the bar. */}
      <AnimatePresence>
        {menu && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="absolute inset-x-0 top-full hidden md:block"
          >
            <ProductsPanel featured={featured} categories={categories} onNavigate={() => setMenu(false)} />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {open && (
          <motion.ul
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="container-x max-h-[calc(100svh-3.5rem)] overflow-y-auto md:hidden"
          >
            {links.map((l) =>
              l.to === '/products' ? (
                // Products expands in place on phones rather than opening a
                // panel there is no room for.
                <li key={l.to} className="border-b border-sand">
                  <div className="flex items-center justify-between">
                    <Link to={l.to} className="block py-4 font-display text-lg text-graphite">
                      {l.label}
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        loadMenu();
                        setMobileProducts((v) => !v);
                      }}
                      aria-label={mobileProducts ? 'Hide categories' : 'Show categories'}
                      aria-expanded={mobileProducts}
                      className="rounded-full p-2 text-mist"
                    >
                      <ChevronDown className={`h-5 w-5 transition-transform duration-200 ${mobileProducts ? 'rotate-180' : ''}`} />
                    </button>
                  </div>
                  <AnimatePresence>
                    {mobileProducts && (
                      <motion.ul
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden pb-3"
                      >
                        {categories.map((c) => (
                          <li key={c.id}>
                            <Link
                              to={`/products?category=${encodeURIComponent(c.slug)}`}
                              className="flex items-baseline justify-between gap-2 py-2 pl-3 text-base text-copy"
                            >
                              <span>{c.name}</span>
                              <span className="text-xs text-mist">{c.product_count}</span>
                            </Link>
                          </li>
                        ))}
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </li>
              ) : (
                <li key={l.to}>
                  <Link to={l.to} className="block border-b border-sand py-4 font-display text-lg text-graphite">
                    {l.label}
                  </Link>
                </li>
              ),
            )}
            <li className="py-4">
              <a href={company.phoneHref} className="btn-primary w-full">
                <Phone className="h-4 w-4" /> {company.phoneDisplay}
              </a>
            </li>
          </motion.ul>
        )}
      </AnimatePresence>
    </header>
  );
}
