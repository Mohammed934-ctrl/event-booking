# TDD Record

| Test case | Red: issue found | Green: fix applied | Refactor |
| --- | --- | --- | --- |
| Registration happy path | Registration behavior was not implemented: the endpoint needed to create a user, hash the password, and return a token. | Added the registration route, controller, service, bcrypt hashing, and signed access token. User confirmed the test passes. | None yet. |
| Duplicate email | Duplicate registration was not handled; the endpoint needed to return `409 Email already registered`. | Added an existing-email check and handles the database unique constraint with the same `409` response. User confirmed the test passes. | None yet. |
| Invalid registration input | Validation returned `422`, but the test expected `400` for missing fields, invalid email, empty strings, and a short password. | Changed the validation middleware to return `400`. User confirmed these cases pass. | None yet. |
| Prevent self-assigned admin role | No separate Red result; this regression test was added after the registration behavior was implemented. | Registration ignores the submitted role; the schema strips unknown fields and the database defaults the role to `USER`. Test added; run result not recorded yet. | None yet. |
