-- Additive only, compatible with the code already live.
-- Gift box note, copied onto the same order_items row that carries gift_box_label, so it survives after the cart is cleared.
alter table order_items add column gift_box_note text check (gift_box_note is null or char_length(gift_box_note) <= 200);
-- Fresh token per checkout form; a repeat submit with the same token returns the first order.
alter table orders add column checkout_token uuid;
create unique index orders_checkout_token_key on orders (checkout_token) where checkout_token is not null;
-- Simulated payment reference only, such as SIM-UPI-7Q3K. Never card numbers, CVV, expiry or UPI IDs.
alter table orders add column payment_ref text check (payment_ref is null or char_length(payment_ref) <= 40);
