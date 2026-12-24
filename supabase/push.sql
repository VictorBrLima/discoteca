-- O agendamento do push (Fase 9, decisão 0038): de hora em hora, o pg_cron
-- chama a Edge Function conferir-lancamentos pelo pg_net. Rode no SQL Editor
-- do Supabase depois de comunidade.sql e de publicar a função, trocando
-- COLE_AQUI_O_SEGREDO pelo mesmo SEGREDO_DA_TAREFA guardado nos segredos das
-- Edge Functions. O segredo fica no Vault, nunca neste arquivo.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Guarda (ou troca) o segredo no Vault.
do $$
begin
  if exists (select 1 from vault.secrets where name = 'segredo_da_tarefa') then
    perform vault.update_secret(
      (select id from vault.secrets where name = 'segredo_da_tarefa'),
      'COLE_AQUI_O_SEGREDO'
    );
  else
    perform vault.create_secret('COLE_AQUI_O_SEGREDO', 'segredo_da_tarefa');
  end if;
end
$$;

-- Aos 40 minutos de cada hora (os números do site rodam aos 15).
select cron.unschedule('conferir-lancamentos')
where exists (select 1 from cron.job where jobname = 'conferir-lancamentos');

select cron.schedule(
  'conferir-lancamentos',
  '40 * * * *',
  $$
  select net.http_post(
    url := 'https://mcunloectjngcvmeykon.supabase.co/functions/v1/conferir-lancamentos',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-segredo', (
        select decrypted_secret from vault.decrypted_secrets
        where name = 'segredo_da_tarefa'
      )
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  );
  $$
);
