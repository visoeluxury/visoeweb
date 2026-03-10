import { createRoute } from 'honox/factory';

export default createRoute(async (c) => {
  const id = c.req.param('id');
  const db = c.env.DB;

  const widget: any = await db.prepare("SELECT * FROM frontpage_widgets WHERE id = ?").bind(id).first();
  if (!widget) return c.text("Widget not found", 404);

  const data = JSON.parse(widget.content_json || '{"title_color":"#000000","map_url":"","items":[]}');

  return c.render(
    <div class="p-8 max-w-5xl mx-auto">
      <div class="flex justify-between items-center mb-8 border-b pb-4">
        <h1 class="text-xl font-bold uppercase tracking-widest">Edit Location Badge</h1>
        <a href="/admin/page-builder" class="text-xs border border-black px-4 py-2">BACK</a>
      </div>

      <form id="location-form" class="space-y-8">
        <input type="hidden" name="id" value={id} />
        
        {/* Title & Color Config */}
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white p-6 border shadow-sm">
          <div>
            <label class="block text-[10px] font-bold uppercase mb-2">Widget Title</label>
            <input type="text" name="title" defaultValue={widget.title} class="w-full border p-3 text-sm" />
          </div>
          <div>
            <label class="block text-[10px] font-bold uppercase mb-2">Title Font Color</label>
            <input type="color" name="title_color" defaultValue={data.title_color || "#000000"} class="w-full h-12 p-1 border" />
          </div>
        </div>

        {/* Map Config */}
        <div class="bg-white p-6 border shadow-sm">
          <label class="block text-[10px] font-bold uppercase mb-2">Google Maps Embed URL / Iframe</label>
          <textarea name="map_url" class="w-full border p-3 text-sm h-24" placeholder="Paste iframe or src URL here...">{data.map_url}</textarea>
          <p class="text-[9px] text-neutral-400 mt-2 italic">*Hanya masukkan URL di dalam src="..." jika menggunakan iframe.</p>
        </div>

        {/* Labels & Descriptions */}
        <div class="bg-white p-6 border shadow-sm">
          <label class="block text-[10px] font-bold uppercase mb-4">Details (Labels & Descriptions)</label>
          <div id="items-container" class="space-y-6">
            {data.items?.map((item: any) => (
              <div class="item-row border-b pb-6 space-y-3">
                <input type="text" placeholder="Label (e.g. ADDRESS)" value={item.label} class="item-label w-full border p-2 text-[10px] font-bold uppercase tracking-widest" />
                <textarea placeholder="Description (Support HTML/BR)" class="item-desc w-full border p-2 text-xs h-20">{item.description}</textarea>
                <button type="button" class="text-[9px] text-red-500 uppercase font-bold remove-item">Remove Item</button>
              </div>
            ))}
          </div>
          <button type="button" id="add-item" class="mt-4 w-full py-3 border-2 border-dashed text-[10px] font-bold uppercase">+ Add New Detail</button>
        </div>

        <button type="submit" class="w-full bg-black text-white py-4 text-[10px] font-bold uppercase tracking-[0.3em]">Save Location Widget</button>
      </form>

      <script dangerouslySetInnerHTML={{ __html: `
        const container = document.getElementById('items-container');
        document.getElementById('add-item').onclick = () => {
          const div = document.createElement('div');
          div.className = 'item-row border-b pb-6 space-y-3';
          div.innerHTML = \`
            <input type="text" placeholder="Label" class="item-label w-full border p-2 text-[10px] font-bold uppercase tracking-widest" />
            <textarea placeholder="Description (HTML)" class="item-desc w-full border p-2 text-xs h-20"></textarea>
            <button type="button" class="text-[9px] text-red-500 uppercase font-bold remove-item">Remove Item</button>
          \`;
          container.appendChild(div);
        };

        container.onclick = (e) => { if(e.target.classList.contains('remove-item')) e.target.parentElement.remove(); };

        document.getElementById('location-form').onsubmit = async (e) => {
          e.preventDefault();
          const items = Array.from(document.querySelectorAll('.item-row')).map(el => ({
            label: el.querySelector('.item-label').value,
            description: el.querySelector('.item-desc').value
          }));

          const payload = {
            id: "${id}",
            title: e.target.title.value,
            content_json: JSON.stringify({ 
              title_color: e.target.title_color.value,
              map_url: e.target.map_url.value,
              items: items 
            })
          };

          const res = await fetch('/api/page-builder/update', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          if(res.ok) alert('Saved!');
        };
      `}} />
    </div>
  );
});