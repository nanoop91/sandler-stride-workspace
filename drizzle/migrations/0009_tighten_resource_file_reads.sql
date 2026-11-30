DROP POLICY IF EXISTS "read accessible resource objects" ON storage.objects;
CREATE POLICY "read accessible resource objects" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'resource-files' AND (
  (storage.foldername(name))[1] IN (SELECT id::text FROM public.managed_company_ids() AS m(id))
  OR (
    (storage.foldername(name))[1] = (SELECT public.user_company((SELECT auth.uid())))::text
    AND EXISTS (
      SELECT 1 FROM public.resource_files f JOIN public.resources r ON r.id = f.resource_id
      WHERE f.path = storage.objects.name
        AND r.company_id = (SELECT public.user_company((SELECT auth.uid())))
        AND r.status = 'published' AND r.visible_to_reps
    )
  )
));