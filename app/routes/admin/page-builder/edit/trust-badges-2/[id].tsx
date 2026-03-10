import { createRoute } from 'honox/factory';

export default createRoute(async (c) => {
  const id = c.req.param('id');
  const db = c.env.DB;

  // Ambil data widget dari tabel frontpage_widgets
  const widget: any = await db.prepare("SELECT * FROM frontpage_widgets WHERE id = ?").bind(id).first();
  if (!widget) return c.text("Widget not found", 404);

  const data = JSON.parse(widget.content_json || '{"badges":[]}');

  return c.render(
    <div class="p-8 max-w-5xl mx-auto">
      <div class="flex items-center justify-between mb-8">
        <h1 class="text-2xl font-bold uppercase tracking-widest">Edit Trust Badges 2 (Premium 2-Col)</h1>
        <a href="/admin/page-builder" class="text-xs border-b border-black">Back to Builder</a>
      </div>

      <form id="widget-form" class="space-y-8">
        <input type="hidden" name="id" value={id} />
        
        {/* Panel Config: Title & Status */}
        <div class="bg-white p-6 border border-neutral-200 shadow-sm space-y-4">
          <div>
            <label class="block text-[10px] font-bold uppercase tracking-widest mb-2">Main Title (Centered Top)</label>
            <input type="text" name="title" defaultValue={widget.title} class="w-full border p-3 text-sm focus:ring-1 focus:ring-black outline-none" />
          </div>
        </div>

        {/* Badges Editor */}
        <div class="bg-white p-6 border border-neutral-200 shadow-sm">
          <label class="block text-[10px] font-bold uppercase tracking-widest mb-4">Badge Items (Max 2 Recommended for this layout)</label>
          <div id="badges-container" class="space-y-6">
            {data.badges.map((badge: any, index: number) => (
              <div class="badge-item border-b border-neutral-100 pb-6 space-y-3">
                <div class="grid grid-cols-2 gap-4">
                  <input type="text" placeholder="Image URL" value={badge.image} class="badge-image border p-2 text-xs" />
                  <input type="text" placeholder="Badge Title" value={badge.title} class="badge-title border p-2 text-xs" />
                </div>
                <textarea placeholder="Description (Support HTML/BR)" class="badge-desc w-full border p-2 text-xs h-20">{badge.description}</textarea>
              </div>
            ))}
          </div>
          <button type="button" id="add-badge" class="mt-4 text-[10px] font-bold uppercase border border-dashed border-neutral-300 w-full py-3 hover:bg-neutral-50">+ Add New Badge</button>
        </div>

        <button type="submit" class="w-full bg-black text-white py-4 text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-neutral-800 transition-all">Save Changes</button>
      </form>

      <script dangerouslySetInnerHTML={{ __html: `
        const form = document.getElementById('widget-form');
        const container = document.getElementById('badges-container');
        const addButton = document.getElementById('add-badge');

        addButton.onclick = () => {
          const div = document.createElement('div');
          div.className = 'badge-item border-b border-neutral-100 pb-6 space-y-3';
          div.innerHTML = \`
            <div class="grid grid-cols-2 gap-4">
              <input type="text" placeholder="Image URL" class="badge-image border p-2 text-xs" />
              <input type="text" placeholder="Badge Title" class="badge-title border p-2 text-xs" />
            </div>
            <textarea placeholder="Description (Support HTML/BR)" class="badge-desc w-full border p-2 text-xs h-20"></textarea>
          \`;
          container.appendChild(div);
        };

        form.onsubmit = async (e) => {
          e.preventDefault();
          const items = Array.from(document.querySelectorAll('.badge-item')).map(el => ({
            image: el.querySelector('.badge-image').value,
            title: el.querySelector('.badge-title').value,
            description: el.querySelector('.badge-desc').value
          }));

          const payload = {
            id: "${id}",
            title: form.title.value,
            content_json: JSON.stringify({ badges: items })
          };

          const res = await fetch('/api/page-builder/update', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });

          if ((await res.json()).success) alert('Saved!');
        };
      `}} />
    </div>
  );
});