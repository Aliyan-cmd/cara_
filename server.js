const path = require('path');
const express = require('express');
require('dotenv').config();
const pool = require('./db');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// GET /api/products?category=&q=
app.get('/api/products', async (req, res) => {
  try {
    const { category, q } = req.query;
    const conditions = [];
    const params = [];

    if (category && category !== 'All') {
      conditions.push('category = ?');
      params.push(category);
    }

    if (q && q.trim()) {
      conditions.push('(name LIKE ? OR description LIKE ?)');
      const term = `%${q.trim()}%`;
      params.push(term, term);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT id, name, description, price, category, image_url, stock FROM products ${whereClause} ORDER BY id ASC`,
      params
    );

    res.json(rows);
  } catch (err) {
    console.error('Error fetching products:', err);
    res.status(500).json({ error: 'Failed to load products from database.' });
  }
});

// POST /api/orders
app.post('/api/orders', async (req, res) => {
  const { customerName, customerEmail, shippingAddress, items } = req.body;

  if (!customerName || !customerEmail || !shippingAddress || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Please fill in all checkout fields and include at least one item.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    let totalAmount = 0;
    const verifiedItems = [];

    for (const item of items) {
      const productId = Number(item.productId);
      const quantity = Number(item.quantity);

      if (!Number.isInteger(productId) || !Number.isInteger(quantity) || quantity <= 0) {
        throw { status: 400, message: 'Invalid product or quantity in cart.' };
      }

      const [rows] = await conn.query(
        'SELECT id, name, price, stock FROM products WHERE id = ? FOR UPDATE',
        [productId]
      );

      if (rows.length === 0) {
        throw { status: 404, message: `Product #${productId} not found.` };
      }

      const product = rows[0];
      if (product.stock < quantity) {
        throw { status: 400, message: `Not enough stock for "${product.name}" (available: ${product.stock}).` };
      }

      const unitPrice = Number(product.price);
      totalAmount += unitPrice * quantity;
      verifiedItems.push({ productId, quantity, unitPrice });

      await conn.query('UPDATE products SET stock = stock - ? WHERE id = ?', [quantity, productId]);
    }

    const [orderResult] = await conn.query(
      'INSERT INTO orders (customer_name, customer_email, shipping_address, total_amount) VALUES (?, ?, ?, ?)',
      [customerName.trim(), customerEmail.trim(), shippingAddress.trim(), totalAmount.toFixed(2)]
    );

    const orderId = orderResult.insertId;

    for (const item of verifiedItems) {
      await conn.query(
        'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
        [orderId, item.productId, item.quantity, item.unitPrice.toFixed(2)]
      );
    }

    await conn.commit();
    res.status(201).json({ orderId, totalAmount: Number(totalAmount.toFixed(2)) });
  } catch (err) {
    await conn.rollback();
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }
    console.error('Error creating order:', err);
    res.status(500).json({ error: 'Failed to place order.' });
  } finally {
    conn.release();
  }
});

app.listen(PORT, () => {
  console.log(`Cara Shop server running at http://localhost:${PORT}`);
});
