const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const { MongoClient } = require('mongodb');
require('dotenv').config();

const app = express();
const port = Number(process.env.PORT || 3000);
const mongoUri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || 'mexico_tipico_pos';

if (!mongoUri) {
  throw new Error('Falta MONGODB_URI en variables de entorno.');
}

const client = new MongoClient(mongoUri);
let db;

function todayKeyMexicoCity() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' });
}

const inventorySeedPath = path.join(__dirname, 'inventory-seed.json');
let inventorySeed = { catalog: [] };
try {
  inventorySeed = JSON.parse(fs.readFileSync(inventorySeedPath, 'utf8'));
} catch (err) {
  console.warn('No se leyó inventory-seed.json:', err.message);
}

function buildItemsFromCatalog(catalog) {
  const items = {};
  if (!Array.isArray(catalog)) return items;
  for (const s of catalog) {
    const stock = Number(s.stock) || 0;
    const lowAt = Math.min(stock, Math.max(0.01, Math.round(stock * 0.2 * 100) / 100));
    items[s.id] = { stock, lowAt };
  }
  return items;
}

/** Si no hay inventario en MongoDB, guarda catálogo + existencias iniciales. */
async function ensureInventoryInDatabase() {
  const col = db.collection('pos_inventory');
  const doc = await col.findOne({ _id: 'current' });
  const hasItems = doc?.items && Object.keys(doc.items).length > 0;

  if (!hasItems && inventorySeed.catalog.length > 0) {
    const items = buildItemsFromCatalog(inventorySeed.catalog);
    await col.updateOne(
      { _id: 'current' },
      {
        $set: {
          items,
          catalog: inventorySeed.catalog,
          updatedAt: new Date(),
          seededAt: new Date()
        }
      },
      { upsert: true }
    );
    console.log('Inventario guardado en MongoDB (colección pos_inventory, documento current).');
    return;
  }

  if (hasItems && (!doc.catalog || doc.catalog.length === 0) && inventorySeed.catalog.length > 0) {
    await col.updateOne(
      { _id: 'current' },
      { $set: { catalog: inventorySeed.catalog, updatedAt: new Date() } }
    );
    console.log('Catálogo de insumos actualizado en pos_inventory.');
  }
}

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', async (_req, res) => {
  try {
    await db.command({ ping: 1 });
    res.json({ ok: true, db: db.databaseName });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

/** Resumen agregado de ventas por día (`dayKey` en cada documento de `pos_sales`). */
async function handleGetSalesDaily(req, res) {
  try {
    const raw = req.query.date;
    const dayKey =
      typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.trim())
        ? raw.trim()
        : todayKeyMexicoCity();

    const sales = await db.collection('pos_sales').find({ dayKey }).toArray();
    let subtotalSum = 0;
    let ivaSum = 0;
    let totalSum = 0;
    const byPaymentMethod = {};

    for (const s of sales) {
      const st = Number(s.subtotal) || 0;
      const iv = Number(s.iva) || 0;
      const to = Number(s.total) || 0;
      subtotalSum += st;
      ivaSum += iv;
      totalSum += to;
      const pm = s.paymentMethod || 'Otro';
      byPaymentMethod[pm] = (byPaymentMethod[pm] || 0) + to;
    }

    const round2 = n => Math.round(n * 100) / 100;
    res.json({
      date: dayKey,
      ticketCount: sales.length,
      subtotal: round2(subtotalSum),
      iva: round2(ivaSum),
      total: round2(totalSum),
      byPaymentMethod
    });
  } catch (error) {
    res.status(500).json({ message: 'No se pudo leer el resumen de ventas', error: error.message });
  }
}

app.get('/api/sales-daily', handleGetSalesDaily);
app.get('/api/sales/daily', handleGetSalesDaily);

app.get('/api/sessions', async (_req, res) => {
  try {
    const doc = await db.collection('pos_state').findOne({ _id: 'current' });
    res.json(doc?.sessions || {});
  } catch (error) {
    res.status(500).json({ message: 'No se pudieron cargar sesiones', error: error.message });
  }
});

app.post('/api/waiters/register', async (req, res) => {
  try {
    const rawName = req.body?.name;
    const rawPin = req.body?.pin;
    const name = typeof rawName === 'string' ? rawName.trim() : '';
    const pin = typeof rawPin === 'string' ? rawPin.trim() : '';

    if (!name || name.length < 3) {
      return res.status(400).json({ message: 'El nombre debe tener al menos 3 caracteres' });
    }
    if (!/^\d{4}$/.test(pin)) {
      return res.status(400).json({ message: 'El PIN debe tener exactamente 4 dígitos' });
    }

    const lowerName = name.toLowerCase();
    const waiters = db.collection('waiters');
    const exists = await waiters.findOne({ lowerName }, { projection: { _id: 1 } });
    if (exists) {
      return res.status(409).json({ message: 'Ya existe un mesero con ese nombre' });
    }

    const now = new Date();
    const doc = {
      name,
      lowerName,
      pin,
      createdAt: now,
      lastLoginAt: null
    };
    const result = await waiters.insertOne(doc);
    return res.status(201).json({
      ok: true,
      waiter: {
        id: String(result.insertedId),
        name: doc.name,
        createdAt: doc.createdAt
      }
    });
  } catch (error) {
    return res.status(500).json({ message: 'No se pudo registrar mesero', error: error.message });
  }
});

app.post('/api/waiters/login', async (req, res) => {
  try {
    const rawName = req.body?.name;
    const rawPin = req.body?.pin;
    const name = typeof rawName === 'string' ? rawName.trim() : '';
    const pin = typeof rawPin === 'string' ? rawPin.trim() : '';
    const lowerName = name.toLowerCase();

    if (!name || !pin) {
      return res.status(400).json({ message: 'Nombre y PIN son obligatorios' });
    }

    const waiters = db.collection('waiters');
    const waiter = await waiters.findOne({ lowerName, pin });
    if (!waiter) {
      return res.status(401).json({ message: 'Credenciales inválidas' });
    }

    const now = new Date();
    await waiters.updateOne({ _id: waiter._id }, { $set: { lastLoginAt: now } });
    await db.collection('waiter_logins').insertOne({
      waiterId: waiter._id,
      waiterName: waiter.name,
      loggedInAt: now
    });

    return res.json({
      ok: true,
      waiter: {
        id: String(waiter._id),
        name: waiter.name,
        lastLoginAt: now
      }
    });
  } catch (error) {
    return res.status(500).json({ message: 'No se pudo iniciar sesión', error: error.message });
  }
});

app.get('/api/names', async (_req, res) => {
  try {
    const names = await db
      .collection('names')
      .find({}, { projection: { _id: 0, name: 1, createdAt: 1 } })
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray();
    res.json(names);
  } catch (error) {
    res.status(500).json({ message: 'No se pudieron leer nombres', error: error.message });
  }
});

app.get('/api/db-diagnostic', async (_req, res) => {
  const report = {
    ok: false,
    dbName: db?.databaseName || dbName,
    ping: null,
    canReadNames: null,
    canWriteDiag: null,
    details: {}
  };

  try {
    await db.command({ ping: 1 });
    report.ping = true;
  } catch (error) {
    report.details.pingError = error.message;
    return res.status(500).json(report);
  }

  try {
    await db.collection('names').findOne({}, { projection: { _id: 1 } });
    report.canReadNames = true;
  } catch (error) {
    report.canReadNames = false;
    report.details.readError = error.message;
  }

  try {
    const diagDoc = {
      createdAt: new Date(),
      source: 'db-diagnostic-endpoint'
    };
    await db.collection('_diag').insertOne(diagDoc);
    report.canWriteDiag = true;
  } catch (error) {
    report.canWriteDiag = false;
    report.details.writeError = error.message;
  }

  report.ok = Boolean(report.ping && report.canReadNames && report.canWriteDiag);
  const statusCode = report.ok ? 200 : 500;
  return res.status(statusCode).json(report);
});

app.post('/api/names', async (req, res) => {
  try {
    const rawName = req.body?.name;
    const name = typeof rawName === 'string' ? rawName.trim() : '';
    if (!name) {
      return res.status(400).json({ message: 'El nombre es obligatorio' });
    }

    const doc = {
      name,
      createdAt: new Date()
    };
    await db.collection('names').insertOne(doc);
    res.status(201).json({ ok: true, name: doc.name, createdAt: doc.createdAt });
  } catch (error) {
    res.status(500).json({ message: 'No se pudo guardar el nombre', error: error.message });
  }
});

app.put('/api/sessions', async (req, res) => {
  try {
    const { sessions } = req.body || {};
    if (!sessions || typeof sessions !== 'object') {
      return res.status(400).json({ message: 'El cuerpo debe incluir { sessions: {...} }' });
    }

    await db.collection('pos_state').updateOne(
      { _id: 'current' },
      {
        $set: {
          sessions,
          updatedAt: new Date()
        }
      },
      { upsert: true }
    );

    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ message: 'No se pudieron guardar sesiones', error: error.message });
  }
});

app.get('/api/inventory', async (_req, res) => {
  try {
    const doc = await db.collection('pos_inventory').findOne({ _id: 'current' });
    const catalog = doc?.catalog?.length ? doc.catalog : inventorySeed.catalog;
    res.json({
      items: doc?.items || {},
      catalog: catalog || []
    });
  } catch (error) {
    res.status(500).json({ message: 'No se pudo leer inventario', error: error.message });
  }
});

app.put('/api/inventory', async (req, res) => {
  try {
    const { items, catalog } = req.body || {};
    if (!items || typeof items !== 'object') {
      return res.status(400).json({ message: 'El cuerpo debe incluir { items: {...} }' });
    }

    const $set = { items, updatedAt: new Date() };
    if (catalog && Array.isArray(catalog) && catalog.length > 0) {
      $set.catalog = catalog;
    }

    await db.collection('pos_inventory').updateOne(
      { _id: 'current' },
      {
        $set,
        $setOnInsert: {
          catalog: inventorySeed.catalog || [],
          createdAt: new Date()
        }
      },
      { upsert: true }
    );

    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ message: 'No se pudo guardar inventario', error: error.message });
  }
});

/** Registro de cobros (un documento por cuenta cerrada). */
app.post('/api/sales', async (req, res) => {
  try {
    const b = req.body || {};
    const subtotal = Number(b.subtotal);
    const total = Number(b.total);
    if (!Number.isFinite(subtotal) || !Number.isFinite(total)) {
      return res.status(400).json({ message: 'Se requieren subtotal y total numéricos' });
    }
    const paidAt = b.paidAt ? new Date(b.paidAt) : new Date();
    const iva = Number(b.iva);
    const dayKey =
      typeof b.dayKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.dayKey.trim())
        ? b.dayKey.trim()
        : new Date(paidAt).toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' });

    const doc = {
      tableId: Number(b.tableId) || 0,
      subtotal,
      iva: Number.isFinite(iva) ? iva : 0,
      total,
      paymentMethod: String(b.paymentMethod || '—'),
      waiterName: b.waiterName ? String(b.waiterName) : null,
      guests: Number(b.guests) || 0,
      dayKey,
      paidAt,
      lines: Array.isArray(b.lines) ? b.lines : [],
      createdAt: new Date()
    };

    const r = await db.collection('pos_sales').insertOne(doc);
    res.json({ ok: true, id: r.insertedId.toString() });
  } catch (error) {
    res.status(500).json({ message: 'No se pudo registrar la venta', error: error.message });
  }
});

/* Archivos estáticos después de las rutas API para que /api/* no quede “enganchada” al disco */
app.use(express.static(path.join(__dirname)));

app.get(/.*/, (req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ message: 'Ruta API no encontrada', path: req.path });
  }
  res.sendFile(path.join(__dirname, 'index.html'));
});

async function start() {
  await client.connect();
  db = client.db(dbName);
  await ensureInventoryInDatabase();
  try {
    await db.collection('pos_sales').createIndex({ dayKey: 1 });
    await db.collection('pos_sales').createIndex({ paidAt: -1 });
  } catch (e) {
    console.warn('Índices pos_sales:', e.message);
  }
  app.listen(port, () => {
    console.log(`POS backend corriendo en http://localhost:${port}`);
    console.log(`Mongo conectado a DB: ${dbName}`);
  });
}

start().catch((error) => {
  console.error('Error al iniciar servidor:', error);
  process.exit(1);
});
