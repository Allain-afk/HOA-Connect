
BEGIN;

-- 1. Create the parent HOA record
INSERT INTO public.hoa (id, name, address)
VALUES (
    'a1000000-0000-4000-8000-000000000001',
    'Sample Garden HOA',
    'Cebu City, Philippines'
);

-- 2. Create a resident
INSERT INTO public.residents (
    id, hoa_id, unit_number, owner_name,
    email, phone, monthly_dues, status
)
VALUES (
    'a2000000-0000-4000-8000-000000000001',
    'a1000000-0000-4000-8000-000000000001',
    'A-101',
    'Juan Dela Cruz',
    'juan.sample@example.com',
    '+639171234567',
    500.00,
    'active'
);

-- 3. Create an invoice
INSERT INTO public.invoices (
    id, hoa_id, resident_id, period_label,
    period_month, period_year, amount_due,
    penalty_amount, status, due_date
)
VALUES (
    'a3000000-0000-4000-8000-000000000001',
    'a1000000-0000-4000-8000-000000000001',
    'a2000000-0000-4000-8000-000000000001',
    'October 2026',
    10,
    2026,
    500.00,
    0.00,
    'pending',
    '2026-10-28'
);

-- 4. Create a payment
INSERT INTO public.payments (
    id, hoa_id, invoice_id, resident_id,
    amount_paid, payment_method, reference_no,
    recorded_by, notes
)
VALUES (
    'a4000000-0000-4000-8000-000000000001',
    'a1000000-0000-4000-8000-000000000001',
    'a3000000-0000-4000-8000-000000000001',
    'a2000000-0000-4000-8000-000000000001',
    200.00,
    'gcash',
    'SAMPLE-GCASH-001',
    'admin',
    'Sample partial payment'
);

-- 5. Create a visitor pass
INSERT INTO public.visitor_passes (
    id, hoa_id, label, unit_number, resident_id,
    valid_from, valid_until, max_uses, status
)
VALUES (
    'a5000000-0000-4000-8000-000000000001',
    'a1000000-0000-4000-8000-000000000001',
    'Sample Guest Pass',
    'A-101',
    'a2000000-0000-4000-8000-000000000001',
    now(),
    now() + interval '7 days',
    5,
    'active'
);

-- 6. Link the HOA to the visitor pass
UPDATE public.hoa
SET gate_pass_id =
    'a5000000-0000-4000-8000-000000000001'
WHERE id = 'a1000000-0000-4000-8000-000000000001';

-- 7. Create a visitor log
INSERT INTO public.visitor_logs (
    id, hoa_id, pass_id, visitor_name,
    purpose, unit_number, vehicle_plate,
    pass_status_at_entry, recorded_via
)
VALUES (
    'a6000000-0000-4000-8000-000000000001',
    'a1000000-0000-4000-8000-000000000001',
    'a5000000-0000-4000-8000-000000000001',
    'Pedro Santos',
    'guest',
    'A-101',
    'ABC-1234',
    'valid',
    'qr-self-checkin'
);

-- 8. Create a maintenance request
INSERT INTO public.maintenance_requests (
    id, hoa_id, resident_id, title, details, status
)
VALUES (
    'a7000000-0000-4000-8000-000000000001',
    'a1000000-0000-4000-8000-000000000001',
    'a2000000-0000-4000-8000-000000000001',
    'Leaking Water Pipe',
    'Water is leaking near the kitchen sink.',
    'open'
);

-- 9. Create a community event
INSERT INTO public.community_events (
    id, hoa_id, title, description, location,
    event_start, event_end, kind, status
)
VALUES (
    'a8000000-0000-4000-8000-000000000001',
    'a1000000-0000-4000-8000-000000000001',
    'Community Meeting',
    'Monthly homeowners association meeting.',
    'Community Hall',
    now() + interval '2 days',
    now() + interval '2 days 2 hours',
    'event',
    'active'
);

-- 10. Create a notification
INSERT INTO public.notifications (
    id, hoa_id, resident_id, invoice_id,
    type, title, message, amount_due, due_date
)
VALUES (
    'a9000000-0000-4000-8000-000000000001',
    'a1000000-0000-4000-8000-000000000001',
    'a2000000-0000-4000-8000-000000000001',
    'a3000000-0000-4000-8000-000000000001',
    'balance_due',
    'October HOA Dues',
    'Your October 2026 HOA dues are pending.',
    500.00,
    '2026-10-28'
);

-- 11. Create an audit log entry
INSERT INTO public.audit_log (
    hoa_id, action, entity_type, entity_id, actor, metadata
)
VALUES (
    'a1000000-0000-4000-8000-000000000001',
    'CREATE',
    'resident',
    'a2000000-0000-4000-8000-000000000001',
    'sample-admin',
    '{"source":"CRUD demonstration"}'::jsonb
);

COMMIT;