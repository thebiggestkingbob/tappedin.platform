# Work-first V2 release candidate

Product scope: the homepage, source-link handoff, credit discovery, public profile and work-specific booking enquiry. The existing booking, negotiation, calendar and Office models remain the system of record.

## Checks run against this branch

- Production build and 112 Node tests passed in an isolated checkout.
- A 390px Chromium browser opened the compiled site against the application handler and an isolated PostgreSQL-compatible database. The guest homepage fit the viewport. A Spotify URL entered before signup appeared in the work composer with the correct platform after a simulated member sign-in in the same tab.
- A search for a seeded shoot returned both the work and the matching videographer credit. Opening the work showed the right project. A second test member opened the creator profile, saw visitor calendar instructions and opened a booking draft containing the work title and permalink.
- These browser checks used controlled session fixtures. The regression suite also covers scoped agent access, private calendar data, source-linked workspaces and invoice disclosures. Some handover tests inspect code structure.

## Connected preview acceptance

Use the deployed branch SHA and two controlled mailboxes. Record device, account role, expected and observed results for each action.

1. Submit a source, confirm by email, log in and finish onboarding in the same tab. Recover the account and check that the published project still exists.
2. Publish with two source links and a private image upload. Have another contributor accept one credit and decline another. Open the public work, profile, search result and share link as a guest.
3. Send the work-specific booking enquiry, counter and accept from separate accounts. Create the linked Office project once, retry and compare the final scope on both sides.
4. Invite and revoke an agent. Check visibility of files, fees and call times with an outsider. Verify manual invoice status and its disclosure in the print view.
5. Repeat the first-project and enquiry paths on iPhone Safari and Android Chrome. Check slow network, expired sessions, keyboard navigation and light/dark branding.

Release decision: keep this branch in review pending connected-provider and device acceptance. Reverting the branch restores the V1 presentation and workflows. This change introduces no data migration. The public form keeps one optional source URL in session storage until the member opens their first composer. It does not retrieve third-party metadata or preserve an entire unfinished composer across devices.
