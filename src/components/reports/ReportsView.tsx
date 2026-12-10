import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { db } from '../../db/database';
import {
  BarChart3,
  Download,
  Printer,
  FileSpreadsheet,
  WalletCards,
  Boxes,
  PieChart,
  Calendar,
  CheckCircle2
} from 'lucide-react';

export const ReportsView: React.FC = () => {
  const { showToast } = useApp();
  const [activeReportTab, setActiveReportTab] = useState<'financial' | 'inventory'>('financial');

  const items = db.getItems().filter((i) => !i.is_archived);
  const movements = db.getItemMovements();
  const moneyRecords = db.getMoneyRecords().filter((m) => !m.is_archived);
  const payments = db.getPayments();
  const borrowLend = db.getBorrowingRecords();

  // Financial Computations
  const totalOwedToUser = moneyRecords
    .filter((m) => m.type === 'owed_to_user' && m.status !== 'cancelled' && m.status !== 'written_off')
    .reduce((sum, m) => sum + m.remaining_balance, 0);

  const totalUserOwes = moneyRecords
    .filter((m) => m.type === 'user_owes' && m.status !== 'cancelled' && m.status !== 'written_off')
    .reduce((sum, m) => sum + m.remaining_balance, 0);

  const totalPaymentsReceived = payments
    .filter((p) => {
      const rec = db.getMoneyRecordById(p.money_record_id);
      return rec && rec.type === 'owed_to_user';
    })
    .reduce((sum, p) => sum + p.amount, 0);

  const totalPaymentsMade = payments
    .filter((p) => {
      const rec = db.getMoneyRecordById(p.money_record_id);
      return rec && rec.type === 'user_owes';
    })
    .reduce((sum, p) => sum + p.amount, 0);

  // Category Summaries for Finance
  const categoryFinanceBreakdown = Array.from(
    new Set(moneyRecords.map((m) => m.category))
  ).map((cat) => {
    const list = moneyRecords.filter((m) => m.category === cat);
    const original = list.reduce((s, m) => s + m.original_amount, 0);
    const balance = list.reduce((s, m) => s + m.remaining_balance, 0);
    return { category: cat, count: list.length, original, balance };
  });

  // Inventory Computations
  const totalItemTypes = items.length;
  const totalOwnedQuantity = items.reduce((sum, i) => sum + i.quantity_owned, 0);
  const totalAvailableQuantity = items.reduce((sum, i) => sum + i.quantity_available, 0);
  const totalLentQuantity = items.reduce((sum, i) => sum + i.quantity_lent, 0);

  // Borrowed items from others (strictly separate)
  const totalBorrowedQuantity = borrowLend
    .filter((b) => b.type === 'borrowing' && b.remaining_quantity > 0)
    .reduce((sum, b) => sum + b.remaining_quantity, 0);

  // Inventory adjustments breakdown by reason
  const movementBreakdown = {
    consumed: Math.abs(
      movements.filter((m) => m.reason === 'Consumed').reduce((s, m) => s + m.quantity_change, 0)
    ),
    lost: Math.abs(
      movements.filter((m) => m.reason === 'Lost').reduce((s, m) => s + m.quantity_change, 0)
    ),
    destroyed: Math.abs(
      movements.filter((m) => m.reason === 'Destroyed').reduce((s, m) => s + m.quantity_change, 0)
    ),
    disposed: Math.abs(
      movements.filter((m) => m.reason === 'Disposed').reduce((s, m) => s + m.quantity_change, 0)
    ),
    sold: Math.abs(
      movements.filter((m) => m.reason === 'Sold').reduce((s, m) => s + m.quantity_change, 0)
    ),
    givenAway: Math.abs(
      movements.filter((m) => m.reason === 'Given Away').reduce((s, m) => s + m.quantity_change, 0)
    )
  };

  // CSV Export: Financial Records
  const exportFinancialCsv = () => {
    const headers = [
      'Type',
      'Description',
      'Debtor/Creditor',
      'Original Amount (PHP)',
      'Amount Paid (PHP)',
      'Remaining Balance (PHP)',
      'Transaction Date',
      'Due Date',
      'Category',
      'Status',
      'Payment Method',
      'Notes'
    ];

    const rows = moneyRecords.map((m) => {
      const person = m.person_id ? db.getPersonById(m.person_id) : undefined;
      return [
        m.type === 'owed_to_user' ? 'Owed to User' : 'User Owes',
        `"${m.description.replace(/"/g, '""')}"`,
        `"${person ? person.name.replace(/"/g, '""') : 'N/A'}"`,
        m.original_amount.toFixed(2),
        m.amount_paid.toFixed(2),
        m.remaining_balance.toFixed(2),
        m.transaction_date,
        m.due_date || '',
        `"${m.category.replace(/"/g, '""')}"`,
        m.status,
        m.payment_method,
        `"${(m.notes || '').replace(/"/g, '""')}"`
      ].join(',');
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `rhima_financial_records_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Exported Financial Records CSV', 'success');
  };

  // CSV Export: Inventory Records
  const exportInventoryCsv = () => {
    const headers = [
      'Item Name',
      'Category',
      'Quantity Owned',
      'Quantity Available',
      'Quantity Lent Out',
      'Condition',
      'Location',
      'Purchase Price (PHP)',
      'Purchase Date',
      'Notes'
    ];

    const rows = items.map((i) => [
      `"${i.name.replace(/"/g, '""')}"`,
      `"${i.category.replace(/"/g, '""')}"`,
      i.quantity_owned,
      i.quantity_available,
      i.quantity_lent,
      i.condition,
      `"${(i.location || '').replace(/"/g, '""')}"`,
      i.purchase_price ? i.purchase_price.toFixed(2) : '',
      i.purchase_date || '',
      `"${(i.notes || '').replace(/"/g, '""')}"`
    ].join(','));

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `rhima_inventory_records_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Exported Inventory Records CSV', 'success');
  };

  // Print Summary Report
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-4 pb-16">
      {/* Header & Export Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <h2 className="text-lg font-bold text-[#303B33] dark:text-[#F5F4EC]">
            Reports & Analytics
          </h2>
          <p className="text-xs text-[#303B33]/60 dark:text-[#F5F4EC]/60">
            Exportable audit summaries, metrics, and CSV downloads
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handlePrint}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg border border-[#303B33]/15 dark:border-[#F5F4EC]/15 hover:bg-[#456B57]/10 text-xs font-medium text-[#303B33] dark:text-[#F5F4EC]"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Report</span>
          </button>
          <button
            onClick={activeReportTab === 'financial' ? exportFinancialCsv : exportInventoryCsv}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#456B57] hover:bg-[#385746] text-[#F5F4EC] text-xs font-medium shadow-xs active:scale-95"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Segmented Control */}
      <div className="grid grid-cols-2 gap-1 p-1 bg-[#F5F4EC] dark:bg-[#302A37] rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10">
        <button
          onClick={() => setActiveReportTab('financial')}
          className={`py-2 px-2 text-xs font-semibold rounded-lg transition-all text-center ${
            activeReportTab === 'financial'
              ? 'bg-[#456B57] text-[#F5F4EC] shadow-xs'
              : 'text-[#303B33]/70 dark:text-[#F5F4EC]/70 hover:text-[#303B33]'
          }`}
        >
          <span className="sm:hidden">Financial</span>
          <span className="hidden sm:inline">Financial Audit & Analytics</span>
        </button>
        <button
          onClick={() => setActiveReportTab('inventory')}
          className={`py-2 px-2 text-xs font-semibold rounded-lg transition-all text-center ${
            activeReportTab === 'inventory'
              ? 'bg-[#456B57] text-[#F5F4EC] shadow-xs'
              : 'text-[#303B33]/70 dark:text-[#F5F4EC]/70 hover:text-[#303B33]'
          }`}
        >
          <span className="sm:hidden">Inventory</span>
          <span className="hidden sm:inline">Inventory Possessions & Dispositions</span>
        </button>
      </div>

      {activeReportTab === 'financial' ? (
        <div className="space-y-4">
          {/* Financial KPI Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-2.5">
            <div className="p-2.5 sm:p-3.5 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37]">
              <span className="text-[10px] sm:text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">Owed to You</span>
              <span className="text-base sm:text-xl font-bold font-mono text-[#456B57] dark:text-[#A8BDA5] tabular-nums mt-0.5 block break-words">
                ₱{totalOwedToUser.toLocaleString()}
              </span>
            </div>

            <div className="p-2.5 sm:p-3.5 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37]">
              <span className="text-[10px] sm:text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">You Owe</span>
              <span className="text-base sm:text-xl font-bold font-mono text-amber-700 dark:text-amber-400 tabular-nums mt-0.5 block break-words">
                ₱{totalUserOwes.toLocaleString()}
              </span>
            </div>

            <div className="p-2.5 sm:p-3.5 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37]">
              <span className="text-[10px] sm:text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">Payments Received</span>
              <span className="text-base sm:text-xl font-bold font-mono text-[#303B33] dark:text-[#F5F4EC] tabular-nums mt-0.5 block break-words">
                ₱{totalPaymentsReceived.toLocaleString()}
              </span>
            </div>

            <div className="p-2.5 sm:p-3.5 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37]">
              <span className="text-[10px] sm:text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">Payments Made</span>
              <span className="text-base sm:text-xl font-bold font-mono text-[#303B33] dark:text-[#F5F4EC] tabular-nums mt-0.5 block break-words">
                ₱{totalPaymentsMade.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Clean Custom SVG Visual Chart: Net Position Comparison */}
          <div className="p-4 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37]">
            <h3 className="text-xs font-semibold text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-3">
              Liquidity & Obligation Position
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-[#303B33]/70 dark:text-[#F5F4EC]/70">Owed to You (Receivables)</span>
                  <span className="font-mono font-bold text-[#456B57] dark:text-[#A8BDA5]">
                    ₱{totalOwedToUser.toLocaleString()}
                  </span>
                </div>
                <div className="w-full bg-[#303B33]/10 dark:bg-[#F5F4EC]/10 h-3 rounded-full overflow-hidden">
                  <div
                    className="bg-[#456B57] h-full rounded-full"
                    style={{
                      width: `${Math.min(100, (totalOwedToUser / (totalOwedToUser + totalUserOwes || 1)) * 100)}%`
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-[#303B33]/70 dark:text-[#F5F4EC]/70">You Owe (Payables & Bills)</span>
                  <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
                    ₱{totalUserOwes.toLocaleString()}
                  </span>
                </div>
                <div className="w-full bg-[#303B33]/10 dark:bg-[#F5F4EC]/10 h-3 rounded-full overflow-hidden">
                  <div
                    className="bg-amber-600 h-full rounded-full"
                    style={{
                      width: `${Math.min(100, (totalUserOwes / (totalOwedToUser + totalUserOwes || 1)) * 100)}%`
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Category Financial Breakdown Table */}
          <div className="p-4 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37]">
            <h3 className="text-xs font-semibold text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-3">
              Category Financial Breakdown
            </h3>
            <div className="divide-y divide-[#303B33]/10 dark:divide-[#F5F4EC]/10 text-xs">
              {categoryFinanceBreakdown.map((cat) => (
                <div key={cat.category} className="py-2.5 flex items-center justify-between">
                  <div>
                    <span className="font-medium text-[#303B33] dark:text-[#F5F4EC] block">
                      {cat.category}
                    </span>
                    <span className="text-[10px] text-[#303B33]/50 dark:text-[#F5F4EC]/50">
                      {cat.count} record{cat.count === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="text-right font-mono">
                    <span className="font-bold text-[#303B33] dark:text-[#F5F4EC] block">
                      ₱{cat.balance.toLocaleString()} left
                    </span>
                    <span className="text-[10px] text-[#303B33]/50 dark:text-[#F5F4EC]/50">
                      Total ₱{cat.original.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Inventory Physical Disposition Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-2.5">
            <div className="p-2.5 sm:p-3.5 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37]">
              <span className="text-[10px] sm:text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">Owned Items</span>
              <span className="text-base sm:text-xl font-bold font-mono text-[#303B33] dark:text-[#F5F4EC] tabular-nums mt-0.5 block break-words">
                {totalOwnedQuantity} units
              </span>
              <span className="text-[10px] text-[#303B33]/50">Across {totalItemTypes} types</span>
            </div>

            <div className="p-2.5 sm:p-3.5 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37]">
              <span className="text-[10px] sm:text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">Available on Hand</span>
              <span className="text-base sm:text-xl font-bold font-mono text-[#456B57] dark:text-[#A8BDA5] tabular-nums mt-0.5 block break-words">
                {totalAvailableQuantity} units
              </span>
              <span className="text-[10px] text-[#303B33]/50">In storage / desks</span>
            </div>

            <div className="p-2.5 sm:p-3.5 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37]">
              <span className="text-[10px] sm:text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">Lent to Friends</span>
              <span className="text-base sm:text-xl font-bold font-mono text-purple-700 dark:text-purple-400 tabular-nums mt-0.5 block break-words">
                {totalLentQuantity} units
              </span>
              <span className="text-[10px] text-[#303B33]/50">Still your property</span>
            </div>

            <div className="p-2.5 sm:p-3.5 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37]">
              <span className="text-[10px] sm:text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 block">Borrowed (Others)</span>
              <span className="text-base sm:text-xl font-bold font-mono text-teal-700 dark:text-teal-400 tabular-nums mt-0.5 block break-words">
                {totalBorrowedQuantity} units
              </span>
              <span className="text-[10px] text-[#303B33]/50">Not personal property</span>
            </div>
          </div>

          {/* Disposition History Audit Breakdown */}
          <div className="p-4 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37]">
            <h3 className="text-xs font-semibold text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-3">
              Historical Deductions & Dispositions Audit
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-[#FCFBF7] dark:bg-[#211E27] border border-[#303B33]/10">
                <span className="text-[#303B33]/60 dark:text-[#F5F4EC]/60 block text-[10px]">Consumed / Used</span>
                <span className="text-base font-bold font-mono text-[#303B33] dark:text-[#F5F4EC]">
                  {movementBreakdown.consumed} units
                </span>
              </div>
              <div className="p-3 rounded-lg bg-[#FCFBF7] dark:bg-[#211E27] border border-[#303B33]/10">
                <span className="text-[#303B33]/60 dark:text-[#F5F4EC]/60 block text-[10px]">Lost</span>
                <span className="text-base font-bold font-mono text-rose-600 dark:text-rose-400">
                  {movementBreakdown.lost} units
                </span>
              </div>
              <div className="p-3 rounded-lg bg-[#FCFBF7] dark:bg-[#211E27] border border-[#303B33]/10">
                <span className="text-[#303B33]/60 dark:text-[#F5F4EC]/60 block text-[10px]">Destroyed</span>
                <span className="text-base font-bold font-mono text-rose-700 dark:text-rose-400">
                  {movementBreakdown.destroyed} units
                </span>
              </div>
              <div className="p-3 rounded-lg bg-[#FCFBF7] dark:bg-[#211E27] border border-[#303B33]/10">
                <span className="text-[#303B33]/60 dark:text-[#F5F4EC]/60 block text-[10px]">Disposed / Recycled</span>
                <span className="text-base font-bold font-mono text-[#303B33] dark:text-[#F5F4EC]">
                  {movementBreakdown.disposed} units
                </span>
              </div>
              <div className="p-3 rounded-lg bg-[#FCFBF7] dark:bg-[#211E27] border border-[#303B33]/10">
                <span className="text-[#303B33]/60 dark:text-[#F5F4EC]/60 block text-[10px]">Sold</span>
                <span className="text-base font-bold font-mono text-emerald-600 dark:text-emerald-400">
                  {movementBreakdown.sold} units
                </span>
              </div>
              <div className="p-3 rounded-lg bg-[#FCFBF7] dark:bg-[#211E27] border border-[#303B33]/10">
                <span className="text-[#303B33]/60 dark:text-[#F5F4EC]/60 block text-[10px]">Given Away</span>
                <span className="text-base font-bold font-mono text-purple-600 dark:text-purple-400">
                  {movementBreakdown.givenAway} units
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
