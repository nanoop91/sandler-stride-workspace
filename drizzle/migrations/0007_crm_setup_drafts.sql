CREATE TABLE public.crm_setup_drafts (
 company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
 provider text NOT NULL CHECK (provider IN ('highlevel', 'hubspot')),
 account_id text NOT NULL DEFAULT '',
 pipeline_id text NOT NULL DEFAULT '',
 stage_mapping jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(stage_mapping) = 'array'),
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (company_id, provider)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.crm_setup_drafts TO authenticated;
GRANT ALL ON public.crm_setup_drafts TO service_role;
ALTER TABLE public.crm_setup_drafts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "managers read CRM drafts" ON public.crm_setup_drafts FOR SELECT TO authenticated USING (company_id IN (SELECT public.managed_company_ids()));
CREATE POLICY "managers create CRM drafts" ON public.crm_setup_drafts FOR INSERT TO authenticated WITH CHECK (company_id IN (SELECT public.managed_company_ids()));
CREATE POLICY "managers edit CRM drafts" ON public.crm_setup_drafts FOR UPDATE TO authenticated USING (company_id IN (SELECT public.managed_company_ids())) WITH CHECK (company_id IN (SELECT public.managed_company_ids()));
CREATE POLICY "managers delete CRM drafts" ON public.crm_setup_drafts FOR DELETE TO authenticated USING (company_id IN (SELECT public.managed_company_ids()));