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
