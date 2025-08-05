-- Add seat_position column to table_assignments
ALTER TABLE public.table_assignments 
ADD COLUMN IF NOT EXISTS seat_position INTEGER;

-- Update existing assignments with sequential seat positions
WITH numbered_assignments AS (
  SELECT 
    id,
    ROW_NUMBER() OVER (PARTITION BY table_id ORDER BY created_at) as seat_num
  FROM public.table_assignments
  WHERE seat_position IS NULL
)
UPDATE public.table_assignments 
SET seat_position = numbered_assignments.seat_num
FROM numbered_assignments
WHERE public.table_assignments.id = numbered_assignments.id;

-- Make seat_position required for new assignments
ALTER TABLE public.table_assignments 
ALTER COLUMN seat_position SET NOT NULL;

-- Add unique constraint to prevent duplicate seat assignments
ALTER TABLE public.table_assignments 
ADD CONSTRAINT unique_table_seat UNIQUE (table_id, seat_position);
