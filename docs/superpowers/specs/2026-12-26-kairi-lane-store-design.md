# Kairi Lane store: design brief

Status: scope agreed 2026-12-26. Direction B, "From the tree", chosen 2026-12-26, with "Add to cart" on every product card. The Paperclip agents build it. The owner reviews the full page set in Figma while the build starts, and any feedback becomes a follow-up change. Who decides what, and why each choice was made, is in [decisions](../../decisions.md).

"Agreed" items were decided by the owner. Items marked *(call)* are the builder's defaults and can be changed.

## Why
A client-ready demo for founders of direct-to-consumer brands. A founder should be able to picture it as their own shop, and see that their team can run it without a developer.

## Agreed
- One fictional brand's store, not a marketplace. A real client would get a separate copy.
- Brand: Kairi Lane (*kairi* is raw green mango). Categories: pickles, chutneys, spices, snacks.
- Classy, professional look. Figma first: three home page directions, then all key phone and laptop screens of the chosen one, then code.
- Pictures: packs and labels designed for the brand, plus free-licence photos of real food. An AI-generated hero image only if stock falls short, shown in Figma first.
- Same stack as the clinic demo: Next.js 16, React 19, TypeScript, Tailwind CSS 4, Supabase Postgres, Vitest, GitHub Actions, Vercel.

### Shopping
- Browsing, prices and product details are open to everyone.
- "Add to cart" needs a login. A panel opens on the same page, and the item is added after login.
- Real shopper accounts: email and password in the database. No OTP, MFA or email verification.
- Search, with filters for category, spice level and price.
- Pack sizes, each with its own price and stock.
- Build your own gift box.
- Discount codes and a free delivery progress bar.
- PIN code check with an estimated delivery date.
- Ingredients, shelf life and allergy details per product.
- Cart, saved addresses, order history and order tracking.

### Payment
- Simulated only: UPI, card, netbanking and cash on delivery, with success and failure paths.
- A banner lists the test values, with tap to fill. Any other value is rejected, and card details are never stored.
- Own design, no real provider's branding. Payment sits in one module so a provider can replace it.

### Admin
- Private and invite-only. The store has no link to it.
- Email and password login, created by the founder. Admin accounts are separate from shopper accounts.
- Owner: everything, plus add and remove admins and reset their passwords. Admin: products, categories, discount codes and orders only.
- Products: image upload, price, stock, description and sizes; draft, publish, hide and delete.
- Hide or remove a whole category. Changes show on the live store without a deploy.

## Builder's calls
- Address `store.abhishekrana.dev`; repo `d2c-store` *(call)*.
- India only: rupees, GST-inclusive prices, English *(call)*.
- Own Supabase project in Mumbai, separate from the clinic's *(call)*.
- One top banner is the only demo wording. It also asks people not to enter real details or a reused password. Search engines are blocked *(call)*.
- Admin also has order status, discount codes, a small sales overview and an owner-only "Restore original store" button *(call)*.
- Products in past orders are archived, not erased, so order history stays correct *(call)*.
- Shoppers can delete their account *(call)*.

## Pages
Numbered as in the Figma file. The drawings are generated from `design/build.mjs`, `design/screens.mjs` and `design/more.mjs`.
- Shop (1 to 9): home, shop, product, log in to add, gift box, cart, checkout, payment declined, track order.
- Admin (10 to 17): log in, overview, orders, products, edit product, categories, discount codes, team.
- Accounts and checkout (18 to 30): log in, wrong password, create account, account, category, nothing found, empty cart, card payment, payment in progress, order placed, find an order, phone menu, phone filters.
- Information (31 to 40): our kitchen, ingredients, delivery, returns, storage guide, contact, privacy, terms, page not found, error page.
- Admin details (41 to 48): one order, add product, add category, turn off a category, add a discount code, reset a password, remove a person, settings.

Not drawn, follow the nearest page: edit address, change shopper password, delete account, netbanking and cash on delivery panels, edit category, edit discount code, and phone versions of the admin pages drawn only for laptop. On phones, the admin order page must also show each item's size and quantity.

New in these drawings *(call)*: orders can be found without logging in by order number plus phone number, rate limited; shoppers can cancel until an order is packed; "Restore original store" also clears test orders and shopper accounts.

## Security
- Only server code touches the database. Row level security on, no policies, as in the clinic demo.
- Passwords hashed with a salted slow hash; login attempts rate limited.
- Sessions are checked against the database, so removing an admin takes effect at once. Every admin page and action checks the role on the server. The last owner cannot be removed.
- The first owner is created by a script, never by a page.
- Uploads: admins only, checked by file content, image types only, size limited, no SVG.
- Prices, discounts, stock and totals are worked out on the server. Placing an order reduces stock in one transaction, so the last jar cannot be sold twice.
- Analytics never receives names, emails, phones or addresses.

## Left out
Customer reviews, wishlist, subscriptions, loyalty points, several languages, real payments, real messages, and shopper password reset (it needs email).

## Known limits
- Supabase's free plan allows two active projects; this store uses the second. Free projects pause after a week without activity, so a scheduled check is needed.
- Vercel's free plan is for non-commercial use. The owner accepted this risk for the clinic demo.
- The name had no food-brand match in one web search on 2026-12-26. That is not a trademark check.

## Approaches considered
- One brand's store (chosen): matches what a founder needs.
- Marketplace: adds seller logins, payouts and commission that a single brand never uses.
- Store-building platform: far larger, and harder for a founder to picture as their own shop.
