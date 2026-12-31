# Decisions

What was decided for the Kairi Lane store, why, and who settles the rest. Agreed with Abhishek on 2026-12-26 unless marked *(call)*, which is a default anyone may question. Page-level detail is in the [design brief](superpowers/specs/2026-12-26-kairi-lane-store-design.md).

## When in doubt
1. This file and the design brief win over a drawing, and a drawing wins over personal taste.
2. The CEO agent decides look, design, Figma match and anything not written here.
3. Code Reviewer decides whether code is safe to merge. Visual QA decides whether the page works.
4. If the CEO and a reviewer still disagree after the CEO has replied once, the task goes to Abhishek with both views and a recommendation.
5. When a decision changes, edit this file in the same pull request.

## Links
- Live: https://store.abhishekrana.dev
- Figma: https://www.figma.com/design/AImj4stFJeBMQpL4HrzJx3 (48 pages plus the three home page options; keep all three)
- Drawings as code: `design/build.mjs`, `design/screens.mjs`, `design/more.mjs`
- Same setup, already working: https://github.com/rana-abhishek/clinic-booking

## Purpose
| Decision | Why |
|---|---|
| A demo that wins D2C brand founders as clients | They should picture it as their own shop, run without a developer |
| One brand's store, not a marketplace | A marketplace adds seller logins and payouts one brand never uses. A real client gets a separate copy |
| Food: pickles, chutneys, spices, snacks | Rich to look at, with natural sizes, spice levels and gift boxes |
| Name: Kairi Lane (*kairi* is raw green mango) | "Martaban" was dropped because real pickle brands use it |

## Look
| Decision | Why |
|---|---|
| Direction B, "From the tree" | Picked from three home pages. A and C stay in Figma for reference |
| "Add to cart" on every product card | Asked for with the choice of B |
| Professional and classy, never AI-looking | It is a sales piece |
| Packs drawn for the brand, plus free-licence food photos | One consistent look with no image cost |
| Designed for phones and laptops | Drawn in both sizes |

## Shopping
| Decision | Why |
|---|---|
| Anyone can browse and see prices | No barrier before interest |
| Login needed at "Add to cart", in a panel on the same page | The item is added after login, so nothing is lost |
| Real accounts: email and password in the database. No codes, MFA or email check | It must really work, and stay simple |
| Search, filters, pack sizes, gift box, discount codes, free delivery bar, PIN code dates, ingredients and allergies | All chosen as useful to a food brand |
| Find an order by order number and phone, rate limited *(call)* | Helps shoppers who are logged out |
| Cancel until packed *(call)* | Matches how real stores work |
| Shoppers can delete their account *(call)* | Good privacy practice |

## Payment
| Decision | Why |
|---|---|
| Simulated only, with no provider's branding | No real money, no provider account |
| UPI, card, netbanking and cash on delivery, with success and failure | Shows the whole journey |
| A banner lists test values with "Fill in" buttons. Other values are rejected | Visitors never type real card details |
| Kept in one module | A real provider can replace it for a client |

## Admin
| Decision | Why |
|---|---|
| Editing is private and invite-only | It must not be open to everyone |
| A one-click view-only demo admin on the login pages shows sample orders only (2026-12-31, replaces "no link on the store") | Clients can see the owner's side; nobody can deface the store or see real shoppers |
| The founder (owner) creates admin emails and passwords | Asked for, instead of codes |
| Owner also adds and removes admins and resets passwords | One person stays in control |
| Admins manage products, photos, categories, codes and orders | Changes go live without a developer |
| Products can be drafted, published, hidden or deleted. A whole category can be hidden or removed | Asked for |
| Products in past orders are archived, not erased *(call)* | Order history stays correct |
| "Restore original store" is owner-only and also clears test orders and real shoppers, then brings back the sample shopper, fictional shoppers and sample orders, clean *(call)* | Keeps the demo tidy and the sample shopper usable |
| "Try as sample shopper": one shared, fictional, shopper-only account *(call)* | Clients can try the cart and checkout without signing up. It cannot be deleted, have its password changed or be linked to Google, and "Restore original store" brings it back. Its shared-account note on the login page is the agreed exception to AGENTS.md invariant 11 (top banner is the only demo wording) |
| Google sign-in beside email and password; Supabase Auth is used only for the Google step and the app keeps its own session *(call)* | No second login system to run, and the store's own cookie and session table stay as they are |
| The same verified Google email takes over an existing password account: its password is removed and other devices are signed out *(call)* | Store emails are never verified, so a stranger could have signed up with someone else's email. Cart, addresses and orders stay on the same account |
| Sample and seeded accounts cannot be linked to Google; Google sign-in is for shoppers only and admin login is unchanged *(call)* | A shared demo account must not be taken over, and admins keep their own separate login |
| Facebook sign-in left out *(call)* | Google covers the need |

## Setup
| Decision | Why |
|---|---|
| Next.js, Supabase (Mumbai), Vercel (Mumbai), GitHub Actions, Cloudflare DNS | Same as the clinic demo, at no monthly cost |
| Product photos in Vercel Blob *(call)* | Only the server needs a key, so the database stays closed to the browser |
| The app has its own limited database login *(call)* | A leak cannot reach the rest of the database |
| Previews on every pull request, automatic deploy on merge | Same flow as the clinic and portfolio |
| Search engines blocked | It is a demo |

## Who builds
App Builder builds, and UI Builder may help on separate files. Both are general agents. An agent made only for stores was rejected, because agents should be reusable for any app. Abhishek reviews in Figma while the build runs, and feedback becomes a new task.

## Left out
Reviews, wishlist, subscriptions, loyalty points, several languages, real payments, real messages, and shopper password reset (it needs email).

## Known limits
- Supabase's free plan allows two active projects and this is the second. It pauses after a week without activity.
- Vercel's free plan is for non-commercial use. Abhishek accepted this risk.
- The name had no food-brand match in one web search. That is not a trademark check.
