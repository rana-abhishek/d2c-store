-- A shopper who signs in with Google has no password.
-- Safe with live code: it never writes null here. Admins stay password-only (not null).
alter table shoppers alter column password_hash drop not null;
