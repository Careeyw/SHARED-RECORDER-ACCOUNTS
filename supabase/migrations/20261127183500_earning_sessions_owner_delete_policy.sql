drop policy if exists "DollarTrack users can delete own sessions"
on public.earning_sessions;

create policy "DollarTrack users can delete own sessions"
on public.earning_sessions
for delete
to authenticated
using (created_by::text = (select auth.uid()::text));
