/*
# Add LITE/PREMIUM subscription control to schools

1. New columns
- `schools.subscription_plan`: the commercial plan for the establishment, restricted to `lite` or `premium`, defaulting to `lite`.

2. Security changes
- The subscription plan is not writable through the browser's direct table access.
- School owners keep access to their normal establishment fields.
- A server-owned helper function exposes whether the authenticated user has PREMIUM access for a school.

3. Important notes
- Existing establishments are automatically assigned the LITE plan.
- PREMIUM changes must be performed by a trusted administrative process, not by a client-side update.
- The helper checks both ownership and active school membership before returning the plan result.
*/

ALTER TABLE public.schools
  ADD COLUMN IF NOT EXISTS subscription_plan text NOT NULL DEFAULT 'lite';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'schools_subscription_plan_check'
      AND conrelid = 'public.schools'::regclass
  ) THEN
    ALTER TABLE public.schools
      ADD CONSTRAINT schools_subscription_plan_check
      CHECK (subscription_plan IN ('lite', 'premium'));
  END IF;
END $$;

REVOKE UPDATE ON public.schools FROM authenticated;
GRANT UPDATE (
  name, short_name, address, city, country, phone, email,
  primary_color, secondary_color, currency, logo_path, updated_at
) ON public.schools TO authenticated;

REVOKE INSERT ON public.schools FROM authenticated;
GRANT INSERT (
  name, short_name, address, city, country, phone, email,
  primary_color, secondary_color, currency
) ON public.schools TO authenticated;

CREATE OR REPLACE FUNCTION public.is_school_premium(p_school_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.schools s
    WHERE s.id = p_school_id
      AND s.subscription_plan = 'premium'
      AND (
        s.owner_id = auth.uid()
        OR EXISTS (
          SELECT 1
          FROM public.school_members m
          WHERE m.school_id = s.id
            AND m.user_id = auth.uid()
            AND m.status = 'active'
        )
      )
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_school_premium(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_school_premium(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.is_school_premium(uuid) TO authenticated;