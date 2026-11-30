# Prior art: how wishlist apps keep the surprise

Research for issue #34 (child of the map #33). Compared against the V0 decisions in `GLOSSARY.md`: anyone with the Share link can view a Wishlist; every write needs sign-in; signed-in non-Owners see who made each Reservation; signed-out viewers see no reservation state; the Owner never sees any.

Method: vendor help centres only (first-party statements of intended behaviour), fetched 2026-11-30. Nothing here was tested against a live app, so these are documented behaviours, not verified ones. Where a page could not be fetched or says nothing, that is stated.

## What each product documents

| Product | Owner sees reservations? | Other viewers | Viewer without account | Reserved item edited or deleted |
| --- | --- | --- | --- | --- |
| Giftster | No, except lists of child accounts | See reserved or purchased state; names of who marked it sit behind a "reveal" | Can mark reserved or purchased on public lists, no account needed | Not documented |
| Elfster | No, not notified, cannot see who bought | See the item as bought | Help article requires login; the kids wishlist marketing page says no account needed (they conflict) | Delete is a plain trash action; no mention of purchases |
| Amazon Gift List | Per-list setting "Show what's been purchased"; off hides purchases from the Owner | Shoppers always see what has been purchased | Not covered | Edit covers quantity and guest message only; nothing about buyers |
| GoWish | No, no alert on reserve | Reserved wishes are visible | Not covered in what was fetched | "Reset reservations" exists and notifies reservers; deleting a reserved wish not documented |
| Wishpicks | Hidden by default; opt-in "Reveal reservations" behind a spoiler warning | See reservations | Link holders can reserve without an account; a no-account reserver who loses the browser cannot cancel | Deleting removes the reservation silently; archiving keeps it |
| cmintey/wishlist (open source) | No on public lists and registries; claim counts visible in a private group | See claims | A non-registered giver cannot be linked to a claim | Deleting an item makes the claim vanish with no notification |
| Babylist | Not covered | Reserved item shows "On Hold" for about 48 hours | Not covered | A held item that sells out or is removed does not return to the registry |

Wishlistr was named in the ticket; no help pages for it turned up, so it is not assessed.

## Findings by question

### Hiding Reservations from the Owner

Every product that was documented hides them by default, and the Owner gets no notification. Amazon is the outlier: hiding is a per-list toggle ("Show what's been purchased"), and the toggle name implies the default is visible to the Owner. Wishpicks goes furthest: with reservations hidden, "your list looks the same whether nothing is reserved or everything is", with no chips, faded photos or hints.

### Showing them to other viewers

Showing state to non-Owners is universal; the open question is whether to show who. Giftster hides names behind a "reveal" tap, a middle path between showing and hiding identity. V0 shows the name outright to signed-in non-Owners, which suits a family or friends group that wants to coordinate. Elfster and Amazon show only that the item is taken.

### Viewers without an account

Prior art splits. Giftster and Wishpicks let anyone with the link reserve with no account. Elfster's help requires login. V0 chooses the strict side: viewing is open, every write needs sign-in. Wishpicks documents the cost of the permissive side: an anonymous reserver who loses their browser cannot cancel, so the Owner has to be given a cancel power, which collides with "Owner sees none". V0's rule that only the reserver can cancel is coherent only because reserving needs an account.

### A reserved Wish being edited or deleted

Documentation is thin. The documented cases:

- Deleting silently drops the Reservation, and the reserver is not told (Wishpicks, cmintey/wishlist).
- Archiving keeps the Reservation (Wishpicks).
- Resetting all reservations notifies reservers (GoWish).
- Babylist drops a held item from the registry if it is removed during the hold.
- No source describes what happens to a Reservation when the Wish's title, link or price is edited. Nobody documents re-confirming with the reserver after a material edit.

## Known leaks and traps

1. **The Owner viewing their own Share link.** GoWish documents that an Owner who opens a shared link to their own list sees it "in the same way as everyone else" and therefore sees every reservation. This is the most direct leak in the prior art, and it is a documented behaviour, not a bug. V0 must key visibility on the viewer's identity (Owner or not), not on how they arrived. Because signed-out viewers see no state, an Owner who is signed in is covered; the risk is an implementation that decides by route or link.
2. **Notification and email channels.** Wishpicks notes that its in-app alert names only the wishlist, and that periodic summary emails may be sent depending on settings. Any message sent to an Owner is a leak vector. V0 has no notifications, so the rule is simply never to add one that touches reservation state.
3. **Owner-side visibility toggles.** Amazon's "Show what's been purchased" and Wishpicks's "Reveal reservations" give the Owner a way to spoil the surprise. Wishpicks guards it with a "Surprise Spoiler Alert" warning. V0 has no toggle, which matches the glossary ("never").
4. **Exceptions by account type.** Giftster shows status to the Owner for child accounts it manages. V0 has no managed accounts, so no such exception.
5. **Delete as an indirect signal.** A reserved Wish that disappears leaves the reserver with nothing. Silent deletion is the documented norm and loses a Reservation without anyone knowing.
6. **Reservations made outside the app.** Amazon notes a purchase made outside the list is not marked. Giftster's advice is to reserve first and buy anywhere. This is a product expectation, not a leak: V0 records intent, not a purchase.
7. **Unverified claim, not relied on.** A forum post claims appending `?reveal=purchased` to an Amazon list URL exposes purchases. It is unverified and from a secondary source, so it is recorded only as a reminder never to take visibility from a query parameter.

## Recommendations for V0

Copy:

- Hide by default, with no per-list or per-Owner toggle to reveal (Giftster, Elfster, GoWish; reject Amazon's and Wishpicks's toggles).
- Make the hidden state indistinguishable from "nothing reserved" in the Owner's response, as Wishpicks does. Do not render empty chips or placeholders. Enforce on the server: the Owner's API response must not carry the reservation fields, rather than the UI hiding them.
- Decide visibility from the viewer's identity, not the route, so the Owner opening their own Share link sees nothing (closes the GoWish leak).
- Require sign-in to reserve (Elfster). It removes the anonymous cancel problem and keeps "only the reserver can cancel" enforceable.
- Keep a Reservation single and visible as a status on the Wish, not by removing the Wish (Giftster, Wishpicks).

Avoid:

- Any notification, email or activity feed to the Owner that mentions a reservation (Wishpicks summary email).
- A "mark as received" shortcut that reads reservation state for the Owner.
- Silent loss of a Reservation when a Wish is deleted, if V0 wants reservers to be able to trust it. This is a decision for the follow-up ticket: prior art says silent, but nothing here shows silent is good.

Open questions to hand to the ticket that decides Wish edit and delete rules (#39 is blocked on this one):

- Does deleting a reserved Wish tell the reserver, or does the Wish stay as a tombstone for them?
- Does a material edit (link or price changed) keep, clear or flag the Reservation? No product documents this.
- Does the Owner learn from the deletion flow that a Wish was reserved? A confirmation dialog saying "this is reserved" would be a leak; the flow must be identical for reserved and unreserved Wishes.

## Sources

- Giftster, [Will the list owner see if I mark an item reserved or purchased?](https://help.giftster.com/article/72-will-list-maker-see-reserved-purchased). The page returned HTTP 403 to the fetcher; its content here comes from the search-result summary of that page, so treat the Giftster row as second-hand until re-checked.
- Giftster, [Shop For Others](https://help.giftster.com/article/73-how-to-shop-for-others) (also 403, not read).
- Elfster, [How do I mark that I bought an item on another Elfster Wishlist](https://help.elfster.com/en/articles/11517983-how-do-i-mark-that-i-bought-an-item-on-another-elfster-wishlist).
- Elfster, [How do I remove wishes from my Elfster Wishlist](https://help.elfster.com/en/articles/11518071-how-do-i-remove-wishes-from-my-elfster-wishlist).
- Elfster, [Kids' Gift Wishlist](https://www.elfster.com/kids-wishlist/) (marketing page, seen only in a search summary).
- Amazon, [Gift List: Keep it a Surprise](https://digprjsurvey.amazon.com/csad/help/node/G85CQ7LT2BVSPWWE), [Edit Items in Your Gift List](https://digprjsurvey.amazon.com/csad/help/node/G63KBED27GGTNYVN). These are served from an Amazon-owned host that is not the main help domain.
- GoWish, [Why can I see reservations on my own wishlist](https://support.gowish.com/en/articles/10001734-why-can-i-see-reservations-on-my-own-wishlist), [Can the person who created the wishlist see reservations themselves](https://support.gowish.com/en/articles/9527606-can-the-person-who-created-the-wishlist-see-reservations-themselves), [How do I reset reservations on my wishlist](https://support.gowish.com/en/articles/9497211-how-do-i-reset-reservations-on-my-wishlist).
- Wishpicks, [How does gift reservation work](https://docs.wishpicks.com/en/articles/16189859-how-does-gift-reservation-work), [How do I delete a wish](https://docs.wishpicks.com/en/articles/16189891-how-do-i-delete-a-wish), [Can I see if someone reserved my gift](https://docs.wishpicks.com/en/articles/16189861-can-i-see-if-someone-reserved-my-gift) (seen in a search summary only).
- cmintey/wishlist, [Discussion 330](https://github.com/cmintey/wishlist/discussions/330), a maintainer answer on deleting claimed items.
- Babylist, [What does it mean when a gift is on hold](https://help.babylist.com/hc/en-us/articles/4403881320731-What-does-it-mean-when-a-gift-is-on-hold) (seen in a search summary only).
