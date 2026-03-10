import { createRoute } from 'honox/factory';

export default createRoute(async (c) => {
  const db = c.env.DB;

  try {
    // 1. FIX: AMBIL NAMA WEBSITE DARI TABEL store_settings (Bukan settings)
    let siteTitle = 'Visoe Luxury';
    try {
      const storeSettingsRow: any = await db.prepare("SELECT config_json FROM store_settings WHERE id = 'GLOBAL'").first();
      if (storeSettingsRow && storeSettingsRow.config_json) {
        const parsedSettings = JSON.parse(storeSettingsRow.config_json);
        siteTitle = parsedSettings.store_name || parsedSettings.site_title || 'Visoe Luxury';
      }
    } catch (e) {}

    // 2. CARI DATA HALAMAN HOME
    const page: any = await db.prepare("SELECT * FROM pages WHERE slug = '/' OR slug = 'home'").first();
    const pageTitle = page ? page.title : 'Home';

    // 3. AMBIL WIDGET HEADER & FOOTER (GLOBAL)
    const headerRow: any = await db.prepare("SELECT content_json FROM frontpage_widgets WHERE widget_type = 'header_widget' AND is_active = 1 ORDER BY id DESC LIMIT 1").first();
    const footerRow: any = await db.prepare("SELECT content_json FROM frontpage_widgets WHERE widget_type = 'footer_widget' AND is_active = 1 ORDER BY id DESC LIMIT 1").first();
    
    let headerData = headerRow ? JSON.parse(headerRow.content_json || '{}') : {};
    let footerData = footerRow ? JSON.parse(footerRow.content_json || '{}') : {};

    if (!headerData.menu || headerData.menu.length === 0) {
      headerData.menu = [{ title: 'Shop', url: '/shop', columns: [] }];
    }
    if (!footerData.columns || footerData.columns.length === 0) {
      footerData.columns = [{ title: 'Company', links: [{ name: 'About Us', url: '/about' }] }];
    }

    // 4. AMBIL WIDGET KONTEN DI TENGAH
    const { results: widgets } = await db.prepare(
      "SELECT * FROM frontpage_widgets WHERE page_id = 'home' AND widget_type NOT IN ('header_widget', 'footer_widget') AND is_active = 1 ORDER BY display_order ASC"
    ).all();

    const formatIDR = (p: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(p || 0);

    return c.html(
      <html lang="id">
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>{pageTitle} | {siteTitle}</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.css" />
          <style dangerouslySetInnerHTML={{ __html: `
            @import url('https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,wght@0,400..900;1,400..900&family=Inter:wght@100..900&display=swap');
            body { font-family: 'Inter', sans-serif; background: white; color: #1a1a1a; margin: 0; overflow-x: hidden; }
            .font-serif { font-family: 'Bodoni Moda', serif; }
            .mega-menu-transition { transition: all 0.3s ease-in-out; }
            .nav-link { position: relative; padding-bottom: 4px; }
            .nav-link::after { content: ''; position: absolute; width: 0; height: 1.5px; bottom: 0; left: 0; background-color: black; transition: width 0.3s ease; }
            .nav-link:hover::after { width: 100%; }
            .drawer-transform { transform: translateX(100%); transition: transform 0.5s cubic-bezier(0.4, 0, 0.2, 1); }
            .drawer-open { transform: translateX(0) !important; }
            .overlay-fade { opacity: 0; visibility: hidden; transition: all 0.5s ease; }
            .overlay-visible { opacity: 1 !important; visibility: visible !important; }
          `}} />
        </head>
        <body class="flex flex-col min-h-screen">
          {headerData.favicon && <link rel="icon" href={headerData.favicon} />}

          <header class="w-full bg-white z-[100] sticky top-0 border-b border-neutral-100 shadow-sm">
			  {/* 1. TOP BAR - Tetap di paling atas */}
			  <div class="w-full border-b border-neutral-50 py-2 hidden md:block">
				<div class="max-w-[1200px] mx-auto px-6 flex justify-end">
				  <span class="text-[9px] tracking-[0.3em] text-neutral-400 uppercase">
					{headerData.top_bar_text || "Need Help? WA: +65 81234567890"}
				  </span>
				</div>
			  </div>

			  {/* 2. MAIN BAR: SEARCH | LOGO TENGAH | ICONS */}
			  <div class="max-w-[1200px] mx-auto px-6 py-6 hidden md:grid grid-cols-3 items-center">
				{/* Kiri: Search */}
				<form action="/shop" method="GET" class="flex items-center gap-2 group w-fit">
				  <button type="submit" class="p-1 cursor-pointer">
					<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
					  <path d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
					</svg>
				  </button>
				  <input
					type="text"
					name="search"
					placeholder="SEARCH..."
					class="text-[10px] font-bold uppercase tracking-[0.2em] outline-none border-b border-transparent focus:border-black bg-transparent w-24 focus:w-40 transition-all placeholder-neutral-400 group-hover:placeholder-black"
				  />
				</form>

				{/* Tengah: Logo (Sesuai Screenshot 89) */}
				<div class="flex justify-center">
				  <a href="/">
					<img
					  src={headerData.logo_desktop || headerData.logo || '/logo.png'}
					  style={{ width: headerData.logo_width_desktop || '200px' }}
					  class="object-contain"
					  alt={siteTitle}
					/>
				  </a>
				</div>

				{/* Kanan: Sign In & Cart */}
				<div class="flex justify-end items-center gap-8">
				  <a href="/login" class="flex items-center gap-2 group">
					<svg class="w-5 h-5 text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
					  <path d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
					</svg>
					<span class="text-[10px] font-bold uppercase tracking-[0.2em]">Sign In</span>
				  </a>
				  <button id="cart-trigger-desktop" class="flex items-center gap-2 relative group">
					<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.2">
					  <path d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z" />
					</svg>
					<span class="cart-badge absolute -top-1 -right-2 bg-black text-white text-[7px] w-4 h-4 flex items-center justify-center rounded-full font-bold">0</span>
				  </button>
				</div>
			  </div>

			  {/* 3. MENU BAR: CENTERED DI BAWAH LOGO */}
			  <div class="w-full border-t border-neutral-50 hidden md:block">
				<div class="max-w-[1200px] mx-auto px-6 flex justify-center items-center h-12 gap-12 relative">
				  {headerData.menu?.map((cat: any) => (
					<div class="group h-full flex items-center">
					  <a
						href={cat.url}
						/* Class 'uppercase' dihapus agar teks sesuai database dan link tidak 404 */
						class="text-[10px] font-bold tracking-[0.2em] nav-link transition-colors hover:text-neutral-400 flex items-center gap-1 h-full"
					  >
						{cat.title}
						{cat.columns?.length > 0 && (
						  <svg class="w-3 h-3 opacity-40 group-hover:rotate-180 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
							<path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
						  </svg>
						)}
					  </a>
					  {/* Mega Menu Overlay */}
					  {cat.columns?.length > 0 && (
						<div class="absolute left-0 top-full w-full bg-white border-b border-neutral-100 shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible mega-menu-transition translate-y-2 group-hover:translate-y-0 z-[200]">
						  <div class="max-w-[1200px] mx-auto grid grid-cols-4 gap-12 p-12 text-left">
							{cat.columns.map((col: any) => (
							  <div class="space-y-6">
								<h4 class="text-[9px] font-bold uppercase tracking-[0.4em] text-neutral-400 border-b border-neutral-50 pb-2">{col.heading}</h4>
								<ul class="space-y-4">
								  {col.links.map((lnk: any) => (
									<li>
									  <a href={lnk.url} class="text-[11px] tracking-widest hover:pl-2 transition-all block text-neutral-600 hover:text-black">
										{lnk.name}
									  </a>
									</li>
								  ))}
								</ul>
							  </div>
							))}
						  </div>
						</div>
					  )}
					</div>
				  ))}
				</div>
			  </div>

			  {/* 4. MOBILE HEADER - Tetap Sticky mengikuti parent header */}
			  <div class="md:hidden bg-white px-4 py-4 flex justify-between items-center relative border-b border-neutral-50">
				<button id="mobile-menu-open" class="p-1">
				  <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
					<path d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
				  </svg>
				</button>
				<div class="absolute left-1/2 -translate-x-1/2">
				  <a href="/">
					<img
					  src={headerData.logo_mobile || headerData.logo || '/logo.png'}
					  style={{ width: headerData.logo_width_mobile || '45px' }}
					  class="object-contain"
					  alt={siteTitle}
					/>
				  </a>
				</div>
				<button id="cart-trigger-mobile" class="relative">
				  <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.2">
					<path d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z" />
				  </svg>
				  <span class="cart-badge absolute top-0 -right-2 bg-black text-white text-[7px] w-4 h-4 flex items-center justify-center rounded-full font-bold">0</span>
				</button>
			  </div>

			  {/* CART OVERLAY & MOBILE MENU DRAWERS (Hidden by default) */}
			  <div id="cart-overlay" class="fixed inset-0 bg-black/40 z-[300] overlay-fade">
				<div id="cart-drawer" class="absolute right-0 top-0 h-full w-full md:w-[450px] bg-white shadow-2xl drawer-transform flex flex-col">
				  <div class="p-6 border-b flex justify-between items-center">
					<span class="text-[10px] font-bold uppercase tracking-[0.3em]">Shopping Bag (<span class="cart-badge">0</span>)</span>
					<button id="cart-close" class="p-2 uppercase text-[9px] font-bold tracking-widest opacity-40 hover:opacity-100 transition-opacity">Close</button>
				  </div>
				  {/* ... Rest of Cart content ... */}
				  <div id="cart-empty-state" class="flex-1 overflow-y-auto p-12 flex flex-col items-center justify-center text-center">
					<svg class="w-16 h-16 opacity-5 mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					  <path d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" stroke-width="1" />
					</svg>
					<p class="text-[11px] uppercase tracking-[0.2em] opacity-30">Your bag is currently empty.</p>
					<button id="cart-close-empty" class="mt-8 border border-black px-10 py-4 text-[9px] font-bold uppercase tracking-widest hover:bg-black hover:text-white transition-all">Start Shopping</button>
				  </div>
				  <div id="cart-items-list" class="flex-1 overflow-y-auto p-6 hidden"></div>
				  <div class="p-8 border-t bg-neutral-50 space-y-6">
					<div class="flex justify-between text-[11px] font-bold uppercase tracking-widest">
					  <span>Subtotal</span>
					  <span id="cart-subtotal">Rp 0</span>
					</div>
					<button id="cart-checkout-btn" class="w-full bg-black text-white py-5 text-[10px] font-bold uppercase tracking-[0.3em] opacity-30 cursor-not-allowed transition-all">Proceed to Checkout</button>
				  </div>
				</div>
			  </div>

			  <div id="mobile-menu-overlay" class="fixed inset-0 bg-black/40 z-[250] overlay-fade">
				<div id="mobile-menu-drawer" class="absolute left-0 top-0 h-full w-[85%] bg-white shadow-2xl translate-x-[-100%] transition-transform duration-500 flex flex-col">
				  <div class="p-6 border-b flex justify-between items-center">
					<span class="text-[10px] font-bold uppercase tracking-widest">Navigation</span>
					<button id="mobile-menu-close" class="p-2 uppercase text-[9px] font-bold tracking-widest opacity-40">Close</button>
				  </div>
				  <div class="flex-1 overflow-y-auto px-8 py-12 space-y-10">
					<form action="/shop" method="GET" class="flex items-center gap-2 border-b border-neutral-100 pb-2">
					  <input type="text" name="search" placeholder="SEARCH..." class="w-full text-[10px] font-bold uppercase tracking-[0.2em] outline-none bg-transparent" />
					  <button type="submit">
						<svg class="w-4 h-4 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" /></svg>
					  </button>
					</form>
					{headerData.menu?.map((cat: any) => (
					  <div class="space-y-4">
						<a href={cat.url} class="text-xl font-serif italic uppercase tracking-widest block border-b border-neutral-50 pb-2">
						  {cat.title}
						</a>
					  </div>
					))}
				  </div>
				</div>
			  </div>
			</header>

          <main class="flex-1 pb-24">
            {await Promise.all(widgets.map(async (widget) => {
              let data: any = {};
              try { data = JSON.parse(widget.content_json || '{}'); } catch(e) { data = {}; }

              if (widget.widget_type === 'hero_slider') {
                return (
                  <div class="max-w-[1200px] mx-auto px-4 md:px-6 mt-6 md:mt-10">
                    <div class="swiper hero-slider h-[250px] md:h-[450px] overflow-hidden relative shadow-sm">
                      <div class="swiper-wrapper">{data.slides?.map((s: any) => (<div class="swiper-slide relative"><img src={s.image} class="w-full h-full object-cover" loading="lazy" /><div class="absolute inset-0 bg-black/5"></div><a href={s.link || '#'} class="absolute inset-0"></a></div>))}</div>
                      <div class="swiper-pagination"></div>
                    </div>
                  </div>
                );
              }

              if (widget.widget_type === 'icon_nav') {
                return (
                  <div class="max-w-[1200px] mx-auto px-4 md:px-6 text-center mt-12 md:mt-20">
                    <div class="flex flex-wrap justify-center gap-6 md:gap-12">
                      {data.items?.map((item: any) => (
                        <a href={item.link || '#'} class="flex flex-col items-center group w-20 md:w-28">
                          <div class="w-16 h-16 md:w-24 md:h-24 rounded-full border border-neutral-100 p-1 group-hover:border-black transition-all bg-white overflow-hidden shadow-sm"><img src={item.image} class="w-full h-full object-cover rounded-full" alt={item.title} /></div>
                          <span class="text-[9px] md:text-[10px] font-bold uppercase tracking-widest mt-4 leading-tight">{item.title}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                );
              }

              if (widget.widget_type === 'new_arrivals' || widget.widget_type === 'featured_products') {
                const productIds = data.product_ids || [];
                let products: any[] = [];
                if (productIds.length > 0) {
                  const formattedIds = productIds.map((id: string) => `'${id}'`).join(',');
                  const { results } = await db.prepare(`SELECT * FROM products WHERE id IN (${formattedIds}) AND is_active = 1`).all();
                  products = results;
                }
                return (
                  <div class="max-w-[1200px] mx-auto px-4 md:px-6 mt-24">
                    <div class="flex flex-col md:flex-row justify-between items-center md:items-end mb-12 border-b border-neutral-100 pb-8 gap-4 text-center md:text-left">
                       <h2 class="text-3xl font-serif italic uppercase tracking-widest leading-none">{widget.title}</h2>
                       <a href="/shop" class="text-[10px] font-bold uppercase border-b border-black pb-1 tracking-[0.3em] hover:opacity-50 transition-opacity">Discover All</a>
                    </div>
                    
                    <div class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-x-6 gap-y-12">
                      {products.map((p: any) => {
                        let imgs = JSON.parse(p.images_json || '[]');
                        return (
                          <div class="group relative flex flex-col bg-white">
                            <div class="absolute top-2 left-2 z-10 flex flex-col gap-1 pointer-events-none"></div>
                            <button class="absolute top-2 right-2 z-10 p-2 bg-white/90 backdrop-blur-sm rounded-full opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-white hover:text-red-500 hover:scale-110 shadow-sm" aria-label="Add to Wishlist">
                              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" /></svg>
                            </button>
                            <a href={`/shop/${p.slug}`} class="flex flex-col h-full">
                              <div class="aspect-[4/5] overflow-hidden bg-neutral-50 mb-4 relative border border-neutral-100">
                                 <img src={imgs[0]} class="w-full h-full object-cover group-hover:scale-105 transition-all duration-700" alt={p.name} />
                              </div>
                              <div class="space-y-1.5 text-center flex-1 flex flex-col justify-between">
                                <div><h4 class="text-[10px] uppercase font-bold tracking-[0.2em] line-clamp-1">{p.name}</h4><p class="text-[10px] italic opacity-40 mt-1">{p.brand || siteTitle}</p></div>
                                <p class="text-[11px] font-bold tracking-widest mt-2">{formatIDR(p.price)}</p>
                              </div>
                            </a>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              }

              if (widget.widget_type === 'pricing_block') {
                const gridMap: any = { '1': 'grid-cols-1', '2': 'md:grid-cols-2', '3': 'md:grid-cols-3', '4': 'md:grid-cols-4' };
                return (
                  <div class="max-w-[1200px] mx-auto px-4 md:px-6 mt-20">
                    <div class={`grid grid-cols-1 ${gridMap[data.layout] || 'md:grid-cols-3'} gap-6 md:gap-8`}>
                      {data.plans?.map((p: any) => (
                        <div class={`p-10 border ${p.highlight ? 'bg-black text-white shadow-xl' : 'bg-neutral-50 border-neutral-100'} flex flex-col text-left transition-all hover:scale-[1.01]`}>
                          <h3 class="text-[10px] font-bold uppercase tracking-widest mb-4 opacity-50">{p.name}</h3>
                          <div class="text-3xl font-serif italic mb-8">{p.price}</div>
                          <ul class="space-y-4 mb-12 flex-1 text-[11px] opacity-70 leading-relaxed">{p.features?.map((f: string) => <li class="flex gap-3"><span>—</span> {f}</li>)}</ul>
                          <a href={p.button_url} class={`py-4 text-center text-[9px] font-bold uppercase tracking-[0.3em] transition ${p.highlight ? 'bg-white text-black hover:bg-neutral-200' : 'bg-black text-white hover:bg-neutral-800'}`}>{p.button_text}</a>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              }

              if (widget.widget_type === 'promo_banner') {
				  return (
					<div class="max-w-[1200px] mx-auto px-4 md:px-6 mt-20">
					  <div class="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
						{data.promos?.map((promo: any) => (
						  <div class="group space-y-6 text-center">
							{/* Perbaikan: Mengganti aspect-ratio dengan tinggi tetap 300px di desktop dan 200px di mobile */}
							<a 
							  href={promo.link || '#'} 
							  class="block h-[200px] md:h-[300px] overflow-hidden border border-neutral-100 shadow-sm relative"
							>
							  <img 
								src={promo.image} 
								class="w-full h-full object-cover group-hover:scale-105 transition-all duration-1000" 
								alt="Promo" 
							  />
							</a>
							<div class="space-y-3">
							  <h3 class="text-xl md:text-2xl font-serif italic uppercase tracking-widest">
								{promo.title}
							  </h3>
							  <p class="text-[10px] md:text-[11px] text-neutral-400 uppercase tracking-widest">
								{promo.subtitle}
							  </p>
							</div>
						  </div>
						))}
					  </div>
					</div>
				  );
				}

              if (widget.widget_type === 'countdown_widget') {
                const uid = `cd-${widget.id}`;
                return (
                  <div class="max-w-[1200px] mx-auto px-4 md:px-6 mt-20">
                    <div class="py-16 md:py-24 bg-black text-white text-center relative overflow-hidden shadow-2xl">
                      <h2 class="text-xl md:text-2xl font-serif italic tracking-[0.3em] uppercase mb-12 relative z-10">{widget.title}</h2>
                      <div id={uid} class="flex justify-center gap-6 md:gap-16 relative z-10">
                        <div class="flex flex-col"><span class="days text-4xl md:text-7xl font-light tracking-tighter">00</span><span class="text-[8px] uppercase tracking-widest opacity-40 mt-3">Days</span></div>
                        <div class="flex flex-col"><span class="hours text-4xl md:text-7xl font-light tracking-tighter">00</span><span class="text-[8px] uppercase tracking-widest opacity-40 mt-3">Hours</span></div>
                        <div class="flex flex-col"><span class="mins text-4xl md:text-7xl font-light tracking-tighter">00</span><span class="text-[8px] uppercase tracking-widest opacity-40 mt-3">Mins</span></div>
                        <div class="flex flex-col"><span class="secs text-4xl md:text-7xl font-light tracking-tighter">00</span><span class="text-[8px] uppercase tracking-widest opacity-40 mt-3">Secs</span></div>
                      </div>
                      <div id={`${uid}-exp`} class="hidden text-red-500 font-bold tracking-widest uppercase text-xs mt-6 z-10 relative">{data.expired_text || 'EXPIRED'}</div>
                      <script dangerouslySetInnerHTML={{ __html: `
                        (function(){
                          const target = new Date('${data.end_time}').getTime();
                          if(isNaN(target)) return;
                          const timer = setInterval(() => {
                            const now = new Date().getTime();
                            const dist = target - now;
                            const el = document.getElementById('${uid}');
                            if(!el) { clearInterval(timer); return; }
                            const expEl = document.getElementById('${uid}-exp');
                            if(dist < 0) { clearInterval(timer); el.style.display='none'; if(expEl) expEl.style.display='block'; return; }
                            const d = el.querySelector('.days');
                            const h = el.querySelector('.hours');
                            const m = el.querySelector('.mins');
                            const s = el.querySelector('.secs');
                            if(d) d.innerText = Math.floor(dist/(1000*60*60*24)).toString().padStart(2,'0');
                            if(h) h.innerText = Math.floor((dist%(1000*60*60*24))/(1000*60*60)).toString().padStart(2,'0');
                            if(m) m.innerText = Math.floor((dist%(1000*60*60))/(1000*60)).toString().padStart(2,'0');
                            if(s) s.innerText = Math.floor((dist%(1000*60))/1000).toString().padStart(2,'0');
                          }, 1000);
                        })()
                      `}} />
                    </div>
                  </div>
                );
              }
				
				// RENDERER UNTUK JENIS 2 (2 KOLOM)
				if (widget.widget_type === 'trust_badges_2') {
				  // Parse data JSON dari database
				  let data: any = {};
				  try { data = JSON.parse(widget.content_json || '{"badges":[]}'); } catch(e) { data = { badges: [] }; }

				  return (
					<div class="max-w-[1200px] mx-auto px-4 md:px-6 mt-32 mb-20">
					  {/* Judul di Tengah Atas - Sesuai Request */}
					  <div class="text-center mb-16">
						<h2 class="text-3xl md:text-5xl font-serif italic uppercase tracking-[0.3em] text-black">
						  {widget.title}
						</h2>
						<div class="w-24 h-[1px] bg-black mx-auto mt-8 opacity-20"></div>
					  </div>

					  {/* Grid 2 Kolom (1200px / 2 = 600px per kolom) */}
					  <div class="grid grid-cols-1 md:grid-cols-2 gap-16 md:gap-24">
						{data.badges?.map((badge: any) => (
						  <div class="flex flex-col items-center text-center space-y-10">
							{/* Ukuran Ikon Ditingkatkan ke w-32 */}
							{badge.image && (
							  <img 
								src={badge.image} 
								class="w-24 h-24 md:w-32 md:h-32 object-contain" 
								alt={badge.title} 
							  />
							)}
							
							<div class="space-y-6">
							  {/* Ukuran Judul Badge Menjadi Lebih Besar (text-xl) */}
							  <h4 class="text-lg md:text-xl font-bold tracking-[0.4em] uppercase text-black">
								{badge.title}
							  </h4>
							  
							  {/* Deskripsi Mendukung HTML (<br/>) dan Berwarna Hitam */}
							  <div 
								class="text-sm md:text-lg text-black leading-relaxed max-w-[500px] mx-auto font-light"
								dangerouslySetInnerHTML={{ __html: badge.description }}
							  />
							</div>
						  </div>
						))}
					  </div>
					</div>
				  );
				}
				
				if (widget.widget_type === 'location_badge') {
				  let data: any = {};
				  try { data = JSON.parse(widget.content_json || '{}'); } catch(e) { data = {}; }

				  return (
					<div class="max-w-[1200px] mx-auto px-4 md:px-6 mt-32 mb-24">
					  {/* JUDUL: Centered Top */}
					  <div class="text-center mb-24">
						<h3 
						  class="text-4xl md:text-6xl font-serif italic uppercase tracking-[0.4em]" 
						  style={{ color: data.title_color || '#000000' }}
						>
						  {widget.title}
						</h3>
						<div class="w-32 h-[1px] bg-black mx-auto mt-10 opacity-20"></div>
					  </div>

					  <div class="grid grid-cols-1 md:grid-cols-2 gap-16 md:gap-32 items-start">
						{/* SISI KIRI: MAP EMBED (WARNA ASLI - TANPA FILTER) */}
						<div class="w-full aspect-[4/5] md:aspect-auto bg-neutral-50 overflow-hidden border border-neutral-100">
						  <iframe 
							src={data.map_url?.includes('iframe') ? data.map_url.match(/src="([^"]+)"/)?.[1] : data.map_url}
							class="w-full h-full border-0" 
							allowfullscreen="" 
							loading="lazy"
						  ></iframe>
						</div>

						{/* SISI KANAN: INFO (Label Kiri, Deskripsi Kanan) - TANPA GARIS APAPUN */}
						<div class="flex flex-col space-y-12">
						  {data.items?.map((item: any) => (
							<div class="flex items-start gap-8 md:gap-16">
							  {/* LABEL: KIRI, SANGAT TEBAL (BOLD), 11PX, HITAM */}
							  <div class="w-[120px] md:w-[150px] shrink-0">
								<h5 class="text-[11px] font-bold uppercase tracking-[0.3em] text-black leading-tight">
								  {item.label}
								</h5>
							  </div>

							  {/* DESCRIPTION: KANAN, SANGAT TEBAL (BOLD), 11PX, HITAM, SUPPORT HTML */}
							  <div 
								class="text-[11px] leading-relaxed font-bold uppercase tracking-[0.2em] text-black flex-1"
								dangerouslySetInnerHTML={{ __html: item.description }}
							  />
							</div>
						  ))}
						</div>
					  </div>
					</div>
				  );
				}
				
              if (widget.widget_type === 'custom_title' || widget.widget_type === 'custom_paragraph') {
                const Tag = widget.widget_type === 'custom_title' ? 'h2' : 'p';
                const styleClass = widget.widget_type === 'custom_title' ? `${data.font_size || 'text-3xl md:text-4xl'} font-serif italic uppercase tracking-[0.2em] mt-20` : `${data.font_size || 'text-sm md:text-base'} leading-relaxed font-light mt-10`;
                return (<div class="max-w-[1200px] mx-auto px-4 md:px-6" style={{ textAlign: data.align || 'center' }}><Tag class={styleClass} style={{ color: data.text_color }}>{data.text}</Tag></div>);
              }

              if (widget.widget_type === 'trust_badges') {
                return (
                  <div class="max-w-[1200px] mx-auto px-4 md:px-6 grid grid-cols-1 md:grid-cols-3 gap-12 text-center border-t border-neutral-100 pt-20 mt-20">
                    {data.badges?.map((badge: any) => (
                      <div class="space-y-4">
                        {badge.image && <img src={badge.image} class="w-12 h-12 mx-auto object-contain mb-4" alt="Trust Badge" />}
                        <h4 class="text-[10px] font-bold tracking-[0.3em] uppercase">{badge.title}</h4>
                        <p class="text-[11px] text-neutral-400 leading-relaxed max-w-[250px] mx-auto">{badge.description}</p>
                      </div>
                    ))}
                  </div>
                );
              }
              return null;
            }))}
          </main>

          {/* FOOTER: Background Hitam, Margin Top 10px */}
		<footer class="w-full bg-black py-24 px-6 mt-[10px]">
		  <div class="max-w-[1200px] mx-auto grid grid-cols-1 md:grid-cols-4 gap-20 text-left">
			
			{footerData.columns?.map((col: any) => (
			  <div class="space-y-8">
				{/* Render Gambar/Logo (Khusus Logo, ditambahkan filter invert agar terlihat di bg hitam jika aslinya gelap) */}
				{col.image && (
				  <div class="mb-6">
					<img 
					  src={col.image} 
					  class="h-10 md:h-12 object-contain brightness-0 invert" 
					  alt={col.title} 
					/>
				  </div>
				)}

				{/* Judul Kolom: Ukuran 11px, Warna Putih */}
				<h5 class="text-[11px] font-bold uppercase tracking-[0.4em] text-white">
				  {col.title}
				</h5>

				{/* Konten Teks: Support HTML (<br/>), Ukuran 11px, Warna Putih */}
				{col.text && (
				  <div 
					class="text-[11px] leading-relaxed font-light max-w-[280px] text-white"
					dangerouslySetInnerHTML={{ __html: col.text }}
				  />
				)}

				{/* Daftar Link: Ukuran 11px, Warna Putih */}
				{col.links && col.links.length > 0 && (
				  <ul class="space-y-5">
					{col.links.map((lnk: any) => (
					  <li>
						<a 
						  href={lnk.url} 
						  class="text-[11px] uppercase tracking-[0.1em] hover:pl-2 transition-all block text-white"
						>
						  {lnk.name}
						</a>
					  </li>
					))}
				  </ul>
				)}
			  </div>
			))}

		  </div>
		  
		  {/* Garis bawah dan Copyright: Warna Putih */}
		  <div class="max-w-[1200px] mx-auto mt-24 pt-12 border-t border-white/10 flex flex-col md:flex-row justify-between items-center gap-6">
			 <span class="text-[11px] font-bold uppercase tracking-widest text-white">
			   &copy; {new Date().getFullYear()} {siteTitle}.
			 </span>
			 <div class="flex gap-8 text-[11px] font-bold uppercase tracking-widest text-white">
			   <a href="/terms" class="hover:opacity-50">Terms</a>
			   <a href="/privacy" class="hover:opacity-50">Privacy</a>
			 </div>
		  </div>
		</footer>

          <script src="https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.js"></script>
          <script dangerouslySetInnerHTML={{ __html: `
            const formatIDR = (p) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(p);

            window.updateCartUI = () => {
              const cart = JSON.parse(localStorage.getItem('premium_cart')) || [];
              const count = cart.reduce((sum, item) => sum + item.quantity, 0);
              document.querySelectorAll('.cart-badge').forEach(el => el.textContent = count);
              const emptyState = document.getElementById('cart-empty-state');
              const itemsContainer = document.getElementById('cart-items-list');
              const subtotalEl = document.getElementById('cart-subtotal');
              const checkoutBtn = document.getElementById('cart-checkout-btn');

              if (cart.length === 0) {
                if (emptyState) emptyState.style.display = 'flex';
                if (itemsContainer) itemsContainer.style.display = 'none';
                if (subtotalEl) subtotalEl.textContent = 'Rp 0';
                if (checkoutBtn) { checkoutBtn.classList.add('opacity-30', 'cursor-not-allowed'); checkoutBtn.onclick = (e) => e.preventDefault(); }
              } else {
                if (emptyState) emptyState.style.display = 'none';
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
                if (itemsContainer) { itemsContainer.innerHTML = html; itemsContainer.style.display = 'block'; }
                if (subtotalEl) subtotalEl.textContent = formatIDR(total);
                if (checkoutBtn) { checkoutBtn.classList.remove('opacity-30', 'cursor-not-allowed'); checkoutBtn.onclick = () => window.location.href = '/checkout'; }
              }
            };

            window.updateQty = (idx, delta) => {
              let cart = JSON.parse(localStorage.getItem('premium_cart')) || [];
              if(cart[idx]) { cart[idx].quantity += delta; if(cart[idx].quantity <= 0) cart.splice(idx, 1); localStorage.setItem('premium_cart', JSON.stringify(cart)); window.updateCartUI(); }
            };

            window.removeCartItem = (idx) => {
              let cart = JSON.parse(localStorage.getItem('premium_cart')) || []; cart.splice(idx, 1); localStorage.setItem('premium_cart', JSON.stringify(cart)); window.updateCartUI();
            };

            document.addEventListener('DOMContentLoaded', () => {
              if(document.querySelector('.hero-slider')) new Swiper('.hero-slider', { loop: true, autoplay: { delay: 6000 }, pagination: { el: '.swiper-pagination', clickable: true }, effect: 'fade' });
              window.updateCartUI();
              const q = (s) => document.querySelector(s);
              const openCart = () => { q('#cart-overlay').classList.add('overlay-visible'); q('#cart-drawer').classList.add('drawer-open'); document.body.style.overflow = 'hidden'; };
              const closeCart = () => { q('#cart-overlay').classList.remove('overlay-visible'); q('#cart-drawer').classList.remove('drawer-open'); document.body.style.overflow = 'auto'; };
              if(q('#cart-trigger-desktop')) q('#cart-trigger-desktop').onclick = openCart;
              if(q('#cart-trigger-mobile')) q('#cart-trigger-mobile').onclick = openCart;
              if(q('#cart-close')) q('#cart-close').onclick = closeCart;
              if(q('#cart-close-empty')) q('#cart-close-empty').onclick = closeCart;
              if(q('#cart-overlay')) q('#cart-overlay').onclick = (e) => { if(e.target === q('#cart-overlay')) closeCart(); };
              
              const menuOverlay = q('#mobile-menu-overlay');
              const menuDrawer = q('#mobile-menu-drawer');
              const openMenu = () => { menuOverlay.classList.add('overlay-visible'); menuDrawer.classList.add('drawer-open'); document.body.style.overflow = 'hidden'; };
              const closeMenu = () => { menuOverlay.classList.remove('overlay-visible'); menuDrawer.classList.remove('drawer-open'); document.body.style.overflow = 'auto'; };
              
              if(q('#mobile-menu-open')) q('#mobile-menu-open').onclick = openMenu;
              if(q('#mobile-menu-close')) q('#mobile-menu-close').onclick = closeMenu;
              if(menuOverlay) menuOverlay.onclick = (e) => { if(e.target === menuOverlay) closeMenu(); };
            });
          `}} />
        </body>
      </html>
    );
  } catch (err: any) { 
    return c.text("System Error: " + err.message, 500); 
  }
});