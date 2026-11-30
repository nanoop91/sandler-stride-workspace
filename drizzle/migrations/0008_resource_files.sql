CREATE TABLE public.resource_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  resource_id uuid NOT NULL REFERENCES public.resources(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.companies(id),
  path text NOT NULL UNIQUE,
  name text NOT NULL,
  size bigint NOT NULL,
  mime text NOT NULL,
  version integer NOT NULL,
  uploaded_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (resource_id, version)
);
GRANT SELECT, INSERT ON public.resource_files TO authenticated;
GRANT ALL ON public.resource_files TO service_role;
ALTER TABLE public.resource_files ENABLE ROW LEVEL SECURITY;
CREATE INDEX resource_files_company_idx ON public.resource_files (company_id);

CREATE POLICY "accessible resource files" ON public.resource_files FOR SELECT TO authenticated
USING (company_id IN (SELECT public.managed_company_ids()) OR resource_id IN (SELECT id FROM public.resources));

CREATE POLICY "managers add resource files" ON public.resource_files FOR INSERT TO authenticated
WITH CHECK (
  company_id IN (SELECT public.managed_company_ids())
  AND uploaded_by = (SELECT auth.uid())
  AND split_part(path, '/', 1) = company_id::text
  AND EXISTS (SELECT 1 FROM public.resources r WHERE r.id = resource_id AND r.company_id = resource_files.company_id)
);

CREATE POLICY "managers upload resource objects" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'resource-files' AND (storage.foldername(name))[1] IN (SELECT id::text FROM public.managed_company_ids() AS m(id)));

CREATE POLICY "read accessible resource objects" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'resource-files' AND (
  (storage.foldername(name))[1] IN (SELECT id::text FROM public.managed_company_ids() AS m(id))
  OR name IN (SELECT path FROM public.resource_files)
));