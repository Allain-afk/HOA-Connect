
-- 1. Select active residents
SELECT id, owner_name, unit_number, email, monthly_dues
FROM public.residents
WHERE hoa_id = 'a1000000-0000-4000-8000-000000000001'
  AND status = 'active';

-- 2. Select pending invoices
SELECT id, period_label, amount_due, penalty_amount,
       total_due, status, due_date
FROM public.invoices
WHERE hoa_id = 'a1000000-0000-4000-8000-000000000001'
  AND status = 'pending';

-- 3. Select GCash payments
SELECT id, amount_paid, payment_method, reference_no, paid_at
FROM public.payments
WHERE payment_method = 'gcash';

-- 4. Select active visitor passes
SELECT id, label, unit_number, valid_from, valid_until
FROM public.visitor_passes
WHERE hoa_id = 'a1000000-0000-4000-8000-000000000001'
  AND status = 'active';

-- 5. Relational join: HOA, resident, invoice, and payment
SELECT
    h.name AS hoa_name,
    r.owner_name AS resident_name,
    r.unit_number,
    i.period_label,
    i.amount_due,
    i.penalty_amount,
    i.total_due,
    i.status AS invoice_status,
    p.amount_paid,
    p.payment_method,
    p.reference_no,
    p.paid_at
FROM public.invoices AS i
INNER JOIN public.hoa AS h
    ON h.id = i.hoa_id
INNER JOIN public.residents AS r
    ON r.id = i.resident_id
LEFT JOIN public.payments AS p
    ON p.invoice_id = i.id
WHERE i.hoa_id = 'a1000000-0000-4000-8000-000000000001'
ORDER BY i.period_year DESC, i.period_month DESC, p.paid_at;