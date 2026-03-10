import { createRoute } from 'honox/factory';

export default createRoute(async (c) => {
  const db = c.env.DB;
  const { parent, child } = c.req.param(); // Mengambil 'women' dan 'bags'

  // 1. Ambil ID Category berdasarkan slug anak dan slug induknya
  const category: any = await db.prepare(`
    SELECT child.id, child.name as category_name, parent.name as parent_name 
    FROM categories child
    JOIN categories parent ON child.parent_id = parent.id
    WHERE parent.slug = ? AND child.slug = ?
  `).bind(parent, child).first();

  if (!category) {
    return c.notFound(); // Jika kombinasi parent/child tidak ada
  }

  // 2. Ambil Produk yang ada di kategori tersebut
  const { results: products } = await db.prepare(`
    SELECT * FROM products 
    WHERE category_id = ? AND is_active = 1
    ORDER BY created_at DESC
  `).bind(category.id).all();

  // 3. Render halaman dengan data yang didapat
  return c.render(
    <div class="max-w-[1200px] mx-auto py-12 px-6">
      {/* Breadcrumbs */}
      <nav class="text-[10px] uppercase tracking-widest mb-8 text-neutral-400">
        <a href="/shop" class="hover:text-black">Shop</a> / 
        <span class="mx-2">{category.parent_name}</span> / 
        <span class="text-black font-bold">{category.category_name}</span>
      </nav>

      <h1 class="text-3xl font-serif italic mb-10 uppercase tracking-widest">
        {category.parent_name}: {category.category_name}
      </h1>

      <div class="grid grid-cols-2 md:grid-cols-4 gap-8">
        {products.map((product: any) => (
          <div class="group">
            {/* Tampilkan produk di sini (sama dengan template shop lainnya) */}
            <a href={`/shop/${product.slug}`}>
               <img src={JSON.parse(product.images_json)[0]} class="w-full aspect-[3/4] object-cover" />
               <h3 class="mt-4 text-[11px] font-bold uppercase tracking-widest">{product.name}</h3>
               <p class="text-[11px] mt-1 italic opacity-60">Rp {product.price.toLocaleString()}</p>
            </a>
          </div>
        ))}
      </div>
    </div>
  );
});