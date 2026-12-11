-- PostgreSQL / Supabase pilot schema. Run in a NEW project only.
-- No payment data, no card details, no real money movement.
begin;
create table public.requests(
 id uuid primary key default gen_random_uuid(),
 buyer uuid not null default auth.uid() references auth.users(id),
 name text not null check(char_length(name) between 2 and 120),
 category text not null check(category in ('Ev yaşam','Beyaz eşya','Mobilya','Giyim','Spor','Diğer')),
 price bigint not null check(price between 100 and 1000000000),
 product_url text not null default '' check(char_length(product_url)<=1000 and (product_url='' or product_url ~ '^https://[A-Za-z0-9]')),
 status text not null default 'open' check(status in ('open','reserved','cancelled')),
 created_at timestamptz not null default now()
);
create table public.offers(
 id uuid primary key default gen_random_uuid(),
 request_id uuid not null references public.requests(id),
 seller uuid not null default auth.uid() references auth.users(id),
 source text not null check(char_length(source) between 2 and 120),
 discount int not null check(discount between 1 and 90),
 permission_declared boolean not null check(permission_declared),
 verified boolean not null default false,
 created_at timestamptz not null default now(),
 unique(request_id,seller)
);
create table public.reservations(
 id uuid primary key default gen_random_uuid(),
 request_id uuid not null unique references public.requests(id),
 offer_id uuid not null references public.offers(id),
 buyer uuid not null references auth.users(id),
 seller uuid not null references auth.users(id),
 total bigint not null, cost bigint not null, fee bigint not null, earn bigint not null,
 months int not null check(months in (1,3,6)),
 status text not null default 'pilot_reserved' check(status='pilot_reserved'),
 created_at timestamptz not null default now()
);
alter table public.requests enable row level security;
alter table public.offers enable row level security;
alter table public.reservations enable row level security;
revoke all on public.requests,public.offers,public.reservations from anon,authenticated;
grant select on public.requests,public.offers,public.reservations to authenticated;
grant insert(name,category,price,product_url) on public.requests to authenticated;
grant insert(request_id,source,discount,permission_declared) on public.offers to authenticated;
create policy request_read on public.requests for select to authenticated using(status='open' or buyer=auth.uid() or exists(select 1 from public.reservations z where z.request_id=requests.id and z.seller=auth.uid()));
create policy request_create on public.requests for insert to authenticated with check(buyer=auth.uid() and status='open');
create policy offer_read on public.offers for select to authenticated using(seller=auth.uid() or exists(select 1 from public.requests r where r.id=offers.request_id and r.buyer=auth.uid()));
create policy offer_create on public.offers for insert to authenticated with check(seller=auth.uid() and not verified and exists(select 1 from public.requests r where r.id=offers.request_id and r.status='open' and r.buyer<>auth.uid()));
create policy reservation_read on public.reservations for select to authenticated using(buyer=auth.uid() or seller=auth.uid());
-- Serialize offer creation with reservation to prevent offers on a closed request.
create function public.guard_offer() returns trigger
language plpgsql security definer set search_path='' as $
declare r public.requests%rowtype;
begin
 select * into r from public.requests where id=new.request_id for update;
 if not found or r.status<>'open' or r.buyer=new.seller then raise exception 'Request unavailable'; end if;
 return new;
end $;
revoke all on function public.guard_offer() from public,anon,authenticated;
create trigger guard_offer before insert on public.offers for each row execute function public.guard_offer();
create function public.cancel_request(p_request uuid) returns void
language plpgsql security definer set search_path='' as $
begin
 if auth.uid() is null then raise exception 'Not authorized'; end if;
 update public.requests set status='cancelled' where id=p_request and buyer=auth.uid() and status='open';
 if not found then raise exception 'Request unavailable'; end if;
end $;
revoke all on function public.cancel_request(uuid) from public,anon;
grant execute on function public.cancel_request(uuid) to authenticated;
create function public.reserve_pilot(p_offer uuid,p_months int) returns uuid
language plpgsql security definer set search_path='' as $$
declare o public.offers%rowtype; r public.requests%rowtype; s bigint; e bigint; f bigint; c bigint; z uuid;
begin
 if auth.uid() is null or p_months is null or p_months not in (1,3,6) then raise exception 'Invalid request'; end if;
 select * into o from public.offers where id=p_offer;
 if not found then raise exception 'Offer not found'; end if;
 select * into r from public.requests where id=o.request_id for update;
 if not found or r.buyer<>auth.uid() or r.status<>'open' or o.seller=r.buyer then raise exception 'Not allowed'; end if;
 -- Pilot only: unverified offer may be simulated but NEVER paid.
 s:=round(r.price::numeric*o.discount/100); e:=round(s::numeric*20/100); f:=round(s::numeric*10/100); c:=r.price-s;
 insert into public.reservations(request_id,offer_id,buyer,seller,total,cost,fee,earn,months)
 values(r.id,o.id,r.buyer,o.seller,c+e+f,c,f,e,p_months) returning id into z;
 update public.requests set status='reserved' where id=r.id;
 return z;
end $$;
revoke all on function public.reserve_pilot(uuid,int) from public,anon;
grant execute on function public.reserve_pilot(uuid,int) to authenticated;
commit;
