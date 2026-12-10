/**
 * Rhima SQLite Schema DDL
 * Designed for Android SQLite (Capacitor SQLite) and Relational Local Storage
 */

export const SQLITE_SCHEMA_DDL = `
-- Rhima Personal Recordkeeping Database Schema
-- Version 1.0.0

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS people (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  profile_photo TEXT,
  phone TEXT,
  email TEXT,
  notes TEXT,
  is_archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS items (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  photo TEXT,
  category TEXT NOT NULL,
  quantity_owned INTEGER NOT NULL DEFAULT 1 CHECK (quantity_owned >= 0),
  quantity_available INTEGER NOT NULL DEFAULT 1 CHECK (quantity_available >= 0),
  quantity_lent INTEGER NOT NULL DEFAULT 0 CHECK (quantity_lent >= 0),
  purchase_price REAL,
  purchase_date TEXT,
  location TEXT,
  condition TEXT NOT NULL DEFAULT 'Good',
  notes TEXT,
  is_archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (quantity_available + quantity_lent <= quantity_owned)
);

CREATE TABLE IF NOT EXISTS item_movements (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL,
  quantity_change INTEGER NOT NULL,
  previous_owned INTEGER NOT NULL,
  new_owned INTEGER NOT NULL,
  previous_available INTEGER NOT NULL,
  new_available INTEGER NOT NULL,
  previous_lent INTEGER NOT NULL,
  new_lent INTEGER NOT NULL,
  reason TEXT NOT NULL,
  notes TEXT,
  related_record_id TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (item_id) REFERENCES items (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS money_records (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('owed_to_user', 'user_owes')),
  description TEXT NOT NULL,
  person_id TEXT,
  original_amount REAL NOT NULL CHECK (original_amount >= 0),
  amount_paid REAL NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),
  remaining_balance REAL NOT NULL CHECK (remaining_balance >= 0),
  transaction_date TEXT NOT NULL,
  due_date TEXT,
  category TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'partially_paid', 'settled', 'overdue', 'cancelled', 'written_off')),
  notes TEXT,
  write_off_reason TEXT,
  is_archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (person_id) REFERENCES people (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  money_record_id TEXT NOT NULL,
  amount REAL NOT NULL CHECK (amount > 0),
  payment_date TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  reference_number TEXT,
  notes TEXT,
  attachment_doc_id TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (money_record_id) REFERENCES money_records (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS borrowing_records (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('lending', 'borrowing')),
  item_id TEXT,
  item_name TEXT NOT NULL,
  person_id TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  returned_quantity INTEGER NOT NULL DEFAULT 0 CHECK (returned_quantity >= 0),
  remaining_quantity INTEGER NOT NULL CHECK (remaining_quantity >= 0),
  transaction_date TEXT NOT NULL,
  due_date TEXT,
  condition_at_start TEXT NOT NULL DEFAULT 'Good',
  status TEXT NOT NULL CHECK (status IN ('pending', 'partially_returned', 'returned', 'overdue', 'damaged', 'lost', 'cancelled')),
  notes TEXT,
  resolution_notes TEXT,
  photo TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (item_id) REFERENCES items (id) ON DELETE SET NULL,
  FOREIGN KEY (person_id) REFERENCES people (id) ON DELETE CASCADE,
  CHECK (returned_quantity + remaining_quantity = quantity)
);

CREATE TABLE IF NOT EXISTS returns (
  id TEXT PRIMARY KEY,
  borrow_lend_id TEXT NOT NULL,
  quantity_returned INTEGER NOT NULL CHECK (quantity_returned > 0),
  return_date TEXT NOT NULL,
  condition TEXT NOT NULL,
  notes TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (borrow_lend_id) REFERENCES borrowing_records (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_data TEXT NOT NULL,
  file_size_bytes INTEGER NOT NULL,
  related_person_id TEXT,
  related_item_id TEXT,
  related_money_id TEXT,
  related_borrow_lend_id TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (related_person_id) REFERENCES people (id) ON DELETE SET NULL,
  FOREIGN KEY (related_item_id) REFERENCES items (id) ON DELETE SET NULL,
  FOREIGN KEY (related_money_id) REFERENCES money_records (id) ON DELETE SET NULL,
  FOREIGN KEY (related_borrow_lend_id) REFERENCES borrowing_records (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS reminders (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  due_date TEXT NOT NULL,
  is_completed INTEGER NOT NULL DEFAULT 0,
  completed_at TEXT,
  is_recurring INTEGER NOT NULL DEFAULT 0,
  recurrence_rule TEXT,
  source_type TEXT NOT NULL DEFAULT 'manual',
  source_id TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id TEXT PRIMARY KEY,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  summary TEXT NOT NULL,
  details TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS locations (
  id TEXT PRIMARY KEY,
  name TEXT UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Indices for performance on mobile
CREATE INDEX IF NOT EXISTS idx_items_category ON items(category);
CREATE INDEX IF NOT EXISTS idx_items_archived ON items(is_archived);
CREATE INDEX IF NOT EXISTS idx_movements_item ON item_movements(item_id);
CREATE INDEX IF NOT EXISTS idx_money_person ON money_records(person_id);
CREATE INDEX IF NOT EXISTS idx_money_status ON money_records(status);
CREATE INDEX IF NOT EXISTS idx_payments_money ON payments(money_record_id);
CREATE INDEX IF NOT EXISTS idx_borrow_person ON borrowing_records(person_id);
CREATE INDEX IF NOT EXISTS idx_borrow_item ON borrowing_records(item_id);
CREATE INDEX IF NOT EXISTS idx_docs_person ON documents(related_person_id);
CREATE INDEX IF NOT EXISTS idx_docs_money ON documents(related_money_id);
CREATE INDEX IF NOT EXISTS idx_docs_borrow ON documents(related_borrow_lend_id);
CREATE INDEX IF NOT EXISTS idx_activity_created ON activity_logs(created_at);
`;

export const DEFAULT_CATEGORIES = [
  'Electronics',
  'Clothing',
  'School Supplies',
  'Furniture',
  'Appliances',
  'Accessories',
  'Personal Items',
  'Other'
];

export const DEFAULT_LOCATIONS = [
  'Bedroom Desk',
  'Wardrobe',
  'Living Room Shelf',
  'Storage Box A',
  'Backpack',
  'Study Room',
  'Kitchen Cabinet',
  'Safe/Drawer'
];

export const DEFAULT_SETTINGS = {
  theme: 'system' as const,
  accent_color: '#456B57',
  text_size: 'normal' as const,
  currency_symbol: '₱',
  currency_code: 'PHP',
  date_format: 'YYYY-MM-DD' as const,
  pin_enabled: false,
  biometric_enabled: false,
  inactivity_timeout_mins: 15,
  dashboard_widgets: ['financial', 'inventory', 'borrow_lend', 'upcoming', 'recent']
};
