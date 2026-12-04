-- TEX 3D: room-code multiplayer
-- Run this entire file in Supabase SQL Editor.
create table if not exists public.tex_rooms (
  id uuid primary key default gen_random_uuid(),
  room_code text not null unique check (room_code ~ '^[0-9]{6}$'),
  created_at timestamptz not null default now()
);
create table if not exists public.tex_room_players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.tex_rooms(id) on delete cascade,
  player_name text not null check (char_length(player_name) between 1 and 20),
  joined_at timestamptz not null default now()
);
create index if not exists tex_room_players_room_id_idx on public.tex_room_players(room_id);
alter table public.tex_rooms enable row level security;
alter table public.tex_room_players enable row level security;

create or replace function public.create_tex_room(p_player_name text default 'Player')
returns table(room_id uuid, room_code text, player_id uuid)
language plpgsql security definer set search_path=public
as $$
declare v_room public.tex_rooms; v_player public.tex_room_players; v_code text;
begin
  loop
    v_code := lpad((floor(random()*1000000))::int::text,6,'0');
    begin
      insert into public.tex_rooms(room_code) values(v_code) returning * into v_room;
      exit;
    exception when unique_violation then
      -- Retry only if the code collided.
    end;
  end loop;
  insert into public.tex_room_players(room_id,player_name)
  values(v_room.id,left(coalesce(nullif(trim(p_player_name),''),'Player'),20))
  returning * into v_player;
  return query select v_room.id,v_room.room_code,v_player.id;
end; $$;

create or replace function public.join_tex_room(p_room_code text,p_player_name text default 'Player')
returns table(room_id uuid, room_code text, player_id uuid)
language plpgsql security definer set search_path=public
as $$
declare v_room public.tex_rooms; v_player public.tex_room_players;
begin
  select * into v_room from public.tex_rooms r where r.room_code=trim(p_room_code) for update;
  if not found then raise exception 'Room code not found.'; end if;
  if (select count(*) from public.tex_room_players p where p.room_id=v_room.id)>=3 then
    raise exception 'This room is full (maximum 3 players).';
  end if;
  insert into public.tex_room_players(room_id,player_name)
  values(v_room.id,left(coalesce(nullif(trim(p_player_name),''),'Player'),20))
  returning * into v_player;
  return query select v_room.id,v_room.room_code,v_player.id;
end; $$;

create or replace function public.leave_tex_room(p_room_id uuid,p_player_id uuid)
returns boolean language plpgsql security definer set search_path=public
as $$
begin
  delete from public.tex_room_players where id=p_player_id and room_id=p_room_id;
  if not exists(select 1 from public.tex_room_players where room_id=p_room_id) then
    delete from public.tex_rooms where id=p_room_id;
  end if;
  return true;
end; $$;

revoke all on function public.create_tex_room(text) from public;
revoke all on function public.join_tex_room(text,text) from public;
revoke all on function public.leave_tex_room(uuid,uuid) from public;
grant execute on function public.create_tex_room(text) to anon, authenticated;
grant execute on function public.join_tex_room(text,text) to anon, authenticated;
grant execute on function public.leave_tex_room(uuid,uuid) to anon, authenticated;
