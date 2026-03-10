import { createRoute } from 'honox/factory';
import { getProductBySlug } from '../../utils/catalog';

export default createRoute(async (c) => {
  const db = c.env.DB;
  const slug = c.req.param('slug');

  // 1. LOGIKA UTAMA: Cek apakah slug ini Produk atau Kategori
  const product: any = await getProductBySlug(c, slug);
  
  let parentCategory: any = null;
  let productsByCategory: any[] = [];
  let relatedProducts: any[] = [];

  if (product) {
    const { results } = await db.prepare("SELECT * FROM products WHERE category_id = ? AND id != ? AND is_active = 1 LIMIT 4").bind(product.category_id, product.id).all();
    relatedProducts = results;
  } else {
    parentCategory = await db.prepare("SELECT * FROM categories WHERE slug = ? AND parent_id IS NULL").bind(slug).first();
    if (parentCategory) {
      const { results } = await db.prepare(`
        SELECT p.*, c.name as category_name FROM products p
        JOIN categories c ON p.category_id = c.id
        WHERE (c.id = ? OR c.parent_id = ?) AND p.is_active = 1
        ORDER BY p.created_at DESC
      `).bind(parentCategory.id, parentCategory.id).all();
      productsByCategory = results;
    }
  }

  let siteTitle = 'Visoe Luxury';
  let headerData: any = {};
  let footerData: any = {};
  try {
    const storeSettingsRow: any = await db.prepare("SELECT config_json FROM store_settings WHERE id = 'GLOBAL'").first();
    if (storeSettingsRow?.config_json) siteTitle = JSON.parse(storeSettingsRow.config_json).store_name || siteTitle;
    
    const headerRow: any = await db.prepare("SELECT content_json FROM frontpage_widgets WHERE widget_type = 'header_widget' AND is_active = 1 ORDER BY id DESC LIMIT 1").first();
    const footerRow: any = await db.prepare("SELECT content_json FROM frontpage_widgets WHERE widget_type = 'footer_widget' AND is_active = 1 ORDER BY id DESC LIMIT 1").first();
    headerData = headerRow ? JSON.parse(headerRow.content_json || '{}') : {};
    footerData = footerRow ? JSON.parse(footerRow.content_json || '{}') : {};
  } catch(e) {}

  if (!product && !parentCategory) return c.notFound();
  const formatIDR = (p: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(p || 0);
  const images = product ? JSON.parse(product.images_json || '[]') : [];

  return c.html(
    <html lang="id">
      <head>
        <meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>{product ? product.name : parentCategory.name} | {siteTitle}</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.css" />
        <style dangerouslySetInnerHTML={{ __html: `
          @import url('https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,wght@0,400..900;1,400..900&family=Inter:wght@100..900&display=swap');
          body { font-family: 'Inter', sans-serif; background: white; color: #1a1a1a; margin: 0; overflow-x: hidden; }
          .font-serif { font-family: 'Bodoni Moda', serif; }
          .nav-link { position: relative; padding-bottom: 4px; }
          .nav-link::after { content: ''; position: absolute; width: 0; height: 1.5px; bottom: 0; left: 0; background-color: black; transition: width 0.3s ease; }
          .nav-link:hover::after { width: 100%; }
          .drawer-transform { transform: translateX(100%); transition: transform 0.5s cubic-bezier(0.4, 0, 0.2, 1); }
          .drawer-open { transform: translateX(0) !important; }
          .overlay-fade { opacity: 0; visibility: hidden; transition: all 0.5s ease; }
          .overlay-visible { opacity: 1 !important; visibility: visible !important; }
          /* Custom style untuk Swiper Buttons agar permanen muncul di hover area gambar utama */
          .product-main-swiper .swiper-button-next, .product-main-swiper .swiper-button-prev { color: black !important; background: rgba(255,255,255,0.7); width: 40px; hieght: 40px; border-radius: 50%; opacity: 0; transition: opacity 0.3s; }
          .product-main-swiper:hover .swiper-button-next, .product-main-swiper:hover .swiper-button-prev { opacity: 1; }
          .product-main-swiper .swiper-button-next::after, .product-main-swiper .swiper-button-prev::after { font-size: 14px; font-weight: bold; }
        `}} />
      </head>
      <body>
        {headerData.favicon && <link rel="icon" href={headerData.favicon} />}

        <header class="w-full bg-white z-[100] sticky top-0 border-b border-neutral-100 shadow-sm">
          <div class="max-w-[1200px] mx-auto px-6 py-6 grid grid-cols-3 items-center">
            <div class="flex items-center md:hidden"><button id="mobile-menu-open"><svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" stroke-width="1.5"/></svg></button></div>
            <div class="hidden md:block"><form action="/shop" method="GET" class="flex items-center gap-2"><button type="submit"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" stroke-width="1.5"/></svg></button><input type="text" name="search" placeholder="SEARCH..." class="text-[10px] font-bold uppercase tracking-widest outline-none bg-transparent w-24 focus:w-40 transition-all"/></form></div>
            <div class="flex justify-center"><a href="/"><img src={headerData.logo_desktop || '/logo.png'} style={{ width: headerData.logo_width_desktop || '200px' }} alt={siteTitle} /></a></div>
            <div class="flex justify-end"><button id="cart-trigger-desktop" class="relative"><svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.2"><path d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z"/></svg><span class="cart-badge absolute -top-1 -right-2 bg-black text-white text-[7px] w-4 h-4 flex items-center justify-center rounded-full font-bold">0</span></button></div>
          </div>
          <div class="hidden md:flex justify-center items-center h-12 gap-12 border-t border-neutral-50">
            {headerData.menu?.map((m: any) => (<a href={m.url} class="text-[10px] font-bold tracking-[0.2em] nav-link transition-colors hover:text-neutral-400">{m.title}</a>))}
          </div>

          {/* CART DRAWER */}
          <div id="cart-overlay" class="fixed inset-0 bg-black/40 z-[300] overlay-fade">
            <div id="cart-drawer" class="absolute right-0 top-0 h-full w-full md:w-[450px] bg-white shadow-2xl drawer-transform flex flex-col">
              <div class="p-6 border-b flex justify-between items-center"><span class="text-[10px] font-bold uppercase tracking-[0.3em]">Shopping Bag (<span class="cart-badge">0</span>)</span><button id="cart-close" class="p-2 uppercase text-[9px] font-bold tracking-widest opacity-40 hover:opacity-100 transition-opacity">Close</button></div>
              <div id="cart-empty-state" class="flex-1 overflow-y-auto p-12 flex flex-col items-center justify-center text-center"><svg class="w-16 h-16 opacity-5 mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" stroke-width="1"/></svg><p class="text-[11px] uppercase tracking-[0.2em] opacity-30">Your bag is currently empty.</p><button id="cart-close-empty" class="mt-8 border border-black px-10 py-4 text-[9px] font-bold uppercase tracking-widest hover:bg-black hover:text-white transition-all">Start Shopping</button></div>
              <div id="cart-items-list" class="flex-1 overflow-y-auto p-6 hidden"></div>
              <div class="p-8 border-t bg-neutral-50 space-y-6"><div class="flex justify-between text-[11px] font-bold uppercase tracking-widest"><span>Subtotal</span><span id="cart-subtotal">Rp 0</span></div><button id="cart-checkout-btn" class="w-full bg-black text-white py-5 text-[10px] font-bold uppercase tracking-[0.3em] opacity-30 cursor-not-allowed transition-all">Proceed to Checkout</button></div>
            </div>
          </div>

          {/* MOBILE MENU DRAWER */}
          <div id="mobile-menu-overlay" class="fixed inset-0 bg-black/40 z-[250] overlay-fade">
            <div id="mobile-menu-drawer" class="absolute left-0 top-0 h-full w-[85%] bg-white shadow-2xl translate-x-[-100%] transition-transform duration-500 flex flex-col">
              <div class="p-6 border-b flex justify-between items-center"><span class="text-[10px] font-bold uppercase tracking-widest">Navigation</span><button id="mobile-menu-close" class="p-2 uppercase text-[9px] font-bold tracking-widest opacity-40">Close</button></div>
              <div class="flex-1 overflow-y-auto px-8 py-12 space-y-10">
                {headerData.menu?.map((cat: any) => (<div class="space-y-4"><a href={cat.url} class="text-xl font-serif italic uppercase tracking-widest block border-b border-neutral-50 pb-2">{cat.title}</a></div>))}
              </div>
            </div>
          </div>
        </header>
		<main>
          {product ? (
            /* ==========================================
               TAMPILAN DETAIL PRODUK (LENGKAP)
               ========================================== */
            <div class="max-w-[1200px] mx-auto px-4 md:px-6 relative pb-32 pt-6">
              {/* BREADCRUMBS */}
              <nav class="flex items-center gap-2 text-[9px] uppercase tracking-[0.2em] text-neutral-400 py-6 mb-4 border-b border-neutral-100">
                <a href="/" class="hover:text-black transition-colors">Home</a><span>/</span>
                <a href="/shop" class="hover:text-black transition-colors">Shop</a><span>/</span>
                <span class="text-black font-bold truncate max-w-[200px] uppercase">{product.name}</span>
              </nav>

              <div class="flex flex-col lg:flex-row gap-12 lg:gap-20 items-start">
                {/* KIRI: GALERI PRODUK (Tinggi Disesuaikan) */}
                <div class="lg:w-7/12 flex flex-col md:flex-row gap-4 w-full sticky top-32">
                  
                  {/* SLIDER KECIL (Thumbnails) - Tinggi diset 440px untuk 5 gambar @80px + gap */}
                  <div class="order-2 md:order-1 flex md:flex-col items-center w-full md:w-20 gap-2">
                    <button id="t-prev" class="hidden md:block text-neutral-300 hover:text-black transition"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M5 15l7-7 7 7" stroke-width="2"/></svg></button>
                    <div class="swiper product-thumb-swiper h-20 md:h-[440px] w-full">
                      <div class="swiper-wrapper">
                        {images.map((img: string, i: number) => (
                          <div key={i} class="swiper-slide !h-20 !w-20 cursor-pointer border border-neutral-100 hover:border-black transition-all bg-white overflow-hidden">
                            <img src={img} class="w-full h-full object-cover aspect-square" alt="thumb" />
                          </div>
                        ))}
                      </div>
                    </div>
                    <button id="t-next" class="hidden md:block text-neutral-300 hover:text-black transition"><svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M19 9l-7 7-7-7" stroke-width="2"/></svg></button>
                  </div>

                  {/* SLIDER BESAR - Tinggi dipaksa sama h-[440px] agar simetris */}
                  <div class="order-1 md:order-2 flex-1 bg-white relative group cursor-zoom-in border border-neutral-50 overflow-hidden md:h-[440px]">
                    <div class="swiper product-main-swiper h-full w-full">
                      <div class="swiper-wrapper">
                        {images.map((img: string, idx: number) => (
                          <div key={idx} class="swiper-slide flex items-center justify-center h-full w-full bg-white" onclick={`window.openZoom(${idx})`}>
                            <img src={img} class="w-full h-full object-contain" alt="main" />
                          </div>
                        ))}
                      </div>
                      {/* PANAH NAVIGASI KIRI & KANAN */}
                      <div class="swiper-button-next !text-black !w-10 !h-10 after:!text-sm !top-1/2 !-translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-white/80 rounded-full shadow-sm"></div>
                      <div class="swiper-button-prev !text-black !w-10 !h-10 after:!text-sm !top-1/2 !-translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-white/80 rounded-full shadow-sm"></div>
                    </div>
                  </div>
                </div>

                {/* KANAN: INFO HARGA, BUTTON, & TABEL DETAIL */}
                <div class="lg:w-5/12 w-full space-y-10">
                  <div class="border-b border-neutral-100 pb-8">
                    <a href={`/shop?brand=${encodeURIComponent(product.brand)}`} class="text-[10px] font-bold tracking-[0.4em] text-neutral-400 uppercase mb-3 hover:text-black transition inline-block">{product.brand}</a>
                    <h1 class="text-3xl font-serif italic tracking-tight text-neutral-900 leading-tight mb-6 uppercase">{product.name}</h1>
                    <div class="flex items-center gap-6">
                      <span class="text-2xl font-bold tracking-widest">{formatIDR(product.price)}</span>
                      <span class="text-[9px] px-3 py-1 bg-neutral-100 text-neutral-500 font-bold uppercase tracking-widest border border-neutral-200">{product.condition}</span>
                    </div>
                  </div>

                  <button id="add-to-bag-btn" class="w-full bg-black text-white py-5 text-[10px] font-bold tracking-[0.4em] uppercase hover:bg-neutral-800 transition-all active:scale-95 flex justify-center items-center gap-3">
                    <span>Add to Bag</span>
                  </button>

                  <div class="space-y-6 pt-4">
                    <h3 class="text-[10px] font-bold uppercase tracking-[0.3em] text-neutral-400 border-b border-neutral-100 pb-2">Product Details</h3>
                    <table class="w-full text-[12px] border-separate border-spacing-y-3">
                      <tbody>
                        {[
                          { l: 'Color', v: product.color }, { l: 'Material', v: product.exterior_material },
                          { l: 'Hardware', v: product.hardware_color }, { l: 'Dimensions', v: product.dimensions },
                          { l: 'Year', v: product.production_year }, { l: 'Includes', v: product.inclusions }
                        ].map(row => row.v && (
                          <tr key={row.l}>
                            <td class="text-neutral-400 uppercase tracking-widest text-[9px] font-bold w-1/3 py-1">{row.l}</td>
                            <td class="text-neutral-900 font-medium py-1">{row.v}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div class="pt-6 border-t border-neutral-100">
                    <h3 class="text-[10px] font-bold uppercase tracking-[0.3em] text-neutral-400 mb-6">Description</h3>
                    <div class="prose prose-sm max-w-none text-neutral-500 leading-relaxed font-light text-[13px]" dangerouslySetInnerHTML={{ __html: product.description }} />
                  </div>
                </div>
              </div>

              {/* RELATED PRODUCTS */}
              {relatedProducts.length > 0 && (
                <div class="mt-32 pt-20 border-t border-neutral-100">
                  <h2 class="text-2xl font-serif italic text-center mb-16 uppercase tracking-widest">You May Also Like</h2>
                  <div class="grid grid-cols-2 md:grid-cols-4 gap-8">
                    {relatedProducts.map((p: any) => (
                      <a href={`/shop/${p.slug}`} class="group space-y-4">
                        <div class="aspect-[3/4] overflow-hidden bg-neutral-50 border border-neutral-50">
                          <img src={JSON.parse(p.images_json || '[]')[0]} class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt={p.name} />
                        </div>
                        <div class="text-center">
                          <p class="text-[9px] font-bold text-neutral-400 uppercase tracking-widest">{p.brand}</p>
                          <h3 class="text-[10px] font-bold uppercase tracking-widest mt-1 line-clamp-1">{p.name}</h3>
                          <p class="text-[11px] mt-2 font-bold tracking-tighter">{formatIDR(p.price)}</p>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* ==========================================
               TAMPILAN GRID KATEGORI (HYBRID ROUTE)
               ========================================== */
            <div class="max-w-[1200px] mx-auto py-20 px-6">
              <div class="text-center mb-20 space-y-4">
                <h1 class="text-5xl font-serif italic uppercase tracking-[0.2em]">{parentCategory.name}</h1>
                <div class="w-20 h-px bg-black mx-auto"></div>
                <p class="text-[10px] uppercase tracking-[0.4em] text-neutral-400">Showing {productsByCategory.length} items</p>
              </div>
              <div class="grid grid-cols-2 md:grid-cols-4 gap-x-8 gap-y-16">
                {productsByCategory.map((p: any) => (
                  <a href={`/shop/${p.slug}`} class="group space-y-5">
                    <div class="aspect-[3/4] overflow-hidden bg-neutral-50 border border-neutral-100">
                      <img src={JSON.parse(p.images_json || '[]')[0]} class="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110" alt={p.name} />
                    </div>
                    <div class="space-y-1">
                      <p class="text-[9px] font-bold text-neutral-400 uppercase tracking-[0.3em]">{p.brand}</p>
                      <h3 class="text-[11px] font-bold uppercase tracking-widest leading-tight">{p.name}</h3>
                      <p class="text-[12px] font-bold pt-2">{formatIDR(p.price)}</p>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          )}
        </main>
		{/* ==========================================
           ZOOM OVERLAY: FULLSCREEN VIEW
           ========================================== */}
        <div id="zoom-overlay" class="fixed inset-0 bg-white z-[500] hidden flex flex-col overflow-hidden">
          <div class="p-4 flex justify-end absolute top-0 right-0 z-[520]">
            <button onclick="window.closeZoom()" class="p-4 hover:rotate-90 transition-transform text-neutral-400 hover:text-black">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path d="M6 18L18 6M6 6l12 12" stroke-width="1.5"/>
              </svg>
            </button>
          </div>
          <div class="flex-1 flex flex-row items-center justify-center h-full w-full px-6 md:px-20 gap-16">
            <div class="hidden md:flex flex-col items-center w-20 gap-4">
              <div class="swiper zoom-thumb-swiper h-[600px] w-full">
                <div class="swiper-wrapper">
                  {(product ? images : []).map((img: string, i: number) => (
                    <div key={i} class="swiper-slide !h-20 !w-20 cursor-pointer border border-neutral-100 hover:border-black transition-all bg-white overflow-hidden">
                      <img src={img} class="w-full h-full object-cover aspect-square" alt="zoom thumb" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div class="flex-1 flex items-center justify-center relative h-full w-full max-w-[800px]">
              <div class="swiper zoom-main-swiper h-full w-full">
                <div class="swiper-wrapper">
                  {(product ? images : []).map((img: string, idx: number) => (
                    <div key={idx} class="swiper-slide flex items-center justify-center h-full w-full">
                      <img src={img} class="w-full h-full object-contain aspect-square shadow-2xl" alt="zoom main" />
                    </div>
                  ))}
                </div>
                <div class="swiper-button-next !text-black !right-[-60px] !top-1/2 !-translate-y-1/2"></div>
                <div class="swiper-button-prev !text-black !left-[-60px] !top-1/2 !-translate-y-1/2"></div>
              </div>
            </div>
          </div>
        </div>

        {/* ==========================================
           FOOTER: LUXURY BLACK THEME
           ========================================== */}
        <footer class="w-full bg-black py-24 px-6 mt-[10px]">
          <div class="max-w-[1200px] mx-auto grid grid-cols-1 md:grid-cols-4 gap-20 text-left">
            {footerData.columns?.map((col: any) => (
              <div class="space-y-8">
                {col.image && (
                  <div class="mb-6">
                    <img src={col.image} class="h-10 md:h-12 object-contain brightness-0 invert" alt={col.title} />
                  </div>
                )}
                <h5 class="text-[11px] font-bold uppercase tracking-[0.4em] text-white">{col.title}</h5>
                {col.text && (
                  <div class="text-[11px] leading-relaxed font-light max-w-[280px] text-white" dangerouslySetInnerHTML={{ __html: col.text }} />
                )}
                {col.links && col.links.length > 0 && (
                  <ul class="space-y-5">
                    {col.links.map((lnk: any) => (
                      <li>
                        <a href={lnk.url} class="text-[11px] uppercase tracking-[0.1em] hover:pl-2 transition-all block text-white">{lnk.name}</a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
          <div class="max-w-[1200px] mx-auto mt-24 pt-12 border-t border-white/10 flex flex-col md:flex-row justify-between items-center gap-6">
             <span class="text-[11px] font-bold uppercase tracking-widest text-white">&copy; {new Date().getFullYear()} {siteTitle}.</span>
             <div class="flex gap-8 text-[11px] font-bold uppercase tracking-widest text-white">
               <a href="/terms" class="hover:opacity-50">Terms</a>
               <a href="/privacy" class="hover:opacity-50">Privacy</a>
             </div>
          </div>
        </footer>

        <script src="https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.js"></script>
        <script dangerouslySetInnerHTML={{ __html: `
          let mSw, tSw, zmSw, ztSw;
          
          const pObj = ${product ? JSON.stringify({ id: product.id, name: product.name, brand: product.brand, price: product.price, image: images[0] }) : 'null'};

          const formatIDR = (p) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(p);

          window.updateCartUI = () => {
            const cart = JSON.parse(localStorage.getItem('premium_cart')) || [];
            const count = cart.reduce((sum, item) => sum + item.quantity, 0);
            document.querySelectorAll('.cart-badge').forEach(el => el.textContent = count);
            
            const emptyState = document.getElementById('cart-empty-state');
            const itemsContainer = document.getElementById('cart-items-list');
            const subtotalEl = document.getElementById('cart-subtotal');
            const checkoutBtn = document.getElementById('cart-checkout-btn');

            if (!emptyState) return;

            if (cart.length === 0) {
              emptyState.style.display = 'flex';
              itemsContainer.style.display = 'none';
              subtotalEl.textContent = 'Rp 0';
              checkoutBtn.classList.add('opacity-30', 'cursor-not-allowed');
              checkoutBtn.onclick = (e) => e.preventDefault();
            } else {
              emptyState.style.display = 'none';
              let total = 0; let html = '';
              cart.forEach((item, idx) => {
                total += item.price * item.quantity;
                html += \`
                  <div class="flex items-center gap-4 border-b border-neutral-100 py-4">
                    <img src="\${item.image}" class="w-16 h-20 object-cover border border-neutral-50" />
                    <div class="flex-1 space-y-1">
                      <h4 class="text-[10px] font-bold uppercase tracking-widest line-clamp-1">\${item.name}</h4>
                      <p class="text-[9px] uppercase tracking-widest text-neutral-400">\${item.brand}</p>
                      <div class="flex items-center gap-3 mt-2">
                        <button onclick="window.updateQty(\${idx}, -1)" class="p-1 hover:text-neutral-400 transition">-</button>
                        <span class="text-[10px]">\${item.quantity}</span>
                        <button onclick="window.updateQty(\${idx}, 1)" class="p-1 hover:text-neutral-400 transition">+</button>
                      </div>
                    </div>
                    <div class="text-[10px] font-bold tracking-widest">\${formatIDR(item.price * item.quantity)}</div>
                    <button onclick="window.removeCartItem(\${idx})" class="p-2 text-neutral-300 hover:text-red-500 transition">×</button>
                  </div>
                \`;
              });
              itemsContainer.innerHTML = html;
              itemsContainer.style.display = 'block';
              subtotalEl.textContent = formatIDR(total);
              checkoutBtn.classList.remove('opacity-30', 'cursor-not-allowed');
              checkoutBtn.onclick = () => window.location.href = '/checkout';
            }
          };

          window.addToCart = (product) => {
            let cart = JSON.parse(localStorage.getItem('premium_cart')) || [];
            const existing = cart.find(item => item.id === product.id);
            if (existing) { existing.quantity += 1; } else { cart.push({ ...product, quantity: 1 }); }
            localStorage.setItem('premium_cart', JSON.stringify(cart));
            window.updateCartUI();
          };

          window.updateQty = (idx, delta) => {
            let cart = JSON.parse(localStorage.getItem('premium_cart')) || [];
            if(cart[idx]) { cart[idx].quantity += delta; if(cart[idx].quantity <= 0) cart.splice(idx, 1); localStorage.setItem('premium_cart', JSON.stringify(cart)); window.updateCartUI(); }
          };

          window.removeCartItem = (idx) => {
            let cart = JSON.parse(localStorage.getItem('premium_cart')) || []; cart.splice(idx, 1); localStorage.setItem('premium_cart', JSON.stringify(cart)); window.updateCartUI();
          };

          function initInteractions() {
            const q = (s) => document.querySelector(s);
            const openCart = () => { q('#cart-overlay').classList.add('overlay-visible'); q('#cart-drawer').classList.add('drawer-open'); document.body.style.overflow = 'hidden'; };
            const closeCart = () => { q('#cart-overlay').classList.remove('overlay-visible'); q('#cart-drawer').classList.remove('drawer-open'); document.body.style.overflow = 'auto'; };
            const openMenu = () => { q('#mobile-menu-overlay').classList.add('overlay-visible'); q('#mobile-menu-drawer').classList.add('drawer-open'); document.body.style.overflow = 'hidden'; };
            const closeMenu = () => { q('#mobile-menu-overlay').classList.remove('overlay-visible'); q('#mobile-menu-drawer').classList.remove('drawer-open'); document.body.style.overflow = 'auto'; };

            if(q('#cart-trigger-desktop')) q('#cart-trigger-desktop').onclick = openCart;
            if(q('#cart-close')) q('#cart-close').onclick = closeCart;
            if(q('#cart-close-empty')) q('#cart-close-empty').onclick = closeCart;
            if(q('#cart-overlay')) q('#cart-overlay').onclick = (e) => { if(e.target === q('#cart-overlay')) closeCart(); };
            
            if(q('#mobile-menu-open')) q('#mobile-menu-open').onclick = openMenu;
            if(q('#mobile-menu-close')) q('#mobile-menu-close').onclick = closeMenu;
            if(q('#mobile-menu-overlay')) q('#mobile-menu-overlay').onclick = (e) => { if(e.target === q('#mobile-menu-overlay')) closeMenu(); };

            const btn = document.getElementById('add-to-bag-btn');
            if (btn && pObj) { btn.onclick = () => { window.addToCart(pObj); openCart(); }; }
          }

          function initProductGallery() {
            if(!document.querySelector('.product-thumb-swiper')) return;
            const isMob = window.innerWidth < 768;
            tSw = new Swiper(".product-thumb-swiper", { 
              direction: isMob ? 'horizontal' : 'vertical', 
              spaceBetween: 10, 
              slidesPerView: 'auto', 
              watchSlidesProgress: true, 
              freeMode: true 
            });
            mSw = new Swiper(".product-main-swiper", { 
              spaceBetween: 0, 
              navigation: { nextEl: ".swiper-button-next", prevEl: ".swiper-button-prev" }, 
              thumbs: { swiper: tSw } 
            });
            ztSw = new Swiper(".zoom-thumb-swiper", { 
              direction: 'vertical', 
              spaceBetween: 15, 
              slidesPerView: 'auto', 
              watchSlidesProgress: true, 
              freeMode: true 
            });
            zmSw = new Swiper(".zoom-main-swiper", { 
              centeredSlides: true, 
              slidesPerView: 1, 
              navigation: { nextEl: ".swiper-button-next", prevEl: ".swiper-button-prev" }, 
              thumbs: { swiper: ztSw }, 
              keyboard: { enabled: true } 
            });
          }
          
          document.addEventListener('DOMContentLoaded', () => {
            initProductGallery(); 
            initInteractions();
            window.updateCartUI();
          });

          window.addEventListener('resize', () => { if(tSw) tSw.destroy(); initProductGallery(); });
          window.openZoom = (i) => { 
            const overlay = document.getElementById('zoom-overlay');
            overlay.classList.remove('hidden'); 
            document.body.style.overflow = 'hidden'; 
            zmSw.update(); 
            ztSw.update(); 
            zmSw.slideTo(i, 0); 
          };
          window.closeZoom = () => { 
            document.getElementById('zoom-overlay').classList.add('hidden'); 
            document.body.style.overflow = ''; 
          };
        `}} />
      </body>
    </html>
  );
});