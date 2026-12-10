import test from 'node:test';
import assert from 'node:assert/strict';
import {billingSummary,invoiceRemaining} from './billing.js';
const now=new Date('2026-12-10T12:00:00+08:00');
test('older outstanding invoices remain visible when current month is paid',()=>{
 const rows=[{status:'overdue',period_month:4,period_year:2026,total_due:1800,due_date:'2026-04-10',payments:[]},{status:'paid',period_month:12,period_year:2026,total_due:1800,payments:[{amount_paid:1800,paid_at:'2026-12-01T12:00:00Z'}]}];
 const result=billingSummary(rows,now);assert.equal(result.currentMonth,0);assert.equal(result.outstanding,1800);assert.equal(result.openCount,1);assert.equal(result.dueDate,'2026-04-10');
});
test('partial collections use recorded payment amounts and posting year',()=>{
 const invoice={status:'partial',period_month:12,period_year:2025,total_due:'1000',payments:[{amount_paid:'200',paid_at:'2025-12-12T00:00:00Z'},{amount_paid:'300',paid_at:'2026-01-10T00:00:00Z'}]};
 assert.equal(invoiceRemaining(invoice),500);assert.equal(billingSummary([invoice],now).paidThisYear,300);
});
test('void invoices are excluded and empty issued-invoice lists remain zero',()=>{
 assert.equal(billingSummary([{status:'void',total_due:9999}],now).outstanding,0);assert.equal(billingSummary([],now).openCount,0);
});
