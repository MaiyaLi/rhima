/**
 * Rhima Automated Verification Suite
 * Executes real assertions against the database engine according to Section 16 requirements.
 */

import { db } from '../db/database';
import { DatabaseDump } from '../types/database';

export interface TestResult {
  suite: string;
  name: string;
  passed: boolean;
  message: string;
  durationMs: number;
}

export interface TestSuiteReport {
  timestamp: string;
  total: number;
  passed: number;
  failed: number;
  results: TestResult[];
}

export async function runRhimaVerificationSuite(): Promise<TestSuiteReport> {
  const results: TestResult[] = [];
  const startTime = Date.now();

  // Snapshot database before test
  const snapshot: DatabaseDump = db.exportDatabaseDump();

  try {
    // -------------------------------------------------------------
    // SUITE 1: INVENTORY MANAGEMENT & QUANTITY AUDIT
    // -------------------------------------------------------------
    // Scenario: Add an item, increase, decrease, lend, return, mark lost
    const test1Start = Date.now();
    try {
      // 1. Add item
      const item = db.addItem({
        name: 'Test Casio Scientific Calculator',
        category: 'Electronics',
        quantity_owned: 5,
        condition: 'Good',
        location: 'Test Desk'
      });
      if (item.quantity_owned !== 5 || item.quantity_available !== 5 || item.quantity_lent !== 0) {
        throw new Error(`Expected owned=5, avail=5, lent=0. Got owned=${item.quantity_owned}, avail=${item.quantity_available}, lent=${item.quantity_lent}`);
      }

      // 2. Increase quantity (+2)
      const incItem = db.adjustItemQuantity(item.id, 2, 'Purchased', 'Added 2 more');
      if (incItem.quantity_owned !== 7 || incItem.quantity_available !== 7) {
        throw new Error(`Expected owned=7, avail=7 after +2. Got owned=${incItem.quantity_owned}, avail=${incItem.quantity_available}`);
      }

      // 3. Decrease quantity (-1 consumed)
      const decItem = db.adjustItemQuantity(item.id, -1, 'Disposed', 'Disposed 1 broken unit');
      if (decItem.quantity_owned !== 6 || decItem.quantity_available !== 6) {
        throw new Error(`Expected owned=6, avail=6 after -1. Got owned=${decItem.quantity_owned}, avail=${decItem.quantity_available}`);
      }

      // 4. Lend an item (2 units to test contact)
      const person = db.addPerson({ name: 'Test Borrower Contact' });
      const lendRecord = db.recordLending({
        itemId: item.id,
        personId: person.id,
        quantity: 2,
        transactionDate: new Date().toISOString().split('T')[0]
      });

      const lentItem = db.getItemById(item.id)!;
      if (lentItem.quantity_owned !== 6 || lentItem.quantity_available !== 4 || lentItem.quantity_lent !== 2) {
        throw new Error(`Lending failed invariants: Owned must stay 6 (got ${lentItem.quantity_owned}), Available must be 4 (got ${lentItem.quantity_available}), Lent must be 2 (got ${lentItem.quantity_lent})`);
      }

      // 5. Partially return a lent item (1 of 2 units)
      db.recordReturn({
        borrowLendId: lendRecord.id,
        quantityReturned: 1,
        returnDate: new Date().toISOString().split('T')[0],
        condition: 'Good'
      });
      const partialReturnedItem = db.getItemById(item.id)!;
      if (partialReturnedItem.quantity_owned !== 6 || partialReturnedItem.quantity_available !== 5 || partialReturnedItem.quantity_lent !== 1) {
        throw new Error(`Partial return failed: Expected owned=6, avail=5, lent=1. Got owned=${partialReturnedItem.quantity_owned}, avail=${partialReturnedItem.quantity_available}, lent=${partialReturnedItem.quantity_lent}`);
      }

      // 6. Return all remaining lent items (1 remaining)
      db.recordReturn({
        borrowLendId: lendRecord.id,
        quantityReturned: 1,
        returnDate: new Date().toISOString().split('T')[0],
        condition: 'Good'
      });
      const fullyReturnedItem = db.getItemById(item.id)!;
      if (fullyReturnedItem.quantity_owned !== 6 || fullyReturnedItem.quantity_available !== 6 || fullyReturnedItem.quantity_lent !== 0) {
        throw new Error(`Full return failed: Expected owned=6, avail=6, lent=0. Got owned=${fullyReturnedItem.quantity_owned}, avail=${fullyReturnedItem.quantity_available}, lent=${fullyReturnedItem.quantity_lent}`);
      }

      // 7. Mark an item lost (owned and available both decrease)
      const lostItem = db.adjustItemQuantity(item.id, -1, 'Lost', 'Lost in transit');
      if (lostItem.quantity_owned !== 5 || lostItem.quantity_available !== 5) {
        throw new Error(`Lost item adjustment failed: Expected owned=5, avail=5. Got owned=${lostItem.quantity_owned}, avail=${lostItem.quantity_available}`);
      }

      // 8. Confirm movements audit history was preserved
      const movements = db.getItemMovements(item.id);
      if (movements.length < 5) {
        throw new Error(`Audit history not preserved. Expected >=5 movements, found ${movements.length}`);
      }

      results.push({
        suite: 'Inventory Management',
        name: 'Item Lifecycle, Movements & Ownership Invariants',
        passed: true,
        message: 'Successfully verified add, increase, decrease, lend, partial return, full return, and lost deductions with full movement audit logs.',
        durationMs: Date.now() - test1Start
      });
    } catch (err: any) {
      results.push({
        suite: 'Inventory Management',
        name: 'Item Lifecycle, Movements & Ownership Invariants',
        passed: false,
        message: err.message || String(err),
        durationMs: Date.now() - test1Start
      });
    }

    // -------------------------------------------------------------
    // SUITE 2: FINANCIAL RECORDS & RECALCULATIONS
    // -------------------------------------------------------------
    const test2Start = Date.now();
    try {
      const lender = db.addPerson({ name: 'Financial Test Friend' });

      // 1. Create a loan (₱5,000)
      const loan = db.addMoneyRecord({
        type: 'owed_to_user',
        description: 'Test Personal Loan',
        person_id: lender.id,
        original_amount: 5000,
        transaction_date: '2026-11-01',
        due_date: '2026-11-30',
        category: 'Personal Loans',
        payment_method: 'Bank Transfer'
      });

      if (loan.remaining_balance !== 5000 || loan.amount_paid !== 0 || loan.status !== 'pending') {
        throw new Error(`Initial loan state incorrect: remaining=${loan.remaining_balance}, paid=${loan.amount_paid}, status=${loan.status}`);
      }

      // 2. Record a partial payment (₱2,000)
      db.recordPayment({
        moneyRecordId: loan.id,
        amount: 2000,
        paymentDate: '2026-11-05',
        paymentMethod: 'Bank Transfer',
        referenceNumber: 'REF-111'
      });

      const loanAfterPart = db.getMoneyRecordById(loan.id)!;
      if (loanAfterPart.amount_paid !== 2000 || loanAfterPart.remaining_balance !== 3000 || loanAfterPart.status !== 'partially_paid') {
        throw new Error(`Partial payment calculation incorrect: paid=${loanAfterPart.amount_paid}, remaining=${loanAfterPart.remaining_balance}, status=${loanAfterPart.status}`);
      }

      // 3. Prevent overpayment / double counting
      let overpayThrew = false;
      try {
        db.recordPayment({
          moneyRecordId: loan.id,
          amount: 4000, // Exceeds 3,000 balance!
          paymentDate: '2026-11-06',
          paymentMethod: 'Cash'
        });
      } catch (e) {
        overpayThrew = true;
      }
      if (!overpayThrew) {
        throw new Error('Overpayment was incorrectly allowed! Invariant violated.');
      }

      // 4. Record full remaining payment (₱3,000)
      db.recordPayment({
        moneyRecordId: loan.id,
        amount: 3000,
        paymentDate: '2026-11-10',
        paymentMethod: 'Cash',
        referenceNumber: 'REF-222'
      });

      const loanSettled = db.getMoneyRecordById(loan.id)!;
      if (loanSettled.amount_paid !== 5000 || loanSettled.remaining_balance !== 0 || loanSettled.status !== 'settled') {
        throw new Error(`Settled loan calculation incorrect: paid=${loanSettled.amount_paid}, remaining=${loanSettled.remaining_balance}, status=${loanSettled.status}`);
      }

      // 5. Test overdue calculation
      const pastRecord = db.addMoneyRecord({
        type: 'user_owes',
        description: 'Past Due Subscription Bill',
        original_amount: 800,
        transaction_date: '2026-10-01',
        due_date: '2026-10-15', // Past date
        category: 'Subscriptions',
        payment_method: 'E-wallet'
      });
      db.recalculateMoneyRecord(pastRecord.id);
      const pastDueChecked = db.getMoneyRecordById(pastRecord.id)!;
      if (pastDueChecked.status !== 'overdue') {
        throw new Error(`Expected status to be overdue for past due date, got: ${pastDueChecked.status}`);
      }

      results.push({
        suite: 'Financial Records',
        name: 'Loan Creation, Installments, Balance Recalculation & Overdue Verification',
        passed: true,
        message: 'Verified accurate remaining balances, overpayment protection, settled auto-transition, and overdue status detection.',
        durationMs: Date.now() - test2Start
      });
    } catch (err: any) {
      results.push({
        suite: 'Financial Records',
        name: 'Loan Creation, Installments, Balance Recalculation & Overdue Verification',
        passed: false,
        message: err.message || String(err),
        durationMs: Date.now() - test2Start
      });
    }

    // -------------------------------------------------------------
    // SUITE 3: BORROWING FROM OTHERS (Strict Separation from Owned)
    // -------------------------------------------------------------
    const test3Start = Date.now();
    try {
      const lenderPerson = db.addPerson({ name: 'Sarah Lender' });
      const ownedItemsCountBefore = db.getItems().reduce((sum, i) => sum + i.quantity_owned, 0);

      // Borrow 3 units of an item from Sarah
      const borrowRec = db.recordBorrowing({
        itemName: 'Borrowed Projector Unit',
        personId: lenderPerson.id,
        quantity: 3,
        transactionDate: '2026-11-01',
        dueDate: '2026-11-15',
        condition: 'Good',
        notes: 'Borrowed for weekend presentation'
      });

      // Confirm borrowed items do not increase owned inventory
      const ownedItemsCountAfter = db.getItems().reduce((sum, i) => sum + i.quantity_owned, 0);
      if (ownedItemsCountBefore !== ownedItemsCountAfter) {
        throw new Error(`Borrowed item illegally increased owned inventory! Before: ${ownedItemsCountBefore}, After: ${ownedItemsCountAfter}`);
      }

      // Return partial quantity (1 unit)
      db.recordReturn({
        borrowLendId: borrowRec.id,
        quantityReturned: 1,
        returnDate: '2026-11-03',
        condition: 'Good'
      });

      const updatedBorrowRec = db.getBorrowingRecordById(borrowRec.id)!;
      if (updatedBorrowRec.returned_quantity !== 1 || updatedBorrowRec.remaining_quantity !== 2 || updatedBorrowRec.status !== 'partially_returned') {
        throw new Error(`Partial return error: returned=${updatedBorrowRec.returned_quantity}, remaining=${updatedBorrowRec.remaining_quantity}, status=${updatedBorrowRec.status}`);
      }

      // Return remaining 2 units
      db.recordReturn({
        borrowLendId: borrowRec.id,
        quantityReturned: 2,
        returnDate: '2026-11-04',
        condition: 'Good'
      });

      const settledBorrowRec = db.getBorrowingRecordById(borrowRec.id)!;
      if (settledBorrowRec.returned_quantity !== 3 || settledBorrowRec.remaining_quantity !== 0 || settledBorrowRec.status !== 'returned') {
        throw new Error(`Full return error: returned=${settledBorrowRec.returned_quantity}, remaining=${settledBorrowRec.remaining_quantity}, status=${settledBorrowRec.status}`);
      }

      results.push({
        suite: 'Borrow & Lend',
        name: 'Borrowing Separation & Return Tracking',
        passed: true,
        message: 'Confirmed borrowed items are completely excluded from owned inventory and partial/full returns are tracked accurately.',
        durationMs: Date.now() - test3Start
      });
    } catch (err: any) {
      results.push({
        suite: 'Borrow & Lend',
        name: 'Borrowing Separation & Return Tracking',
        passed: false,
        message: err.message || String(err),
        durationMs: Date.now() - test3Start
      });
    }

    // -------------------------------------------------------------
    // SUITE 4: BACKUP & RESTORATION INTEGRITY
    // -------------------------------------------------------------
    const test4Start = Date.now();
    try {
      const dump = db.exportDatabaseDump();
      if (!dump.items || !dump.people || !dump.money_records) {
        throw new Error('Database export failed: missing core properties.');
      }

      const originalItemsCount = dump.items.length;
      const res = db.importDatabaseDump(dump);
      if (!res.success) {
        throw new Error(`Restore failed: ${res.message}`);
      }

      const restoredItemsCount = db.getItems().length;
      if (originalItemsCount !== restoredItemsCount) {
        throw new Error(`Item count mismatch after restore: expected ${originalItemsCount}, got ${restoredItemsCount}`);
      }

      results.push({
        suite: 'Database & Backup',
        name: 'Export, Dump Serialization & Restoration Integrity',
        passed: true,
        message: 'Successfully serialized and restored database snapshot without loss of integrity.',
        durationMs: Date.now() - test4Start
      });
    } catch (err: any) {
      results.push({
        suite: 'Database & Backup',
        name: 'Export, Dump Serialization & Restoration Integrity',
        passed: false,
        message: err.message || String(err),
        durationMs: Date.now() - test4Start
      });
    }
  } finally {
    // Restore state prior to verification test run so test artifacts don't pollute user records
    db.importDatabaseDump(snapshot);
  }

  const passedCount = results.filter((r) => r.passed).length;
  return {
    timestamp: new Date().toISOString(),
    total: results.length,
    passed: passedCount,
    failed: results.length - passedCount,
    results
  };
}
