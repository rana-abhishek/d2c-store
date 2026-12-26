-- Additive only, compatible with the code already live.
alter table gift_boxes add column note text not null default '' check (char_length(note) <= 200);
alter table shoppers add column cart_discount_code text check (cart_discount_code is null or cart_discount_code = upper(cart_discount_code));
