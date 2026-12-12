# API TDD Record

This file records only the Red issue and the Green fix for each API behavior.

## Registration API

| Test case | Red: issue found | Green: fix applied |
| --- | --- | --- |
| Register successfully | Registration behavior was missing. | Added the registration route, controller, service, bcrypt password hashing, safe user response, and signed access token. |
| Reject duplicate email | Duplicate registrations were not handled with `409 Email already registered`. | Added an existing-email check and maps database unique-constraint errors to `409`. |
| Reject missing or invalid fields | Validation returned `422`, while the test expected `400` for missing fields, invalid email, empty strings, and short password. | Changed the validation middleware to return `400`. |
| Prevent self-assigned admin role | Registration did not have a dedicated test against role escalation. | Added a test confirming a submitted `ADMIN` role is ignored and the account remains `USER`. |

## Login API

| Test case | Red: issue found | Green: fix applied |
| --- | --- | --- |
| Valid credentials return an access token | Login route and service were missing. | Added the login route/controller/service, password-hash comparison, safe user response, and signed access token. |
| Reject missing email or password | Login request validation was not connected to the route. | Connected the login route to the Zod login schema, which returns `400` for missing fields. |

## Events API

| Test case | Red: issue found | Green: fix applied |
| --- | --- | --- |
| List only upcoming events in start-time order | `GET /api/events` returned `404` because the route was not mounted. | Added the route/controller/service to return only future events ordered by `startsAt`. |
| Search upcoming events by name | `GET /api/events/search` returned `404` because the search route was missing. | Added validated search endpoint covering name, venue, category, date range, and price range. |
| Allow an authenticated admin to create an event | `POST /api/events` returned `404` because event creation was not implemented. | Added JWT authentication, admin authorization, request validation, and event creation. |
| Reject event creation by a regular user | Regular-user access to the admin-only event creation route was not covered. | Added a test confirming a regular user's request receives `403` and creates no event. |
| Reject event creation with a past start date | A past `startsAt` was accepted and the API returned `201` instead of `400`. | Added a Zod refinement requiring the event start date to be in the future. |
| Reject event creation without a required field | Missing-field validation had not been covered by an event API test. | Added a test confirming the existing Zod schema rejects a missing `venue` with `400`. |
| Reject event creation with an invalid category | Invalid-category validation had not been covered by an event API test. | Added a test confirming the existing Zod enum rejects an unsupported category with `400`. |
| Reject duplicate event codes | Duplicate-code handling had not been covered by an event API test. | Added a test confirming Prisma's unique-constraint error is returned as `409`. |
| Reject a negative ticket price | Negative-price validation had not been covered by an event API test. | Added a test confirming the existing Zod schema rejects a negative price with `400`. |
| Reject negative available seats | Negative-seat validation had not been covered by an event API test. | Added a test confirming the existing Zod schema rejects negative seats with `400`. |
| Search upcoming events by category | Category filtering had not been covered by an event API test. | Added a test confirming the category filter returns matching upcoming events only. |
| Search upcoming events by venue | Venue filtering had not been covered by an event API test. | Added a test confirming the case-insensitive venue filter returns matching upcoming events only. |
| Search upcoming events within a date range | Date-range filtering had not been covered by an event API test. | Added a test confirming only events within the requested start-time range are returned. |
| Search upcoming events within a ticket price range | Price-range filtering had not been covered by an event API test. | Added a test confirming only events within the requested ticket-price range are returned. |
| Allow an admin to update an event | `PATCH /api/events/:id` returned `404` because the update route was missing. | Added an admin-protected update route with validated ID and body, and mapped missing events to `404`. |
| Reject event updates by a regular user | Regular-user access to the admin-only update route was not covered. | Added a test confirming a regular user receives `403` and the event remains unchanged. |
| Reject event deletion by a regular user | Regular-user access to the admin-only delete route was not covered. | Added a test confirming a regular user receives `403` and the event remains. |
| Return `404` when deleting a missing event | Missing-event behavior for admin deletion was not covered by a test. | Added a test confirming an admin receives `404 Event not found`. |
| Allow an admin to update available seats | Updating seat availability through the event update route was not covered by a test. | Added a test confirming `seatsAvailable` can be updated and persisted through `PATCH`. |
| Reject an empty event update | Empty update bodies were not covered by an event API test. | Added a test confirming an empty `PATCH` body receives `400` and leaves the event unchanged. |
| Return `404` when updating a missing event | Missing-event behavior for admin updates was not covered by a test. | Added a test confirming an admin receives `404 Event not found`. |
| Reject malformed event IDs on update | Invalid event-ID validation was not covered by an update API test. | Added a test confirming an invalid UUID receives `400`. |
| Reject duplicate event codes on update | Duplicate-code handling during event updates was not covered by a test. | Added a test confirming an update with an existing event code returns `409` and keeps the original code. |
| Reject deletion of an event with bookings | The event-to-booking relationship prevents deleting records with booking history. | Added a test confirming deletion returns `409` and preserves the event. |
| Reject deletion of an event that has started | The API deleted a started event and returned `204` instead of `409`. | Added a service check that returns `409` with a clear message and keeps the event. |

## Bookings API

| Test case | Red: issue found | Green: fix applied |
| --- | --- | --- |
| Book tickets and reduce available seats | `POST /api/events/:id/book` returned `404` because the booking route was not mounted. | Added an authenticated booking route and transactional service that creates the booking and decrements seats atomically. |
| Reject booking more tickets than available | Overselling protection had not been covered by a booking API test. | Added a test confirming the existing seat check returns `409` without creating a booking or changing seats. |
| Reject booking an event that has started | Booking past events had not been covered by a booking API test. | Added a test confirming the service returns `409` without creating a booking or changing seats. |
| Allow a booking owner to cancel their booking | `POST /api/bookings/:id/cancel` returned `404` because the cancellation route was missing. | Added owner-checked cancellation that marks the booking cancelled and restores seats in one transaction. |
| Reject cancelling an already-cancelled booking | Repeated cancellation had not been covered by a booking API test. | Added a test confirming a second cancellation returns `409` and does not restore seats twice. |
| Prevent duplicate seat restoration on concurrent cancellation | Concurrent requests could potentially cancel the same booking twice. | Added a concurrent cancellation test confirming only one request succeeds and seats are restored once. |
| Prevent another user cancelling a booking | Cross-user cancellation was not covered by a booking API test. | Added a test confirming another user receives `403` and the booking and seats remain unchanged. |
| Prevent overselling during concurrent bookings | Simultaneous requests could not be verified for seat-count safety. | Added a concurrent 5-ticket and 6-ticket test for 10 seats; only one booking succeeds and seats remain consistent. |
| View the authenticated user's bookings | `GET /api/bookings/me` returned `404` because the route was missing. | Added an authenticated endpoint that returns only the user's bookings with event details. |
| Reject cancellation after an event starts | Post-start cancellation had not been covered by a booking API test. | Added a test confirming cancellation returns `409` and preserves the booking and seat count. |
| Reject a ticket count below one | A zero-ticket booking request had not been covered by a test. | Added a test confirming the request returns `400` without creating a booking or changing seats. |
| Reject fractional ticket counts | Fractional ticket validation had not been covered by a booking API test. | Added a test confirming the request returns `400` without creating a booking or changing seats. |
| Reject booking a missing event | Missing-event behavior for ticket booking was not covered by a test. | Added a test confirming the service returns `404 Event not found` without creating a booking. |
