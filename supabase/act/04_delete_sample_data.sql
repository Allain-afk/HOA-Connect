
BEGIN;

-- Delete the specific sample maintenance request
DELETE FROM public.maintenance_requests
WHERE id = 'a7000000-0000-4000-8000-000000000001'
  AND hoa_id = 'a1000000-0000-4000-8000-000000000001';

COMMIT;

-- Verify that the record has been deleted
SELECT id, title, status
FROM public.maintenance_requests
WHERE id = 'a7000000-0000-4000-8000-000000000001';