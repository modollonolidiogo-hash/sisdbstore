create policy "Users upload app media to own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'app-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users read own app media" on storage.objects for select to authenticated
  using (bucket_id = 'app-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users delete own app media" on storage.objects for delete to authenticated
  using (bucket_id = 'app-media' and (storage.foldername(name))[1] = auth.uid()::text);