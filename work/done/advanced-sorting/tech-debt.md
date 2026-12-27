---
task: advanced-sorting
artifact: tech-debt
---

# Advanced event sorting technical debt

The Events list requires a complete catalog response to produce a global order. Task 12 must apply criterion priority, each direction and the final document ID before taking a page or constructing a cursor. Changing criteria invalidates the cursor. Evaluate composite indexes and case-insensitive text ordering when translating the client comparison to Firestore.
