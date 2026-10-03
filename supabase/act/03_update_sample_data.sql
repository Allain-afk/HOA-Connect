
BEGIN;

-- 1. Update resident contact information
UPDATE public.residents
SET email = 'juan.updated@example.com',
    phone = '+639189876543'
WHERE id = 'a2000000-0000-4000-8000-000000000001'
  AND hoa_id = 'a1000000-0000-4000-8000-000000000001';

-- 2. Update invoice status
UPDATE public.invoices
SET status = 'partial'
WHERE id = 'a3000000-0000-4000-8000-000000000001'
  AND hoa_id = 'a1000000-0000-4000-8000-000000000001';

-- 3. Update maintenance request status and response
UPDATE public.maintenance_requests
SET status = 'in_progress',
    admin_response = 'A maintenance worker will inspect the pipe.',
    admin_response_at = now()
WHERE id = 'a7000000-0000-4000-8000-000000000001'
  AND hoa_id = 'a1000000-0000-4000-8000-000000000001';

COMMIT;

-- Verify the updated resident
SELECT owner_name, email, phone
FROM public.residents
WHERE id = 'a2000000-0000-4000-8000-000000000001';

-- Verify the updated invoice
SELECT period_label, total_due, status
FROM public.invoices
WHERE id = 'a3000000-0000-4000-8000-000000000001';

-- Verify the updated maintenance request
SELECT title, status, admin_response, admin_response_at
FROM public.maintenance_requests
WHERE id = 'a7000000-0000-4000-8000-000000000001';