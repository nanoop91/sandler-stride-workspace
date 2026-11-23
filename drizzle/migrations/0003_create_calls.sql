CREATE TABLE public.calls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id),
  client_id text NOT NULL,
  rep_id uuid NOT NULL DEFAULT auth.uid(),
  call jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX calls_company_client_idx ON public.calls(company_id, client_id, created_at);
GRANT SELECT, INSERT ON public.calls TO authenticated;
GRANT ALL ON public.calls TO service_role;
ALTER TABLE public.calls ENABLE ROW LEVEL SECURITY;
CREATE POLICY "reps read own calls" ON public.calls FOR SELECT TO authenticated
  USING (company_id = public.user_company(auth.uid()) AND rep_id = auth.uid());
CREATE POLICY "managers read company calls" ON public.calls FOR SELECT TO authenticated
  USING (company_id = public.user_company(auth.uid()) AND public.has_role(auth.uid(), 'manager'));
CREATE POLICY "members insert own calls" ON public.calls FOR INSERT TO authenticated
  WITH CHECK (company_id = public.user_company(auth.uid()) AND rep_id = auth.uid());