-- Migration: add unique constraint on (address, zip) for import upsert deduplication
-- Run this once against your Supabase database if the leads table already exists.
-- Safe to run: uses IF NOT EXISTS pattern via DO block.

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'leads_address_zip_unique'
      and conrelid = 'leads'::regclass
  ) then
    alter table leads
      add constraint leads_address_zip_unique unique (address, zip);
  end if;
end;
$$;
