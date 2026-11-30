CREATE TABLE public.cookbooks (
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  state jsonb NOT NULL DEFAULT '{"metrics":[],"weeks":{}}'::jsonb,
  targets_updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (company_id, user_id)
);
CREATE INDEX cookbooks_user_id_idx ON public.cookbooks (user_id);
GRANT SELECT, INSERT, UPDATE ON public.cookbooks TO authenticated;
GRANT ALL ON public.cookbooks TO service_role;
ALTER TABLE public.cookbooks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own or managed cookbooks" ON public.cookbooks FOR SELECT TO authenticated
  USING ((user_id = (select auth.uid()) AND company_id IN (select public.accessible_company_ids()))
      OR company_id IN (select public.managed_company_ids()));
CREATE POLICY "reps create own cookbook" ON public.cookbooks FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()) AND company_id IN (select public.accessible_company_ids()));
CREATE POLICY "own or managed cookbook updates" ON public.cookbooks FOR UPDATE TO authenticated
  USING ((user_id = (select auth.uid()) AND company_id IN (select public.accessible_company_ids()))
      OR company_id IN (select public.managed_company_ids()))
  WITH CHECK ((user_id = (select auth.uid()) AND company_id IN (select public.accessible_company_ids()))
      OR company_id IN (select public.managed_company_ids()));
CREATE TRIGGER cookbooks_touch BEFORE UPDATE ON public.cookbooks FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();