/**
 * Rhima Database Entities and Domain Types
 */

export type ItemCondition = 'New' | 'Good' | 'Fair' | 'Damaged' | 'Unusable';

export type MovementReason =
  | 'Purchased'
  | 'Found'
  | 'Used'
  | 'Consumed'
  | 'Lost'
  | 'Destroyed'
  | 'Disposed'
  | 'Sold'
  | 'Given Away'
  | 'Lent Out'
  | 'Returned'
  | 'Correction';

export interface Person {
  id: string;
  name: string;
  profile_photo?: string;
  phone?: string;
  email?: string;
  notes?: string;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface Item {
  id: string;
  name: string;
  photo?: string;
  category: string;
  quantity_owned: number;
  quantity_available: number;
  quantity_lent: number;
  purchase_price?: number;
  purchase_date?: string;
  location?: string;
  condition: ItemCondition;
  notes?: string;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface ItemMovement {
  id: string;
  item_id: string;
  quantity_change: number; // positive or negative
  previous_owned: number;
  new_owned: number;
  previous_available: number;
  new_available: number;
  previous_lent: number;
  new_lent: number;
  reason: MovementReason;
  notes?: string;
  related_record_id?: string;
  created_at: string;
}

export type MoneyRecordType = 'owed_to_user' | 'user_owes';
export type MoneyStatus = 'pending' | 'partially_paid' | 'settled' | 'overdue' | 'cancelled' | 'written_off';
export type PaymentMethod = 'Cash' | 'Bank Transfer' | 'E-wallet' | 'Other';

export interface MoneyRecord {
  id: string;
  type: MoneyRecordType;
  description: string;
  person_id?: string;
  original_amount: number;
  amount_paid: number;
  remaining_balance: number;
  transaction_date: string;
  due_date?: string;
  category: string;
  payment_method: PaymentMethod;
  status: MoneyStatus;
  notes?: string;
  write_off_reason?: string;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: string;
  money_record_id: string;
  amount: number;
  payment_date: string;
  payment_method: PaymentMethod;
  reference_number?: string;
  notes?: string;
  attachment_doc_id?: string;
  created_at: string;
}

export type BorrowLendType = 'lending' | 'borrowing';
export type BorrowLendStatus =
  | 'pending'
  | 'partially_returned'
  | 'returned'
  | 'overdue'
  | 'damaged'
  | 'lost'
  | 'cancelled';

export interface BorrowingRecord {
  id: string;
  type: BorrowLendType; // 'lending' = user lent item to person; 'borrowing' = user borrowed from person
  item_id?: string;     // links to owned item if type == 'lending'
  item_name: string;    // name of the item
  person_id: string;    // person associated
  quantity: number;
  returned_quantity: number;
  remaining_quantity: number;
  transaction_date: string;
  due_date?: string;
  condition_at_start: ItemCondition;
  status: BorrowLendStatus;
  notes?: string;
  resolution_notes?: string;
  photo?: string;
  created_at: string;
  updated_at: string;
}

export interface ReturnRecord {
  id: string;
  borrow_lend_id: string;
  quantity_returned: number;
  return_date: string;
  condition: ItemCondition;
  notes?: string;
  created_at: string;
}

export type DocumentCategory =
  | 'Receipt'
  | 'Payment Screenshot'
  | 'Agreement'
  | 'Purchase Document'
  | 'Delivery Record'
  | 'Item Photo'
  | 'Other';

export interface DocumentRecord {
  id: string;
  title: string;
  category: DocumentCategory;
  file_type: string;
  file_data: string; // Base64 data URI
  file_size_bytes: number;
  related_person_id?: string;
  related_item_id?: string;
  related_money_id?: string;
  related_borrow_lend_id?: string;
  notes?: string;
  created_at: string;
}

export interface ReminderRecord {
  id: string;
  title: string;
  description?: string;
  due_date: string;
  is_completed: boolean;
  completed_at?: string;
  is_recurring: boolean;
  recurrence_rule?: 'daily' | 'weekly' | 'monthly' | 'yearly';
  source_type: 'manual' | 'money_due' | 'return_due';
  source_id?: string;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  action: string;
  entity_type: 'item' | 'money' | 'payment' | 'borrow_lend' | 'return' | 'person' | 'document' | 'setting';
  entity_id: string;
  summary: string;
  details?: string;
  created_at: string;
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  accent_color: string;
  text_size: 'normal' | 'compact' | 'comfortable';
  currency_symbol: string;
  currency_code: string;
  date_format: 'YYYY-MM-DD' | 'MM/DD/YYYY' | 'DD/MM/YYYY';
  pin_enabled: boolean;
  pin_hash?: string;
  biometric_enabled: boolean;
  inactivity_timeout_mins: number;
  dashboard_widgets: string[];
}

export interface DatabaseDump {
  version: number;
  exported_at: string;
  app: string;
  people: Person[];
  items: Item[];
  item_movements: ItemMovement[];
  money_records: MoneyRecord[];
  payments: Payment[];
  borrowing_records: BorrowingRecord[];
  returns: ReturnRecord[];
  documents: DocumentRecord[];
  reminders: ReminderRecord[];
  activity_logs: ActivityLog[];
  categories: string[];
  locations: string[];
  settings: AppSettings;
}
