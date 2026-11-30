# Tillgång och koder

Så ger du någon tillgång till betalbanorna, till exempel testare. Allt
görs i Supabase (SQL Editor). Appen kan bara läsa och lösa in koder,
aldrig skapa dem.

## En gång: kör migrationen

Kör `supabase/migrations/20261110000000_access.sql` i SQL Editor. Den
går att köra igen utan att något försvinner. Kör sedan
`20261129000000_access_source.sql`, så att Mitt konto visar vilken kod
tillgången kommer från ("med koden PINK-2026").

## Gör dig själv till admin

En admin har tillgång till allt.

```sql
insert into admins (user_id)
select id from auth.users where email = 'din@adress.se';
```

## Skapa en kod till testare

```sql
-- 20 personer får tillgång till allt i 30 dagar. Koden går att lösa in
-- till och med 31 december.
insert into access_codes (code, days, max_uses, redeem_by, note)
values ('TESTA-2026', 30, 20, '2027-01-01', 'Testare hösten 2026');
```

- `code` skrivs med stora bokstäver. Eleven får skriva den hur som helst.
- `course_id` är `'*'` (allt) om du inte skriver något, annars kursens id
  (`'python'`, `'sql'` …).
- `days` null betyder att tillgången gäller för alltid.
- `max_uses` och `redeem_by` null betyder att det inte finns något tak.

Skicka länken `https://kodskolan.nu/konto?kod=TESTA-2026`.
Den som öppnar den möts av en välkomstruta, skapar konto och trycker på
Lös in koden. Koden väntar i webbläsaren medan kontot bekräftas via mejlet.

Ska gruppen också vara en klass i lärarvyn (t.ex. en träff), skapa
klassen på `/larare` och skriv koden under "Har gruppen en tillgångskod?".
Då blir länken `https://kodskolan.nu/konto?kod=TESTA-2026&klass=AB12CD`,
och eleverna löser in koden och går med i klassen på samma sida.

## Ge en person tillgång direkt, utan kod

```sql
insert into entitlements (user_id, course_id, valid_until, source, ref)
select id, '*', now() + interval '30 days', 'manual', 'Testare'
from auth.users where email = 'person@adress.se';
```

## Se vilka som löst in en kod

```sql
select r.code, u.email, r.redeemed_at
from code_redemptions r join auth.users u on u.id = r.user_id
order by r.redeemed_at desc;
```

## Stäng en kod eller ta bort någons tillgång

```sql
update access_codes set redeem_by = now() where code = 'TESTA-2026';
update entitlements set valid_until = now() where ref = 'TESTA-2026';
```

## Slå på låsningen

Låsningen är av tills `VITE_PAYWALL` är `on`. Lokalt: lägg till
`VITE_PAYWALL=on` i `.env.local`. På sajten: en variabel `VITE_PAYWALL`
med värdet `on` i GitHub (Settings → Secrets and variables → Actions →
Variables), och sedan en push. Utan den är allt öppet som förut.

Hur många banor som är gratis står i `FREE_TRACKS` i
`src/core/lib/access.js` (2), och en kurs kan ändra det med `freeTracks`
i sin `meta.js`.

### Skydda innehållet

Med låsningen på skalar bygget bort betalbanornas övningar och projekt
(`scripts/content.mjs`): i JavaScript-filerna finns bara titel, bana och
xp. Resten ligger krypterat i `content/<kurs>-<hash>.bin`, och nyckeln
lämnas bara ut av databasen (`content_key`) till den som har tillgång.
Det kräver en hemlighet som både GitHub och databasen känner till. Gör
så här en gång, innan `VITE_PAYWALL` sätts till `on`:

1. Kör migrationen `20261114030000_content_key.sql` i Supabase.
2. Skapa en hemlighet i terminalen: `openssl rand -hex 32`. Den visas
   bara där – klistra inte in den någon annanstans än i steg 3 och 4.
3. GitHub → Settings → Secrets and variables → Actions → **Secrets** →
   New repository secret: namnet `CONTENT_KEY` och hemligheten som värde.
4. Supabase → SQL Editor:
   `insert into public.content_secret (secret) values (decode('HEMLIGHETEN', 'hex'));`
5. Sätt variabeln `VITE_PAYWALL` till `on` och pusha.

Med `VITE_PAYWALL=on` men utan `CONTENT_KEY` stoppar bygget på GitHub, så
att inget publiceras oskyddat av misstag. Lokalt blir det bara en varning
(och allt innehåll följer med). Byts hemligheten måste den bytas på båda
ställena (`update public.content_secret set secret = decode('…', 'hex')`).

## Felrapporter från övningarna

Knappen 🐞 Något fel i övningen? sparar i `lesson_feedback` (migrationen
`20261113000000_feedback.sql`). Läs dem i SQL Editor:

```sql
select created_at, course_id, lesson_id, kind, message, code
from lesson_feedback
order by created_at desc;
```
