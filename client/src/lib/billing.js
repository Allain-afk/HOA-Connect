export function invoicePaid(invoice) {
  return (invoice?.payments ?? []).reduce((sum,payment) => sum + Number(payment.amount_paid ?? 0),0);
}
export function invoiceRemaining(invoice) {
  return Math.max(Number(invoice?.total_due ?? 0)-invoicePaid(invoice),0);
}
export function billingSummary(invoices,now=new Date()) {
  const active=invoices.filter(i=>i.status!=='void');
  const open=active.filter(i=>['pending','partial','overdue'].includes(i.status));
  const dueDate=open.filter(i=>invoiceRemaining(i)>0).sort((a,b)=>String(a.due_date).localeCompare(String(b.due_date)))[0]?.due_date;
  return {
    outstanding:open.reduce((sum,i)=>sum+invoiceRemaining(i),0),
    currentMonth:active.filter(i=>Number(i.period_month)===now.getMonth()+1 && Number(i.period_year)===now.getFullYear()).reduce((sum,i)=>sum+invoiceRemaining(i),0),
    paidThisYear:active.flatMap(i=>i.payments??[]).filter(p=>new Date(p.paid_at).getFullYear()===now.getFullYear()).reduce((sum,p)=>sum+Number(p.amount_paid??0),0),
    openCount:open.filter(i=>invoiceRemaining(i)>0).length,
    dueDate,
  };
}
