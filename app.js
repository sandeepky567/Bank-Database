// Simple Express + Mongoose server for the Bank demo
// Provides basic account creation, login (by 6-digit account number), and simple account operations.
const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bodyParser = require('body-parser');

dotenv.config();

// Default to the user's existing DB name 'bankdatabase' if MONGODB_URI isn't set
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/bankdatabase';
const PORT = parseInt(process.env.PORT, 10) || 3000;

// --- Mongoose Models ---
const AccountSchema = new mongoose.Schema({
  account_number: { type: String, required: true, unique: true },
  customer_id: { type: String, required: true },
  name: String,
  password: String,
  age: Number,
  account_type: String,
  balance: { type: Number, default: 0 },
  status: { type: String, default: 'Active' },
  created_at: { type: Date, default: Date.now }
});

const TransactionSchema = new mongoose.Schema({
  account_number: String,
  transaction_type: String,
  amount: Number,
  description: String,
  transaction_date: { type: Date, default: Date.now }
});

const Account = mongoose.model('Account', AccountSchema);
const Transaction = mongoose.model('Transaction', TransactionSchema);
const bcrypt = require('bcryptjs');

// Utility to generate a 4-digit account string
function generate4Digit() {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

async function connectDb() {
  await mongoose.connect(MONGODB_URI, { useNewUrlParser: true, useUnifiedTopology: true });
  console.log('Connected to MongoDB');
}

const app = express();
app.use(bodyParser.json());

// Serve static files (login.html, dashboard.html, etc.)
app.use(express.static(path.join(__dirname)));

// Redirect root to login page
app.get('/', (req, res) => {
  res.redirect('/login.html');
});

// Admin accounts endpoint (requires admin_pin '1234' in body or header)
app.post('/api/admin/accounts', async (req, res) => {
  try {
    const provided = req.headers['x-admin-pin'] || req.body.admin_pin;
    if (!provided || String(provided) !== '1234') return res.status(403).json({ message: 'Forbidden' });
    const list = await Account.find({}).sort({ created_at: -1 }).lean();
    res.json(list);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// List transactions (admin) - recent 200
app.get('/api/transactions-list', async (req, res) => {
  try {
    const list = await Transaction.find({}).sort({ transaction_date: -1 }).limit(200).lean();
    res.json(list);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Protected DB reset (DELETES accounts and transactions) - requires ADMIN_KEY env var
app.post('/api/reset-db', async (req, res) => {
  try {
    const provided = req.headers['x-admin-key'] || req.body.admin_key;
    if (!process.env.ADMIN_KEY || provided !== process.env.ADMIN_KEY) return res.status(403).json({ message: 'Forbidden' });
    await Account.deleteMany({});
    await Transaction.deleteMany({});
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ message: err.message }); }
});
// Update account status (requires ADMIN_KEY)
app.post('/api/accounts/:account/status', async (req, res) => {
  try {
    const provided = req.headers['x-admin-key'] || req.body.admin_key;
    if (!process.env.ADMIN_KEY || provided !== process.env.ADMIN_KEY) return res.status(403).json({ message: 'Forbidden' });
    const acc = await Account.findOne({ account_number: req.params.account });
    if (!acc) return res.status(404).json({ message: 'Account not found' });
    const { status } = req.body;
    acc.status = status || acc.status;
    await acc.save();
    res.json({ ok: true, status: acc.status });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Close (delete) a single account and its transactions (requires ADMIN_KEY)
app.post('/api/accounts/:account/close', async (req, res) => {
  try {
    // No admin key required for single-account deletion via Admin UI (per request)
    const acc = await Account.findOne({ account_number: req.params.account });
    if (!acc) return res.status(404).json({ message: 'Account not found' });
    // delete related transactions first
    await Transaction.deleteMany({ account_number: req.params.account });
    const result = await Account.deleteOne({ account_number: req.params.account });
    res.json({ ok: true, deletedCount: result.deletedCount || result.n || 0 });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Delete all accounts and transactions (requires ADMIN_KEY)
app.post('/api/accounts/close-all', async (req, res) => {
  try {
    const provided = req.headers['x-admin-key'] || req.body.admin_key;
    if (!process.env.ADMIN_KEY || provided !== process.env.ADMIN_KEY) return res.status(403).json({ message: 'Forbidden' });
    const tdel = await Transaction.deleteMany({});
    const adel = await Account.deleteMany({});
    res.json({ ok: true, accountsDeleted: adel.deletedCount || 0, transactionsDeleted: tdel.deletedCount || 0 });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// User-initiated close (demo): allow a user to close their own account without ADMIN_KEY
// This checks that the provided account_number in the body matches the URL param.
app.post('/api/accounts/:account/close-user', async (req, res) => {
  try {
    const { account_number } = req.body;
    if (!account_number || account_number !== req.params.account) return res.status(400).json({ message: 'Account mismatch' });
    const acc = await Account.findOne({ account_number });
    if (!acc) return res.status(404).json({ message: 'Account not found' });
    await Transaction.deleteMany({ account_number });
    const result = await Account.deleteOne({ account_number });
    res.json({ ok: true, deletedCount: result.deletedCount || result.n || 0 });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// API: create account
app.post('/api/create-account', async (req, res) => {
  try {
    const { name, age, account_type, initial_balance, password } = req.body;
    if (!name || !age || age < 18) return res.status(400).json({ message: 'Invalid name/age' });
    if (!password || password.length < 4) return res.status(400).json({ message: 'Password required (min 4 chars)' });

    // create unique 4-digit account_number
    let acc = null;
    for (let i = 0; i < 100; i++) {
      const candidate = generate4Digit();
      const exists = await Account.findOne({ account_number: candidate });
      if (!exists) { acc = candidate; break; }
    }
    if (!acc) return res.status(500).json({ message: 'Failed to allocate account number' });

  const customerId = new mongoose.Types.ObjectId().toString();

  // hash password before storing
  const hashed = await bcrypt.hash(String(password), 10);
  const newAcc = new Account({ account_number: acc, customer_id: customerId, name, password: hashed, age, account_type, balance: initial_balance || 0 });
    await newAcc.save();

    // log initial transaction if initial_balance > 0
    if (initial_balance && initial_balance > 0) {
      await Transaction.create({ account_number: acc, transaction_type: 'Deposit', amount: initial_balance, description: 'Initial deposit' });
    }

    res.json({ account_number: acc });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
});

// API: login (validate account exists)
app.post('/api/login', async (req, res) => {
  try {
    const { account_number, password } = req.body;
    if (!account_number || !password) return res.status(400).json({ message: 'Missing account_number or password' });
    const acc = await Account.findOne({ account_number });
    if (!acc) return res.status(404).json({ message: 'Account not found' });
    if (acc.status !== 'Active') return res.status(403).json({ message: 'Account not active' });
    // Password check: support hashed passwords and migrate legacy plaintext
    const stored = String(acc.password || '')
    const isHashed = stored.startsWith('$2a$') || stored.startsWith('$2b$') || stored.startsWith('$2y$')
    let ok = false
    if (isHashed) {
      ok = await bcrypt.compare(String(password), stored)
    } else {
      // legacy plaintext: compare directly and re-hash on success
      if (stored === String(password)) {
        ok = true
        try {
          acc.password = await bcrypt.hash(String(password), 10)
          await acc.save()
        } catch (e) { console.warn('password migration failed', e) }
      }
    }
    if (!ok) return res.status(403).json({ message: 'Invalid credentials' });
    res.json({ ok: true, account_number: acc.account_number, name: acc.name, balance: acc.balance });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get account details
app.get('/api/accounts/:account', async (req, res) => {
  try {
    const acc = await Account.findOne({ account_number: req.params.account });
    if (!acc) return res.status(404).json({ message: 'Not found' });
    res.json(acc);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Deposit
app.post('/api/deposit', async (req, res) => {
  try {
    const { account_number, amount } = req.body;
    if (!account_number || !amount || amount <= 0) return res.status(400).json({ message: 'Invalid input' });
    const acc = await Account.findOne({ account_number });
    if (!acc) return res.status(404).json({ message: 'Account not found' });
    acc.balance = acc.balance + Number(amount);
    await acc.save();
    await Transaction.create({ account_number, transaction_type: 'Deposit', amount, description: 'Deposit' });
    res.json({ ok: true, balance: acc.balance });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Withdraw
app.post('/api/withdraw', async (req, res) => {
  try {
    const { account_number, amount } = req.body;
    if (!account_number || !amount || amount <= 0) return res.status(400).json({ message: 'Invalid input' });
    const acc = await Account.findOne({ account_number });
    if (!acc) return res.status(404).json({ message: 'Account not found' });
    if (acc.balance - amount < 0) return res.status(400).json({ message: 'INSUFFICIENT_FUNDS' });
    acc.balance = acc.balance - Number(amount);
    await acc.save();
    await Transaction.create({ account_number, transaction_type: 'Withdraw', amount, description: 'Withdrawal' });
    res.json({ ok: true, balance: acc.balance });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Transfer
app.post('/api/transfer', async (req, res) => {
  try {
    const { source, target, amount } = req.body;
    if (!source || !target || !amount || source === target) return res.status(400).json({ message: 'Invalid input' });
    const s = await Account.findOne({ account_number: source });
    const t = await Account.findOne({ account_number: target });
    if (!s || !t) return res.status(404).json({ message: 'Account(s) not found' });
    if (s.balance - amount < 0) return res.status(400).json({ message: 'INSUFFICIENT_FUNDS' });
    s.balance = s.balance - Number(amount);
    t.balance = t.balance + Number(amount);
    await s.save(); await t.save();
    await Transaction.create({ account_number: source, transaction_type: 'Transfer-Out', amount, description: `To ${target}` });
    await Transaction.create({ account_number: target, transaction_type: 'Transfer-In', amount, description: `From ${source}` });
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Start server
connectDb().then(()=>{
  // If there is a built React client, serve it in production
  if (process.env.NODE_ENV === 'production') {
    const clientDist = path.join(__dirname, 'client', 'dist')
    app.use(express.static(clientDist))
    app.get('*', (req, res) => {
      // serve React entry
      res.sendFile(path.join(clientDist, 'index.html'))
    })
  }

  app.listen(PORT, ()=>console.log(`Server listening on http://localhost:${PORT}`));
}).catch(err => { console.error('DB connect failed', err); process.exit(1); });
