import { Hono } from 'hono';

const app = new Hono();

app.post('/', async (c) => {
  try {
    const body = await c.req.json();
    const db = c.env.DB;

    const { items } = body;

    if (!items || !Array.isArray(items)) {
      return c.json({ 
        success: false, 
        error: 'Invalid data format. "items" array is required.' 
      }, 400);
    }

    // PERBAIKAN: Menggunakan frontpage_widgets dan display_order. 
    // Menghapus updated_at karena kolom tersebut tidak ada di tabel ini.
    const statements = items.map((item: any) => 
      db.prepare("UPDATE frontpage_widgets SET display_order = ? WHERE id = ?")
        .bind(item.order, item.id)
    );

    await db.batch(statements);

    return c.json({ 
      success: true, 
      message: 'Widget order updated successfully' 
    });

  } catch (err: any) {
    console.error("Reorder API Error:", err.message);
    return c.json({ 
      success: false, 
      error: err.message 
    }, 500);
  }
});

export default app;