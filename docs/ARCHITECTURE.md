# Architecture — initial decisions
- Monorepo with web and api: easier coordinated changes than separate repositories.
- Express REST boundary: centralized validation and authorization rather than direct browser writes.
- Planned Vue 3, Router and Pinia: course requirements; local component state alone would duplicate shared data.
- Planned Firestore Admin SDK: managed document store rather than SQL; artistIds and eventId preserve relations.
- Planned Firebase Authentication: managed identity rather than custom password storage.
- Planned owner-scoped documents and blocked browser access: simpler security than direct Firestore access.
- Planned deletion restrictions for referenced documents rather than cascading deletion; verify implementation during CRUD task.
Update these planned decisions with actual implementation and task references after each phase.
