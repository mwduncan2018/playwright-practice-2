# Super Portal

An example app to automate: people request equipment, software or access through wizards, and admins approve or reject
the requests. Everyone signs in through Keycloak; users and roles are in the [root README](../README.md).

## Run it

From the repo root (the first build takes a few minutes):

```bash
docker compose up -d --build --wait
```

Then open http://localhost:3002 and sign in. Sample data is reloaded at every start, so `docker compose restart
super-portal` resets it.

## Pages

| Page | Address | Who can use it |
| --- | --- | --- |
| Home | `/` | Everyone. Open requests, approvals waiting (admins), recent requests and latest announcements |
| New request | `/catalog` | Everyone. Each request type opens its wizard. `/catalog?new=Equipment` (or `Software`, `Access`) opens one directly |
| My requests | `/requests` | Everyone. Search, and filter by status and type |
| Request details | `/requests/REQ-1096` | The requester and admins. History, comments, cancel, approve and reject |
| Approvals | `/approvals` | Admins. Requests waiting for a decision, oldest first, approved or rejected in a dialog |
| All requests | `/all-requests` | Admins. Everyone's requests, also filtered by priority and requester. Columns chooses the columns and their order |
| Reports | `/reports` | Admins. Requests by status, type and priority, and the average time to a decision |
| Announcements | `/announcements` | Everyone. Admins add them with a wizard |
| Announcement | `/announcements/:id` | Everyone. Admins can delete it |
| People | `/people` | Everyone. Search, and filter by department |
| Person | `/people/:username` | Everyone. Admins also see that person's requests |
| Settings | `/settings` | Everyone. The account, email switches, default priority and rows per page (10, 25, 50 or 100); sign out |

A standard user who opens an admin page by its address sees "You don't have access to this page", and the API refuses
admin actions with a 403.

## The wizards

| Request | Steps |
| --- | --- |
| Equipment | Equipment (item, quantity) → Delivery (how; an address when shipping) → Priority and reason → Review |
| Software | Software → License (length, seats) → Priority and reason → Review |
| Access | System and access (system, level) → Security review, only for Administrator access → Priority and reason → Review |

- "Step 2 of 4" and a list of steps show where you are. Choosing Administrator access adds the Security review step, so
  the count goes from 3 to 4.
- Next checks the step and shows what's missing. Changing a field clears its message. Back keeps everything entered.
- Review shows every answer, each with an Edit button that goes back to its step.
- Closing (Cancel, the X or Esc) after entering anything asks "Discard this request?", with Keep editing and Discard.
- Submit request shows the new request's number, such as REQ-1101, and a View request button.
- Priority starts at the default in the user's Settings.

Admins also have a New announcement wizard on Announcements: Message → Audience → Publishing (now, or a later date at
09:00 UTC, and whether to pin it) → Review.

## The All requests columns

It starts with Number, Title, Type, Requester, Priority, Status and Submitted. Columns opens the Choose columns dialog,
where each column has a checkbox to show it, and Move up and Move down buttons:

- Needed by, Updated and Decided by start hidden. Needed by shows the date, or "—". Decided by shows the admin who
  approved or rejected the request, or "—".
- Number is always shown, but can move.
- Save columns applies the choice, Cancel (or the X or Esc) drops it, and Reset to default restores the starting
  columns.
- The choice is saved in the browser for each user: it lasts across reloads, but each new Playwright browser context
  starts with the defaults.
- My requests, Home and a person's page have fixed columns.

## Rules the app enforces

- Quantity is 1 to 10, seats 1 to 50. Shipping needs an address of at least 10 characters. The reason needs at least 10
  characters, and a needed-by date can't be in the past.
- Administrator access needs a reason of at least 20 characters and confirmed security training.
- Standard users see only their own requests. Someone else's shows "We couldn't find that request."
- Only the requester can cancel a request, and only while it's waiting.
- Admins can't approve or reject their own requests, which aren't in their Approvals list.
- Rejecting needs a reason of at least 5 characters, which the requester sees. An approval note is optional.
- Admin-only announcements are hidden from standard users. Only admins see a scheduled announcement before its date.

## Test IDs

Every element a test acts on or checks has a `data-testid`, for `page.getByTestId()`:

- buttons, links, menu items, fields, checkboxes, radios, switches and paging controls
- dialogs, alerts, toasts, tables, rows, cells, badges, cards, headings and lists
- the text and values a test reads

Super Catalog is different: only its displayed values, stat cards and product rows have test IDs. Its tests find
controls by role and label.

Names:

- Lowercase words joined by hyphens, ending in the kind of element: `-button`, `-link`, `-input`, `-textarea`,
  `-select`, `-checkbox`, `-radio`, `-switch`, `-dialog`, `-alert`, `-badge`, `-heading`, `-table`, `-header`, `-row`,
  `-cell`, `-list`, `-item`, `-card`, `-form`, `-text`, `-value` and so on. A few don't, such as `request-status`,
  `report-total` and `new-request-number`.
- Each ID is unique on its page. Parts of a dialog or wizard start with its ID: `approve-dialog-submit-button`,
  `cancel-request-dialog-confirm-button`, `equipment-wizard-next-button`, `access-wizard-security-step-item`.
- A repeated row or list item ends in its key: `request-row-REQ-1096`, `person-row-standard1`, `announcement-item-3`,
  `count-row-submitted`. The elements inside share IDs, so find the row first:
  `page.getByTestId('request-row-REQ-1096').getByTestId('status-cell')`. A request's history entries are all
  `history-item`, oldest first.
- A table's column header is the table's ID, the column and `-header`, such as `all-requests-table-status-header`. Its
  cells are the column and `-cell`, such as `status-cell`.
- A field's error message is its ID and `-error`, such as `wizard-quantity-error`; its help text ends in `-help`. A
  radio is its group's name, the choice and `-radio`, such as `level-administrator-radio`, inside `level-radio-group`.

In the code:

- `testIdPart()` in `frontend/src/testIds.ts` turns a label or key into part of an ID: "Needed by" becomes `needed-by`.
- `WizardDialog`, `ConfirmDialog`, `RequestsTable` and `AnnouncementList` build their parts' IDs from a `testId`.
  `Field`, `RadioGroup`, `ReviewSection`, `ColumnsDialog` and `TablePagination` build theirs from the field's ID, the
  group's name, the section's title or the table's name.
- React Bootstrap puts some test IDs somewhere other than the element:
  - Dialogs and toasts use a separate `CloseButton` for the X, because the built-in one can't carry a test ID.
  - The user menu is a `Dropdown` with a `Nav.Link` toggle, because `NavDropdown` puts the ID on its wrapper.
  - A dialog's ID lands on `.modal-dialog`, which holds the title, body and buttons.
  - A `Form.Check`'s ID lands on the input. A breadcrumb link gets its ID through `linkProps`.

## Sample data

- 100 requests from the past year, REQ-1001 to REQ-1100: 73 approved, 11 rejected, 10 cancelled and 6 waiting (REQ-1095
  to REQ-1100). REQ-1097 is admin3's own.
- REQ-1001 to REQ-1080 are older, decided or cancelled, 10 per user, made from templates in `backend/app/seed.py`.
  REQ-1081 to REQ-1100 are recent.
- standard1 has 16 requests, 2 of them waiting. REQ-1084, REQ-1096 and REQ-1098 have comments.
- 6 announcements: 2 pinned, 1 for admins only and 1 for standard users only.
- People lists the 8 users with their departments and job titles.
- Default settings: decision and comment emails on, weekly summary off, Normal priority, 10 rows per page.

## How it's built

The same way as [Super Catalog](../super-catalog/README.md), on port 3002, with the API's interactive documentation at
http://localhost:3002/docs. The look is Bootstrap's dark mode in dark blue.

It reads the same environment variables, with `KEYCLOAK_CLIENT_ID` set to `super-portal` and the database at
`/app/data/super-portal.db`. After changing the code, rebuild with `docker compose up -d --build super-portal`.
