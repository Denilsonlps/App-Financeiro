-- =====================================================================
-- Migração 002: transferências do acerto do casal.
-- Para quem já rodou o schema.sql antes desta versão. Rode uma vez no
-- SQL Editor do Supabase. (Projetos novos: o schema.sql já inclui isto.)
-- =====================================================================

create table acertos (
  lar_id      uuid not null references lares(id) on delete cascade,
  id          text not null,
  mes         mes not null,
  data        date not null,
  de          integrante not null,
  para        integrante not null,
  valor       bigint not null check (valor > 0),
  observacao  text,
  primary key (lar_id, id),
  check (de <> para)
);

alter table acertos enable row level security;
create policy "dados do próprio lar" on acertos for all to authenticated using (eh_membro(lar_id)) with check (eh_membro(lar_id));
grant select, insert, update, delete on acertos to authenticated;
alter publication supabase_realtime add table acertos;
