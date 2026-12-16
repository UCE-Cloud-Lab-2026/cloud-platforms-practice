-- GPW-192: update test. QA first; PROD only after QA is checked.
update public.app_info set version = '1.0.1', updated_at = now() where id = 1;
