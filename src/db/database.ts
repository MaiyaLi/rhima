/**
 * Rhima Persistent Relational Database Engine
 * Offline-first, strictly local, zero external transmission
 */

import {
  Person,
  Item,
  ItemCondition,
  ItemMovement,
  MoneyRecord,
  Payment,
  BorrowingRecord,
  ReturnRecord,
  DocumentRecord,
  ReminderRecord,
  ActivityLog,
  AppSettings,
  DatabaseDump
} from '../types/database';
import { DEFAULT_CATEGORIES, DEFAULT_LOCATIONS, DEFAULT_SETTINGS, SQLITE_SCHEMA_DDL } from './schema';

const DB_STORAGE_KEY = 'rhima_sqlite_db_v1';
const DB_VERSION = 1;

interface InternalDBState {
  version: number;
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

type ChangeListener = () => void;

class DatabaseEngine {
  private state: InternalDBState;
  private listeners: Set<ChangeListener> = new Set();
  private isInitialized = false;

  constructor() {
    this.state = this.getInitialBlankState();
  }

  private getInitialBlankState(): InternalDBState {
    return {
      version: DB_VERSION,
      people: [],
      items: [],
      item_movements: [],
      money_records: [],
      payments: [],
      borrowing_records: [],
      returns: [],
      documents: [],
      reminders: [],
      activity_logs: [],
      categories: [...DEFAULT_CATEGORIES],
      locations: [...DEFAULT_LOCATIONS],
      settings: { ...DEFAULT_SETTINGS }
    };
  }

  public async init(): Promise<void> {
    if (this.isInitialized) return;

    try {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem(DB_STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored) as Partial<InternalDBState>;
          this.state = {
            ...this.getInitialBlankState(),
            ...parsed,
            settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) }
          };
        } else {
          // First boot: populate clean starter setup with realistic personal records
          this.populateInitialStarterData();
          this.persist();
        }
      } else {
        this.populateInitialStarterData();
      }
    } catch (err) {
      console.error('Failed to load local database from storage:', err);
      this.state = this.getInitialBlankState();
    }

    this.isInitialized = true;
  }

  private populateInitialStarterData(): void {
    const now = new Date();
    const isoNow = now.toISOString();
    const daysAgo = (days: number) => new Date(now.getTime() - days * 86400000).toISOString();
    const daysAhead = (days: number) => new Date(now.getTime() + days * 86400000).toISOString();

    // 1. Initial People
    const p1: Person = {
      id: 'p_john',
      name: 'John Martinez',
      phone: '+63 917 123 4567',
      email: 'john.m@gmail.com',
      notes: 'College classmate and study partner',
      is_archived: false,
      created_at: daysAgo(30),
      updated_at: daysAgo(30)
    };
    const p2: Person = {
      id: 'p_mark',
      name: 'Mark Reyes',
      phone: '+63 928 987 6543',
      email: 'mreyes@yahoo.com',
      notes: 'Colleague from design department',
      is_archived: false,
      created_at: daysAgo(20),
      updated_at: daysAgo(20)
    };
    const p3: Person = {
      id: 'p_sarah',
      name: 'Sarah Chen',
      phone: '+63 945 555 7890',
      email: 'sarah.chen@outlook.com',
      notes: 'Apartment co-tenant',
      is_archived: false,
      created_at: daysAgo(15),
      updated_at: daysAgo(15)
    };
    this.state.people = [p1, p2, p3];

    // 2. Initial Owned Items demonstrating the user prompt's exact scenario:
    // "A user owns five calculators. Three are available. One is lent to John. One is lent to Mark."
    const itemCalc: Item = {
      id: 'item_calc_fx991',
      name: 'Casio Scientific Calculator FX-991EX',
      category: 'Electronics',
      quantity_owned: 5,
      quantity_available: 3,
      quantity_lent: 2,
      purchase_price: 1350,
      purchase_date: daysAgo(60).split('T')[0],
      location: 'Study Room',
      condition: 'Good',
      notes: 'Batch for engineering review class. 2 currently lent out to John and Mark.',
      is_archived: false,
      created_at: daysAgo(60),
      updated_at: daysAgo(10)
    };

    const itemLaptop: Item = {
      id: 'item_laptop_air',
      name: 'MacBook Air M2 (Midnight)',
      category: 'Electronics',
      quantity_owned: 1,
      quantity_available: 1,
      quantity_lent: 0,
      purchase_price: 68990,
      purchase_date: daysAgo(120).split('T')[0],
      location: 'Bedroom Desk',
      condition: 'New',
      notes: 'Primary personal workstation with protective sleeve',
      is_archived: false,
      created_at: daysAgo(120),
      updated_at: daysAgo(120)
    };

    const itemDraftingSet: Item = {
      id: 'item_drafting_set',
      name: 'Rotring Technical Pen & Compass Set',
      category: 'School Supplies',
      quantity_owned: 2,
      quantity_available: 2,
      quantity_lent: 0,
      purchase_price: 2400,
      purchase_date: daysAgo(45).split('T')[0],
      location: 'Storage Box A',
      condition: 'Good',
      notes: 'Complete set with 0.1, 0.3, and 0.5 pens',
      is_archived: false,
      created_at: daysAgo(45),
      updated_at: daysAgo(45)
    };
    this.state.items = [itemCalc, itemLaptop, itemDraftingSet];

    // Item movement history
    this.state.item_movements = [
      {
        id: 'mov_1',
        item_id: itemCalc.id,
        quantity_change: 5,
        previous_owned: 0,
        new_owned: 5,
        previous_available: 0,
        new_available: 5,
        previous_lent: 0,
        new_lent: 0,
        reason: 'Purchased',
        notes: 'Initial purchase of 5 calculators for exam review study group',
        created_at: daysAgo(60)
      },
      {
        id: 'mov_2',
        item_id: itemCalc.id,
        quantity_change: 0,
        previous_owned: 5,
        new_owned: 5,
        previous_available: 5,
        new_available: 4,
        previous_lent: 0,
        new_lent: 1,
        reason: 'Lent Out',
        notes: 'Lent 1 unit to John Martinez for midterms',
        created_at: daysAgo(15)
      },
      {
        id: 'mov_3',
        item_id: itemCalc.id,
        quantity_change: 0,
        previous_owned: 5,
        new_owned: 5,
        previous_available: 4,
        new_available: 3,
        previous_lent: 1,
        new_lent: 2,
        reason: 'Lent Out',
        notes: 'Lent 1 unit to Mark Reyes for structural quiz',
        created_at: daysAgo(10)
      }
    ];

    // 3. Initial Borrowing & Lending Records
    const lend1: BorrowingRecord = {
      id: 'bl_lend_john_calc',
      type: 'lending',
      item_id: itemCalc.id,
      item_name: 'Casio Scientific Calculator FX-991EX',
      person_id: p1.id,
      quantity: 1,
      returned_quantity: 0,
      remaining_quantity: 1,
      transaction_date: daysAgo(15).split('T')[0],
      due_date: daysAhead(5).split('T')[0],
      condition_at_start: 'Good',
      status: 'pending',
      notes: 'John borrowed for midterms exam preparation',
      created_at: daysAgo(15),
      updated_at: daysAgo(15)
    };

    const lend2: BorrowingRecord = {
      id: 'bl_lend_mark_calc',
      type: 'lending',
      item_id: itemCalc.id,
      item_name: 'Casio Scientific Calculator FX-991EX',
      person_id: p2.id,
      quantity: 1,
      returned_quantity: 0,
      remaining_quantity: 1,
      transaction_date: daysAgo(10).split('T')[0],
      due_date: daysAhead(3).split('T')[0],
      condition_at_start: 'Good',
      status: 'pending',
      notes: 'Mark borrowed for license review classes',
      created_at: daysAgo(10),
      updated_at: daysAgo(10)
    };

    // User borrowed a camera from Sarah (NOT owned by user!)
    const borrow1: BorrowingRecord = {
      id: 'bl_borrow_camera',
      type: 'borrowing',
      item_name: 'Sony A6400 Camera + 16-50mm Lens',
      person_id: p3.id,
      quantity: 1,
      returned_quantity: 0,
      remaining_quantity: 1,
      transaction_date: daysAgo(7).split('T')[0],
      due_date: daysAhead(10).split('T')[0],
      condition_at_start: 'Good',
      status: 'pending',
      notes: 'Borrowed for weekend campus event coverage. Must return with battery charged.',
      created_at: daysAgo(7),
      updated_at: daysAgo(7)
    };
    this.state.borrowing_records = [lend1, lend2, borrow1];

    // 4. Initial Money Records (Both directions)
    // Money owed to user: John borrowed ₱3,500 for textbooks
    const money1: MoneyRecord = {
      id: 'mon_john_loan',
      type: 'owed_to_user',
      description: 'Review Book & Materials Contribution',
      person_id: p1.id,
      original_amount: 3500,
      amount_paid: 1500,
      remaining_balance: 2000,
      transaction_date: daysAgo(25).split('T')[0],
      due_date: daysAhead(7).split('T')[0],
      category: 'Personal Loans',
      payment_method: 'E-wallet',
      status: 'partially_paid',
      notes: 'Agreed on 2 installments. John already sent the first ₱1,500 via GCash.',
      is_archived: false,
      created_at: daysAgo(25),
      updated_at: daysAgo(12)
    };

    // Payment for money1
    const pay1: Payment = {
      id: 'pay_john_inst1',
      money_record_id: money1.id,
      amount: 1500,
      payment_date: daysAgo(12).split('T')[0],
      payment_method: 'E-wallet',
      reference_number: 'GCASH-987103284',
      notes: '1st installment payment sent via GCash',
      created_at: daysAgo(12)
    };

    // Money user owes: Sarah for electricity and internet utility share
    const money2: MoneyRecord = {
      id: 'mon_sarah_utilities',
      type: 'user_owes',
      description: 'Shared Apartment Fiber Internet & Power Share',
      person_id: p3.id,
      original_amount: 2200,
      amount_paid: 1000,
      remaining_balance: 1200,
      transaction_date: daysAgo(14).split('T')[0],
      due_date: daysAhead(4).split('T')[0],
      category: 'Shared Expenses',
      payment_method: 'Bank Transfer',
      status: 'partially_paid',
      notes: 'Paid ₱1,000 upfront. Remaining ₱1,200 due before month end.',
      is_archived: false,
      created_at: daysAgo(14),
      updated_at: daysAgo(8)
    };

    const pay2: Payment = {
      id: 'pay_sarah_inst1',
      money_record_id: money2.id,
      amount: 1000,
      payment_date: daysAgo(8).split('T')[0],
      payment_method: 'Bank Transfer',
      reference_number: 'BPI-TRX-449102',
      notes: 'Advance deposit transfer',
      created_at: daysAgo(8)
    };

    this.state.money_records = [money1, money2];
    this.state.payments = [pay1, pay2];

    // 5. Initial Reminders
    this.state.reminders = [
      {
        id: 'rem_1',
        title: 'Collect remaining ₱2,000 from John Martinez',
        description: 'Review books loan balance due date',
        due_date: daysAhead(7).split('T')[0],
        is_completed: false,
        is_recurring: false,
        source_type: 'money_due',
        source_id: money1.id,
        created_at: daysAgo(12)
      },
      {
        id: 'rem_2',
        title: 'Pay remaining ₱1,200 utilities to Sarah Chen',
        description: 'Internet and electric bill contribution',
        due_date: daysAhead(4).split('T')[0],
        is_completed: false,
        is_recurring: false,
        source_type: 'money_due',
        source_id: money2.id,
        created_at: daysAgo(8)
      },
      {
        id: 'rem_3',
        title: 'Check on Casio FX-991EX return from John',
        description: 'Exam ends this Thursday',
        due_date: daysAhead(5).split('T')[0],
        is_completed: false,
        is_recurring: false,
        source_type: 'return_due',
        source_id: lend1.id,
        created_at: daysAgo(15)
      }
    ];

    // 6. Initial Activity Logs
    this.state.activity_logs = [
      {
        id: 'act_1',
        action: 'Item Added',
        entity_type: 'item',
        entity_id: itemCalc.id,
        summary: 'Added 5 units of Casio Scientific Calculator FX-991EX',
        created_at: daysAgo(60)
      },
      {
        id: 'act_2',
        action: 'Loan Recorded',
        entity_type: 'money',
        entity_id: money1.id,
        summary: 'Recorded ₱3,500 loan to John Martinez for review books',
        created_at: daysAgo(25)
      },
      {
        id: 'act_3',
        action: 'Item Lent',
        entity_type: 'borrow_lend',
        entity_id: lend1.id,
        summary: 'Lent 1 Casio Calculator to John Martinez',
        created_at: daysAgo(15)
      },
      {
        id: 'act_4',
        action: 'Payment Received',
        entity_type: 'payment',
        entity_id: pay1.id,
        summary: 'Received ₱1,500 partial payment from John Martinez',
        created_at: daysAgo(12)
      },
      {
        id: 'act_5',
        action: 'Item Lent',
        entity_type: 'borrow_lend',
        entity_id: lend2.id,
        summary: 'Lent 1 Casio Calculator to Mark Reyes',
        created_at: daysAgo(10)
      },
      {
        id: 'act_6',
        action: 'Item Borrowed',
        entity_type: 'borrow_lend',
        entity_id: borrow1.id,
        summary: 'Borrowed Sony A6400 Camera from Sarah Chen',
        created_at: daysAgo(7)
      }
    ];
  }

  private persist(): void {
    try {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(this.state));
      }
      this.notify();
    } catch (err) {
      console.error('Failed to persist database state:', err);
    }
  }

  public subscribe(listener: ChangeListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    this.listeners.forEach((fn) => {
      try {
        fn();
      } catch (err) {
        console.error('Error notifying DB listener:', err);
      }
    });
  }

  // --- GETTERS ---
  public getPeople(): Person[] {
    return [...this.state.people].sort((a, b) => a.name.localeCompare(b.name));
  }

  public getPersonById(id: string): Person | undefined {
    return this.state.people.find((p) => p.id === id);
  }

  public getItems(): Item[] {
    return [...this.state.items].sort((a, b) => a.name.localeCompare(b.name));
  }

  public getItemById(id: string): Item | undefined {
    return this.state.items.find((i) => i.id === id);
  }

  public getItemMovements(itemId?: string): ItemMovement[] {
    let list = [...this.state.item_movements];
    if (itemId) {
      list = list.filter((m) => m.item_id === itemId);
    }
    return list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  public getMoneyRecords(): MoneyRecord[] {
    return [...this.state.money_records].sort(
      (a, b) => new Date(b.transaction_date).getTime() - new Date(a.transaction_date).getTime()
    );
  }

  public getMoneyRecordById(id: string): MoneyRecord | undefined {
    return this.state.money_records.find((m) => m.id === id);
  }

  public getPayments(moneyRecordId?: string): Payment[] {
    let list = [...this.state.payments];
    if (moneyRecordId) {
      list = list.filter((p) => p.money_record_id === moneyRecordId);
    }
    return list.sort((a, b) => new Date(b.payment_date).getTime() - new Date(a.payment_date).getTime());
  }

  public getBorrowingRecords(): BorrowingRecord[] {
    return [...this.state.borrowing_records].sort(
      (a, b) => new Date(b.transaction_date).getTime() - new Date(a.transaction_date).getTime()
    );
  }

  public getBorrowingRecordById(id: string): BorrowingRecord | undefined {
    return this.state.borrowing_records.find((r) => r.id === id);
  }

  public getReturns(borrowLendId?: string): ReturnRecord[] {
    let list = [...this.state.returns];
    if (borrowLendId) {
      list = list.filter((r) => r.borrow_lend_id === borrowLendId);
    }
    return list.sort((a, b) => new Date(b.return_date).getTime() - new Date(a.return_date).getTime());
  }

  public getDocuments(): DocumentRecord[] {
    return [...this.state.documents].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

  public getDocumentById(id: string): DocumentRecord | undefined {
    return this.state.documents.find((d) => d.id === id);
  }

  public getReminders(): ReminderRecord[] {
    return [...this.state.reminders].sort(
      (a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime()
    );
  }

  public getActivityLogs(limit = 50): ActivityLog[] {
    return [...this.state.activity_logs]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, limit);
  }

  public getCategories(): string[] {
    return [...this.state.categories];
  }

  public getLocations(): string[] {
    return [...this.state.locations];
  }

  public getSettings(): AppSettings {
    return { ...this.state.settings };
  }

  // --- TRANSACTIONS & MUTATIONS ---

  public logActivity(
    action: string,
    entityType: ActivityLog['entity_type'],
    entityId: string,
    summary: string,
    details?: string
  ): void {
    const log: ActivityLog = {
      id: 'act_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      action,
      entity_type: entityType,
      entity_id: entityId,
      summary,
      details,
      created_at: new Date().toISOString()
    };
    this.state.activity_logs.unshift(log);
  }

  // PEOPLE
  public addPerson(data: Omit<Person, 'id' | 'created_at' | 'updated_at' | 'is_archived'>): Person {
    const now = new Date().toISOString();
    const person: Person = {
      id: 'p_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      ...data,
      is_archived: false,
      created_at: now,
      updated_at: now
    };
    this.state.people.push(person);
    this.logActivity('Person Added', 'person', person.id, `Added contact: ${person.name}`);
    this.persist();
    return person;
  }

  public updatePerson(id: string, updates: Partial<Person>): Person {
    const index = this.state.people.findIndex((p) => p.id === id);
    if (index === -1) throw new Error('Person not found');
    const updated: Person = {
      ...this.state.people[index],
      ...updates,
      updated_at: new Date().toISOString()
    };
    this.state.people[index] = updated;
    this.logActivity('Person Updated', 'person', id, `Updated contact details for ${updated.name}`);
    this.persist();
    return updated;
  }

  public toggleArchivePerson(id: string): void {
    const person = this.getPersonById(id);
    if (!person) return;
    person.is_archived = !person.is_archived;
    person.updated_at = new Date().toISOString();
    this.logActivity(
      person.is_archived ? 'Person Archived' : 'Person Restored',
      'person',
      id,
      `${person.is_archived ? 'Archived' : 'Restored'} ${person.name}`
    );
    this.persist();
  }

  // INVENTORY
  public addItem(data: Omit<Item, 'id' | 'quantity_available' | 'quantity_lent' | 'created_at' | 'updated_at' | 'is_archived'>): Item {
    const now = new Date().toISOString();
    const owned = Math.max(0, data.quantity_owned);
    const item: Item = {
      id: 'item_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      ...data,
      quantity_owned: owned,
      quantity_available: owned,
      quantity_lent: 0,
      is_archived: false,
      created_at: now,
      updated_at: now
    };
    this.state.items.push(item);

    // Initial movement log
    const movement: ItemMovement = {
      id: 'mov_' + Date.now(),
      item_id: item.id,
      quantity_change: owned,
      previous_owned: 0,
      new_owned: owned,
      previous_available: 0,
      new_available: owned,
      previous_lent: 0,
      new_lent: 0,
      reason: 'Purchased',
      notes: 'Initial registration of item',
      created_at: now
    };
    this.state.item_movements.push(movement);

    this.logActivity('Item Added', 'item', item.id, `Added item: ${item.name} (${owned} owned)`);
    this.persist();
    return item;
  }

  public updateItem(id: string, updates: Partial<Omit<Item, 'id' | 'quantity_owned' | 'quantity_available' | 'quantity_lent'>>): Item {
    const index = this.state.items.findIndex((i) => i.id === id);
    if (index === -1) throw new Error('Item not found');
    const updated: Item = {
      ...this.state.items[index],
      ...updates,
      updated_at: new Date().toISOString()
    };
    this.state.items[index] = updated;
    this.logActivity('Item Updated', 'item', id, `Updated details for ${updated.name}`);
    this.persist();
    return updated;
  }

  /**
   * Adjust item quantity with explicit reason and audit history
   */
  public adjustItemQuantity(
    itemId: string,
    delta: number, // positive to increase, negative to decrease
    reason: ItemMovement['reason'],
    notes?: string
  ): Item {
    const item = this.getItemById(itemId);
    if (!item) throw new Error('Item not found');

    const prevOwned = item.quantity_owned;
    const prevAvail = item.quantity_available;
    const prevLent = item.quantity_lent;

    let newOwned = prevOwned;
    let newAvail = prevAvail;
    let newLent = prevLent;

    if (delta > 0) {
      // Increases owned and available
      newOwned = prevOwned + delta;
      newAvail = prevAvail + delta;
    } else {
      const absDelta = Math.abs(delta);
      if (absDelta > prevAvail) {
        throw new Error(`Cannot decrease ${absDelta} units; only ${prevAvail} available (and ${prevLent} currently lent out).`);
      }
      newOwned = prevOwned - absDelta;
      newAvail = prevAvail - absDelta;
    }

    if (newOwned < 0 || newAvail < 0) {
      throw new Error('Quantity cannot be negative.');
    }

    const now = new Date().toISOString();
    item.quantity_owned = newOwned;
    item.quantity_available = newAvail;
    item.quantity_lent = newLent;
    item.updated_at = now;

    // Record movement
    const movement: ItemMovement = {
      id: 'mov_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      item_id: item.id,
      quantity_change: delta,
      previous_owned: prevOwned,
      new_owned: newOwned,
      previous_available: prevAvail,
      new_available: newAvail,
      previous_lent: prevLent,
      new_lent: newLent,
      reason,
      notes,
      created_at: now
    };
    this.state.item_movements.push(movement);

    this.logActivity(
      'Quantity Adjusted',
      'item',
      item.id,
      `Adjusted ${item.name} by ${delta > 0 ? '+' : ''}${delta} (${reason})`,
      `Owned: ${prevOwned} → ${newOwned}, Available: ${prevAvail} → ${newAvail}`
    );
    this.persist();
    return item;
  }

  public archiveItem(id: string): void {
    const item = this.getItemById(id);
    if (!item) return;
    item.is_archived = true;
    item.updated_at = new Date().toISOString();
    this.logActivity('Item Archived', 'item', id, `Archived item: ${item.name}`);
    this.persist();
  }

  // BORROW & LEND
  public recordLending(data: {
    itemId: string;
    personId: string;
    quantity: number;
    transactionDate: string;
    dueDate?: string;
    notes?: string;
    photo?: string;
  }): BorrowingRecord {
    const item = this.getItemById(data.itemId);
    if (!item) throw new Error('Item not found');
    const person = this.getPersonById(data.personId);
    if (!person) throw new Error('Person not found');

    if (data.quantity <= 0) throw new Error('Quantity must be greater than zero');
    if (data.quantity > item.quantity_available) {
      throw new Error(`Cannot lend ${data.quantity} units; only ${item.quantity_available} available.`);
    }

    const now = new Date().toISOString();
    const prevOwned = item.quantity_owned;
    const prevAvail = item.quantity_available;
    const prevLent = item.quantity_lent;

    // Rule: Lent items remain owned by the user, but reduce available quantity
    item.quantity_available -= data.quantity;
    item.quantity_lent += data.quantity;
    item.updated_at = now;

    const record: BorrowingRecord = {
      id: 'bl_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      type: 'lending',
      item_id: item.id,
      item_name: item.name,
      person_id: person.id,
      quantity: data.quantity,
      returned_quantity: 0,
      remaining_quantity: data.quantity,
      transaction_date: data.transactionDate,
      due_date: data.dueDate,
      condition_at_start: item.condition,
      status: 'pending',
      notes: data.notes,
      photo: data.photo,
      created_at: now,
      updated_at: now
    };
    this.state.borrowing_records.push(record);

    // Record movement audit
    const movement: ItemMovement = {
      id: 'mov_' + Date.now(),
      item_id: item.id,
      quantity_change: 0, // Owned doesn't change
      previous_owned: prevOwned,
      new_owned: item.quantity_owned,
      previous_available: prevAvail,
      new_available: item.quantity_available,
      previous_lent: prevLent,
      new_lent: item.quantity_lent,
      reason: 'Lent Out',
      notes: `Lent ${data.quantity} unit(s) to ${person.name}`,
      related_record_id: record.id,
      created_at: now
    };
    this.state.item_movements.push(movement);

    // Create automatic reminder if due date provided
    if (data.dueDate) {
      this.state.reminders.push({
        id: 'rem_' + Date.now(),
        title: `Collect ${item.name} from ${person.name}`,
        description: `Lent out ${data.quantity} unit(s). Return due date.`,
        due_date: data.dueDate,
        is_completed: false,
        is_recurring: false,
        source_type: 'return_due',
        source_id: record.id,
        created_at: now
      });
    }

    this.logActivity(
      'Item Lent',
      'borrow_lend',
      record.id,
      `Lent ${data.quantity} ${item.name} to ${person.name}`
    );
    this.persist();
    return record;
  }

  public recordBorrowing(data: {
    itemName: string;
    personId: string;
    quantity: number;
    transactionDate: string;
    dueDate?: string;
    condition: ItemCondition;
    notes?: string;
    photo?: string;
  }): BorrowingRecord {
    const person = this.getPersonById(data.personId);
    if (!person) throw new Error('Person not found');
    if (data.quantity <= 0) throw new Error('Quantity must be greater than zero');

    const now = new Date().toISOString();
    // Rule: Borrowed items are NOT owned by the user. Do not add to owned inventory.
    const record: BorrowingRecord = {
      id: 'bl_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      type: 'borrowing',
      item_name: data.itemName,
      person_id: person.id,
      quantity: data.quantity,
      returned_quantity: 0,
      remaining_quantity: data.quantity,
      transaction_date: data.transactionDate,
      due_date: data.dueDate,
      condition_at_start: data.condition,
      status: 'pending',
      notes: data.notes,
      photo: data.photo,
      created_at: now,
      updated_at: now
    };
    this.state.borrowing_records.push(record);

    if (data.dueDate) {
      this.state.reminders.push({
        id: 'rem_' + Date.now(),
        title: `Return ${data.itemName} to ${person.name}`,
        description: `Borrowed ${data.quantity} unit(s). Return due date.`,
        due_date: data.dueDate,
        is_completed: false,
        is_recurring: false,
        source_type: 'return_due',
        source_id: record.id,
        created_at: now
      });
    }

    this.logActivity(
      'Item Borrowed',
      'borrow_lend',
      record.id,
      `Borrowed ${data.quantity} ${data.itemName} from ${person.name}`
    );
    this.persist();
    return record;
  }

  public recordReturn(data: {
    borrowLendId: string;
    quantityReturned: number;
    returnDate: string;
    condition: ItemCondition;
    notes?: string;
  }): ReturnRecord {
    const record = this.getBorrowingRecordById(data.borrowLendId);
    if (!record) throw new Error('Borrow/Lend record not found');
    if (data.quantityReturned <= 0) throw new Error('Return quantity must be greater than zero');
    if (data.quantityReturned > record.remaining_quantity) {
      throw new Error(`Cannot return ${data.quantityReturned}; only ${record.remaining_quantity} remaining.`);
    }

    const now = new Date().toISOString();
    const newReturned = record.returned_quantity + data.quantityReturned;
    const newRemaining = record.remaining_quantity - data.quantityReturned;

    record.returned_quantity = newReturned;
    record.remaining_quantity = newRemaining;
    record.updated_at = now;

    if (newRemaining === 0) {
      record.status = 'returned';
    } else {
      record.status = 'partially_returned';
    }

    const returnRec: ReturnRecord = {
      id: 'ret_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      borrow_lend_id: record.id,
      quantity_returned: data.quantityReturned,
      return_date: data.returnDate,
      condition: data.condition,
      notes: data.notes,
      created_at: now
    };
    this.state.returns.push(returnRec);

    // If this was lending our owned item, restore availability!
    if (record.type === 'lending' && record.item_id) {
      const item = this.getItemById(record.item_id);
      if (item) {
        const prevOwned = item.quantity_owned;
        const prevAvail = item.quantity_available;
        const prevLent = item.quantity_lent;

        item.quantity_available += data.quantityReturned;
        item.quantity_lent = Math.max(0, item.quantity_lent - data.quantityReturned);
        item.updated_at = now;

        const movement: ItemMovement = {
          id: 'mov_' + Date.now(),
          item_id: item.id,
          quantity_change: 0,
          previous_owned: prevOwned,
          new_owned: item.quantity_owned,
          previous_available: prevAvail,
          new_available: item.quantity_available,
          previous_lent: prevLent,
          new_lent: item.quantity_lent,
          reason: 'Returned',
          notes: `Returned ${data.quantityReturned} unit(s) from borrower`,
          related_record_id: returnRec.id,
          created_at: now
        };
        this.state.item_movements.push(movement);
      }
    }

    // Check if reminders should be completed
    if (newRemaining === 0) {
      const reminder = this.state.reminders.find(
        (r) => r.source_type === 'return_due' && r.source_id === record.id
      );
      if (reminder) {
        reminder.is_completed = true;
        reminder.completed_at = now;
      }
    }

    this.logActivity(
      'Item Returned',
      'return',
      returnRec.id,
      `Recorded return of ${data.quantityReturned} ${record.item_name} (${newRemaining} remaining)`
    );
    this.persist();
    return returnRec;
  }

  public updateBorrowLendStatus(
    id: string,
    status: BorrowingRecord['status'],
    resolutionNotes?: string
  ): BorrowingRecord {
    const record = this.getBorrowingRecordById(id);
    if (!record) throw new Error('Record not found');

    record.status = status;
    if (resolutionNotes) {
      record.resolution_notes = resolutionNotes;
    }
    record.updated_at = new Date().toISOString();

    this.logActivity(
      'Status Changed',
      'borrow_lend',
      id,
      `Status updated to "${status}" for ${record.item_name}`
    );
    this.persist();
    return record;
  }

  public deleteBorrowingRecord(id: string): void {
    const record = this.getBorrowingRecordById(id);
    if (!record) return;
    this.state.borrowing_records = this.state.borrowing_records.filter((r) => r.id !== id);
    this.logActivity('Record Deleted', 'borrow_lend', id, `Deleted borrow/lend record for ${record.item_name}`);
    this.persist();
  }

  // MONEY & PAYMENTS
  public addMoneyRecord(data: Omit<MoneyRecord, 'id' | 'amount_paid' | 'remaining_balance' | 'status' | 'is_archived' | 'created_at' | 'updated_at'>): MoneyRecord {
    if (data.original_amount <= 0) {
      throw new Error('Original amount must be greater than zero');
    }
    const now = new Date().toISOString();
    const record: MoneyRecord = {
      id: 'mon_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      ...data,
      amount_paid: 0,
      remaining_balance: data.original_amount,
      status: 'pending',
      is_archived: false,
      created_at: now,
      updated_at: now
    };
    this.state.money_records.push(record);

    if (data.due_date) {
      const person = data.person_id ? this.getPersonById(data.person_id) : undefined;
      const title =
        data.type === 'owed_to_user'
          ? `Collect ₱${data.original_amount.toLocaleString()} from ${person ? person.name : data.description}`
          : `Pay ₱${data.original_amount.toLocaleString()} for ${data.description}${person ? ` to ${person.name}` : ''}`;

      this.state.reminders.push({
        id: 'rem_' + Date.now(),
        title,
        description: data.notes || 'Financial obligation due date',
        due_date: data.due_date,
        is_completed: false,
        is_recurring: false,
        source_type: 'money_due',
        source_id: record.id,
        created_at: now
      });
    }

    this.logActivity(
      data.type === 'owed_to_user' ? 'Money Owed Added' : 'Obligation Added',
      'money',
      record.id,
      `Recorded ${data.type === 'owed_to_user' ? 'money owed to you' : 'obligation'}: ₱${data.original_amount.toLocaleString()} - ${data.description}`
    );
    this.persist();
    return record;
  }

  public recordPayment(data: {
    moneyRecordId: string;
    amount: number;
    paymentDate: string;
    paymentMethod: Payment['payment_method'];
    referenceNumber?: string;
    notes?: string;
    attachmentDocId?: string;
  }): Payment {
    const record = this.getMoneyRecordById(data.moneyRecordId);
    if (!record) throw new Error('Financial record not found');
    if (data.amount <= 0) throw new Error('Payment amount must be greater than zero');

    // Prevent double counting / overpayment
    if (data.amount > record.remaining_balance + 0.001) {
      throw new Error(
        `Payment of ₱${data.amount.toLocaleString()} exceeds remaining balance of ₱${record.remaining_balance.toLocaleString()}.`
      );
    }

    const now = new Date().toISOString();
    const payment: Payment = {
      id: 'pay_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      money_record_id: record.id,
      amount: data.amount,
      payment_date: data.paymentDate,
      payment_method: data.paymentMethod,
      reference_number: data.referenceNumber,
      notes: data.notes,
      attachment_doc_id: data.attachmentDocId,
      created_at: now
    };
    this.state.payments.push(payment);

    // Recalculate balances strictly from actual stored payments to guarantee integrity
    this.recalculateMoneyRecord(record.id);

    this.logActivity(
      'Payment Recorded',
      'payment',
      payment.id,
      `Recorded payment of ₱${data.amount.toLocaleString()} for ${record.description}`
    );
    this.persist();
    return payment;
  }

  public recalculateMoneyRecord(id: string): void {
    const record = this.getMoneyRecordById(id);
    if (!record) return;

    const payments = this.getPayments(id);
    const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
    const remaining = Math.max(0, record.original_amount - totalPaid);

    record.amount_paid = totalPaid;
    record.remaining_balance = remaining;

    if (record.status !== 'cancelled' && record.status !== 'written_off') {
      if (remaining <= 0.001) {
        record.status = 'settled';
        // Auto-complete linked reminder
        const rem = this.state.reminders.find(
          (r) => r.source_type === 'money_due' && r.source_id === record.id
        );
        if (rem) {
          rem.is_completed = true;
          rem.completed_at = new Date().toISOString();
        }
      } else if (totalPaid > 0) {
        record.status = 'partially_paid';
      } else {
        // Check if overdue
        if (record.due_date && new Date(record.due_date).getTime() < Date.now()) {
          record.status = 'overdue';
        } else {
          record.status = 'pending';
        }
      }
    }
    record.updated_at = new Date().toISOString();
  }

  public setMoneyStatus(id: string, status: MoneyRecord['status'], writeOffReason?: string): void {
    const record = this.getMoneyRecordById(id);
    if (!record) throw new Error('Record not found');

    record.status = status;
    if (writeOffReason) {
      record.write_off_reason = writeOffReason;
    }
    record.updated_at = new Date().toISOString();
    this.logActivity('Status Changed', 'money', id, `Updated ${record.description} status to ${status}`);
    this.persist();
  }

  // DOCUMENTS
  public addDocument(data: Omit<DocumentRecord, 'id' | 'created_at'>): DocumentRecord {
    const doc: DocumentRecord = {
      id: 'doc_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      ...data,
      created_at: new Date().toISOString()
    };
    this.state.documents.push(doc);
    this.logActivity('Document Attached', 'document', doc.id, `Saved document: ${doc.title}`);
    this.persist();
    return doc;
  }

  public deleteDocument(id: string): void {
    const doc = this.getDocumentById(id);
    if (!doc) return;
    this.state.documents = this.state.documents.filter((d) => d.id !== id);
    this.logActivity('Document Deleted', 'document', id, `Deleted document: ${doc.title}`);
    this.persist();
  }

  // REMINDERS
  public addReminder(data: Omit<ReminderRecord, 'id' | 'created_at' | 'is_completed' | 'completed_at'>): ReminderRecord {
    const rem: ReminderRecord = {
      id: 'rem_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      ...data,
      is_completed: false,
      created_at: new Date().toISOString()
    };
    this.state.reminders.push(rem);
    this.logActivity('Reminder Created', 'setting', rem.id, `Scheduled reminder: ${rem.title}`);
    this.persist();
    return rem;
  }

  public toggleReminder(id: string): void {
    const rem = this.state.reminders.find((r) => r.id === id);
    if (!rem) return;
    rem.is_completed = !rem.is_completed;
    rem.completed_at = rem.is_completed ? new Date().toISOString() : undefined;
    this.persist();
  }

  public deleteReminder(id: string): void {
    this.state.reminders = this.state.reminders.filter((r) => r.id !== id);
    this.persist();
  }

  // CATEGORIES & LOCATIONS
  public addCategory(name: string): void {
    const trimmed = name.trim();
    if (!trimmed || this.state.categories.includes(trimmed)) return;
    this.state.categories.push(trimmed);
    this.persist();
  }

  public addLocation(name: string): void {
    const trimmed = name.trim();
    if (!trimmed || this.state.locations.includes(trimmed)) return;
    this.state.locations.push(trimmed);
    this.persist();
  }

  // SETTINGS
  public updateSettings(updates: Partial<AppSettings>): void {
    this.state.settings = {
      ...this.state.settings,
      ...updates
    };
    this.persist();
  }

  // BACKUP & RESTORE
  public exportDatabaseDump(): DatabaseDump {
    return {
      version: this.state.version,
      exported_at: new Date().toISOString(),
      app: 'Rhima Personal Recordkeeping',
      people: this.state.people,
      items: this.state.items,
      item_movements: this.state.item_movements,
      money_records: this.state.money_records,
      payments: this.state.payments,
      borrowing_records: this.state.borrowing_records,
      returns: this.state.returns,
      documents: this.state.documents,
      reminders: this.state.reminders,
      activity_logs: this.state.activity_logs,
      categories: this.state.categories,
      locations: this.state.locations,
      settings: this.state.settings
    };
  }

  public exportSqliteDdl(): string {
    return SQLITE_SCHEMA_DDL;
  }

  public importDatabaseDump(dump: DatabaseDump): { success: boolean; message: string } {
    try {
      if (!dump.people || !dump.items || !dump.money_records) {
        throw new Error('Invalid backup file structure: missing core tables.');
      }

      this.state = {
        version: dump.version || DB_VERSION,
        people: dump.people || [],
        items: dump.items || [],
        item_movements: dump.item_movements || [],
        money_records: dump.money_records || [],
        payments: dump.payments || [],
        borrowing_records: dump.borrowing_records || [],
        returns: dump.returns || [],
        documents: dump.documents || [],
        reminders: dump.reminders || [],
        activity_logs: dump.activity_logs || [],
        categories: dump.categories || [...DEFAULT_CATEGORIES],
        locations: dump.locations || [...DEFAULT_LOCATIONS],
        settings: { ...DEFAULT_SETTINGS, ...(dump.settings || {}) }
      };

      this.logActivity('Database Restored', 'setting', 'system', 'Database restored from backup archive');
      this.persist();
      return { success: true, message: 'Database successfully restored from backup.' };
    } catch (err: any) {
      console.error('Import error:', err);
      return { success: false, message: err.message || 'Failed to restore database.' };
    }
  }

  public wipeAllData(): void {
    this.state = this.getInitialBlankState();
    this.persist();
  }

  public resetToStarterData(): void {
    this.state = this.getInitialBlankState();
    this.populateInitialStarterData();
    this.persist();
  }
}

export const db = new DatabaseEngine();
