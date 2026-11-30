# Glossary

## User

A person with credentials who can sign in. Identified by their email address, which is unique among Users regardless of letter case, and shown by their display name, which need not be unique. Someone who views a shared wishlist without signing in is not a User.

_Avoid_: account, member, customer, subject

## Session

The period during which a signed-in User is recognised on a device, from sign-in until sign-out, expiry or revocation.

## Sign-up

Creating a new User with an email, a display name and a password. Open to anyone. A successful Sign-up also signs the User in.

_Avoid_: registration, register

## Sign-in

Starting a Session by proving who you are with your email and password. Emails are compared without regard to letter case.

_Avoid_: login, log in

## Sign-out

Ending the Session on the current device only. Sessions on the User's other devices stay active.

_Avoid_: logout, log out

## Admin

The Role of a User who may manage other Users, for instance by listing them. An Admin can do everything any other User can. Being an Admin grants nothing on another User's wishlists: who may see or change a wishlist depends on its owner and who it is shared with. Sign-up never makes an Admin.

_Avoid_: administrator, superuser

## Permission

The right to perform one kind of action on one kind of thing, such as listing Users. Every User holds the default Permissions; a Role adds more. A Permission is about a kind of action, never one particular thing: holding the Permission to change wishlists still lets a User change only the wishlists they own or that are shared with them.

_Avoid_: right, privilege, scope, grant

## Role

A named set of Permissions a User holds on top of the default ones. A User has at most one Role; a User without one holds only the default Permissions. Admin is the only Role.

_Avoid_: group, profile, "user" as a Role

## Wishlist

A named list of Wishes that one User owns. A User can own several Wishlists.

## Owner

The User who owns a Wishlist. The Owner never sees whether a Wish on their Wishlist is reserved, or by whom.

## Wish

One thing on a Wishlist that its Owner would like to receive: a title, and optionally a link, a price and a note. The note is the Owner's own words about the Wish; viewers cannot write one.

_Avoid_: item, gift, product

## Reservation

A User's claim that they will give a particular Wish. A Wish has at most one Reservation. Only the User who made it can cancel it. It may carry one comment from the User who made it, such as who is sharing the cost. The Owner's Friends see each Reservation, its comment and who made it; the Owner never does.

_Avoid_: booking, claim, purchase

## Friend

A User with whom another User shares a two-way Friendship: each sees the other's Wishlists. Either of them can end it, which cancels the Reservations each made on the other's Wishlists. Only Friends of an Owner see that Owner's Wishlists.

_Avoid_: contact, follower, connection

## Invite link

A User's personal, unguessable address that makes whoever accepts it their Friend. It can be sent to many people and used by all of them; when its User regenerates it, the previous one stops working and existing Friendships stay.

_Avoid_: share link, referral link

## Archive

What the Owner does to a Wish they received, already have, or no longer want, giving one of those three as the reason: it leaves the Wishlist for the Owner's history, keeps its Reservation, and can be restored. Friends no longer see it; the User who reserved it sees it with the reason. Unlike deleting a Wish, which the Owner never sees again and which leaves the User who reserved it only a notice that the Owner removed it.

_Avoid_: soft delete, hide
