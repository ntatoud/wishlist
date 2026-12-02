# Mentions légales and privacy policy for Zenvie

Research for issue #210 (map #208). Not legal advice; a reading of primary sources as of 2026-12-02. Items marked **Publisher supplies** cannot be found in the repo.

## Short answer

- A non-professional individual publishing a free, ad-free app may stay anonymous: the Mentions légales then show only the host's name, address and phone, provided the publisher has given their own identity to the host. Zenvie must stay non-professional (no revenue, no ads, no paid tier) for this to hold.
- The identification duty is no longer in LCEN art. 6 III (that paragraph is now about internet access providers). Légifrance's consolidated law 2004-575 puts it in **art. 1-1 I and II**, with the penalty in **art. 1-2**: one year in prison and 75 000 EUR for failing to comply.
- The privacy policy must give every item of **GDPR art. 13(1) and (2)** when data is collected (at sign-up).
- Session cookies are exempt from consent (CNIL), so no consent banner is needed while Zenvie sets only authentication and preference trackers. The CNIL recommends naming them in the privacy policy.
- Feedback filed as public GitHub issues is a separate disclosure: say so before submission, and say GitHub is an independent controller.

## Mentions légales

Source: law 2004-575, art. 1-1 and 1-2 (Légifrance, `legifrance.gouv.fr/loda/id/JORFTEXT000000801164`).

### Checklist of sections

1. **Publisher identity (art. 1-1 I.1).** Individual: surname, first names, home address, phone. Registration number only if registered in a trade register (not the case here).
2. **Publication director (I.3).** Name of the director of publication.
3. **Host (I.4).** Name or company name, address and phone of the host.
4. **Storage provider (I.5), where applicable.** Identity of whoever stores data processed directly for the service: here the database host (Neon).
5. **Anonymity route (art. 1-1 II).** A non-professional publisher may show only the host's details (item 3), on condition that the publisher gave the host their identification data. The host can then be compelled to disclose them.

### Can the publisher stay anonymous?

Yes, if non-professional. Show Netlify's details only; the Netlify account must hold the publisher's real name, address and phone (it does by account creation, but the publisher must check). If Zenvie ever earns money, items 1 and 2 become mandatory publicly.

Caveat to resolve with the publisher: whether to also name Neon as a storage provider (I.5) under the anonymous route. The summary of II that was read says only the host (I.4) is shown; naming Neon too is harmless, and GDPR art. 13 requires naming it as a recipient anyway.

### Host details to show

| Role | Entity | Address | Source |
| --- | --- | --- | --- |
| Host of the app | Netlify, Inc. | 101 2nd Street, San Francisco, CA 94105, United States | `netlify.com/privacy`, `netlify.com/legal/terms-of-use` (notices: Attn Netlify Legal dept., ZIP 94105-2239) |
| Database | Databricks, Inc. (parent of Neon, LLC, which bills for it) | 1 Sansome St., Suite 2900, San Francisco, CA 94104, United States; phone 1-866-330-0121 | `neon.com/dpa`, `databricks.com/legal/databricks-subprocessors` |

Gaps: no Netlify phone number was found on the pages read (the law asks for a phone). Check `netlify.com/legal` or the signed DPA before shipping, or use their support contact if no phone exists. Neon's own entity address is not stated on its DPA page; the Databricks address above comes from the Databricks subprocessor page.

### Facts the publisher supplies (Mentions légales)

- Name of the director of publication (the publisher themselves, usually).
- A contact email (not legally mandatory for the anonymous route, but needed for rights requests and takedown notices; a GitHub-issue-only contact is a weaker choice).
- Confirmation that Netlify holds their real identity data.
- Their full identity and address, only if they give up anonymity.

Also good practice, not required by art. 1-1: hosting of the repository (GitHub), the licence (`LICENSE.md`), an intellectual property notice, and how to report unlawful content.

## Privacy policy

Source: GDPR (Regulation 2016/679) art. 13, text read at `gdpr-info.eu/art-13-gdpr/`.

### Checklist of sections

| Art. 13 item | Section | Content for Zenvie |
| --- | --- | --- |
| 1(a) | Controller | Publisher name and contact (see the anonymity note below) |
| 1(b) | DPO | State none is appointed (not required at this scale) |
| 1(c) | Purposes and legal basis | Account and sign-in (contract, art. 6(1)(b)); share Wishlists with Friends (contract); feedback (consent, art. 6(1)(a), given by submitting); security and abuse prevention (legitimate interest, art. 6(1)(f)) |
| 1(d) | Legitimate interests | Name the one above, if relied on |
| 1(e) | Recipients | Netlify (hosting), Neon/Databricks (database, AWS beneath), GitHub (feedback), other Users as in-app visibility rules allow |
| 1(f) | Transfers outside the EEA | Netlify, Inc., Databricks and GitHub are US companies. Netlify cites SCCs (Decision 2021/914) and EU-US DPF certification; GitHub cites SCCs and DPF. Neon region: Frankfurt and London are offered (`neon.com/docs/introduction/regions`), so say which one the project uses |
| 2(a) | Retention | Account data until the User deletes themselves (Friendships end, Wishlists deleted, Handle freed, Sessions end: see `GLOSSARY.md` User); Sessions until expiry or sign-out; feedback issues indefinitely (public) |
| 2(b) | Rights | Access, rectification, erasure, restriction, objection, portability; how to exercise them (in-app deletion exists; plus an email) |
| 2(c) | Withdrawal of consent | For feedback, only before submission |
| 2(d) | Complaint | CNIL (`cnil.fr/plaintes`) |
| 2(e) | Statutory or contractual requirement | Email, display name, Handle and password are needed to create an account |
| 2(f) | Automated decisions | None |
| (CNIL advice) | Cookies and similar | Name the session cookie and any preference storage as strictly necessary |
| (feedback) | Public GitHub issues | See below |

### Data Zenvie stores (from `GLOSSARY.md`, ADR 0005 and 0007)

Email, display name, Handle, password (hashed; verify in `apps/server`), Wishlists and their Wishes, Friendships, Sessions (device-level). Hosting: Netlify for the app, Neon for Postgres. Deploy Previews use a seeded copy, not production rows (ADR 0006).

### Feedback as public GitHub issues

`ntatoud/zenvie` is public, so a feedback issue is readable and indexable by anyone and persists in edit history even when deleted. Required handling:

- Tell the User before submission that the text becomes public, and that they should not include personal data.
- Do not file the User's email, Handle or display name automatically unless the User sees and agrees. Prefer filing from a bot account with no User identity.
- GitHub, Inc. and GitHub B.V. are controllers of what lands on GitHub under their own privacy statement (`docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement`); Zenvie's policy should say so and link it.
- Erasure: the publisher can delete or edit the issue on request; they cannot recall copies.

### Cookies and consent

Source: CNIL, "Cookies et autres traceurs: que dit la loi" (`cnil.fr/fr/cookies-et-autres-traceurs/regles/cookies/que-dit-la-loi`) and its guidelines FAQ.

- Exempt from consent: authentication trackers, their security, the stored cookie choice, and intrinsic interface preferences such as language.
- The exemption holds only if the tracker serves the exempt purpose alone (no analytics or ads on the same cookie).
- Art. 82 of the Loi Informatique et Libertés does not require informing about exempt trackers, but the CNIL recommends naming them in the privacy policy.
- Therefore: no banner or consent manager (tarteaucitron, Orejime, Klaro) is needed. A short section in the privacy policy suffices. Adding analytics, ads or third-party embeds would reopen this (audience measurement is exempt only under conditions).

### Facts the publisher supplies (privacy policy)

- Controller name and a contact email. Under the anonymous Mentions route, the privacy policy still has to name the controller and give a contact (art. 13(1)(a)). This is the one point where anonymity and GDPR pull apart: what to publish as controller identity (a pseudonym with an email alias, or a name and postal address) is an open decision for the publisher, ideally checked with the CNIL or a lawyer.
- Neon region actually used (Neon console).
- Retention for Sessions (the expiry in the auth config) and for backups (Neon point-in-time restore window).
- Whether any logs, analytics or error tracking exist beyond the repo (Netlify logs hold IP addresses).
- Date of last update, and French and English versions (localized like the rest of the app).

## Sources

- Law 2004-575, art. 1-1, 1-2, 6: https://www.legifrance.gouv.fr/loda/id/JORFTEXT000000801164
- GDPR art. 13: https://gdpr-info.eu/art-13-gdpr/ (official text: https://eur-lex.europa.eu/eli/reg/2016/679/oj)
- CNIL cookies law: https://www.cnil.fr/fr/cookies-et-autres-traceurs/regles/cookies/que-dit-la-loi ; guidelines FAQ https://cnil.fr/fr/cookies-et-autres-traceurs/regles/cookies/FAQ
- Netlify: https://www.netlify.com/privacy/ , https://www.netlify.com/legal/terms-of-use/ , DPA https://www.netlify.com/pdf/netlify-dpa.pdf , subprocessors https://trust.netlify.com/
- Neon: https://neon.com/dpa , https://www.databricks.com/legal/databricks-subprocessors , https://neon.com/docs/introduction/regions
- GitHub privacy statement: https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement

## Not verified

- The exact wording of art. 1-1 II was read through a summary, not verbatim; re-read it on Légifrance before the page ships.
- The service-public.fr page on mentions obligatoires for individuals could not be retrieved (redirect, page content absent).
- Netlify's phone and subprocessor locations (the trust site did not load as text); Neon's subprocessor rows (Neon's list redirects to a Databricks page that does not list Neon).
