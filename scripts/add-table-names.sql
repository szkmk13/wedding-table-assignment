-- Add custom_name column to tables
ALTER TABLE public.tables 
ADD COLUMN IF NOT EXISTS custom_name TEXT;

-- Add is_presidential column to mark presidential tables
ALTER TABLE public.tables 
ADD COLUMN IF NOT EXISTS is_presidential BOOLEAN DEFAULT FALSE;

-- Create a presidential table for each existing event
INSERT INTO public.tables (event_id, table_number, table_type, max_seats, custom_name, is_presidential)
SELECT 
  id as event_id,
  0 as table_number,
  'rectangular' as table_type,
  6 as max_seats,
  'Presidential Table' as custom_name,
  TRUE as is_presidential
FROM public.events
WHERE NOT EXISTS (
  SELECT 1 FROM public.tables 
  WHERE public.tables.event_id = public.events.id 
  AND public.tables.is_presidential = TRUE
);

-- Update RLS policies to handle presidential tables
DROP POLICY IF EXISTS "Authenticated users can view tables" ON public.tables;
CREATE POLICY "Authenticated users can view tables" ON public.tables
  FOR SELECT USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Admins can manage tables" ON public.tables;
CREATE POLICY "Admins can manage tables" ON public.tables
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = auth.uid() AND profiles.is_admin = TRUE
    )
  );
