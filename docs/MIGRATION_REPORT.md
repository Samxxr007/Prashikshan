# Prashikshan v1 -> v2 Migration Audit & Idempotency Report

**Executed against:** Isolated Firebase Firestore Emulator (`127.0.0.1:8080`, `firebase emulators:exec --only firestore`)  
**Script:** `backend/src/scripts/migrateV1ToV2.js`  
**Date:** 2026-12-21  
**Verification Status:** **PASS (Strictly Idempotent)**

---

## 1. Seeded v1 Emulator Fixture Summary

| Collection | Initial Doc Count | Fixture Cases Covered |
| --- | ---: | --- |
| `users` | 5 | Real student (`alice.real@iitb.ac.in`), seeded `@test.com` user (`seeded.demo@test.com`), case-colliding emails (`Bob.Smith@Corp.com` & `bob.smith@corp.com`), legacy `admin` (`legacy.admin@prashikshan.com`) |
| `studentProfiles` | 2 | `"Prashikshan Institute"` + `"Not Specified"` course + legacy `masteredSkills` (`alice.real@iitb.ac.in`); legitimate college `"NIT Surathkal"` (`seeded.demo@test.com`) |
| `industryProfiles` | 1 | Fabricated `rating: 4.9` and `internships: 42` (`bob.smith@corp.com`) |
| `projects` | 1 | Legacy project `legacy-proj-1` (`status: "Open"`, `applicants: 124`, no `deadline` field) |
| `roadmaps` | 1 | `alice.real@iitb.ac.in_javascript` (2 steps, 1 completed -> `progressPercent: 50`) |
| `opportunities` | 0 | Target v2 collection (empty prior to migration) |
| `learningRoadmaps` | 0 | Target v2 collection (empty prior to migration) |

---

## 2. `--dry-run` Output & Zero-Write Verification

```json
{
  "mode": "DRY-RUN",
  "summary": {
    "usersProcessed": 5,
    "usersMigrated": 5,
    "seededLegacyUsersFlagged": 1,
    "adminsFlaggedForReview": 1,
    "studentProfilesMigrated": 2,
    "prashikshanInstituteFlagged": 1,
    "unverifiedLegacySkillsCount": 1,
    "industryProfilesMigrated": 1,
    "industryLegacyMetricsArchived": 1,
    "opportunitiesMigrated": 1,
    "roadmapsMigrated": 1,
    "warnings": [
      "Case-collision in users for \"bob.smith@corp.com\" (targetId=71e71c91-9385-576c-a753-d93399ecc6bc): merged docs [bob.smith@corp.com, Bob.Smith@Corp.com]"
    ]
  }
}
```

- **Document counts before `--dry-run`:** `users: 5, studentProfiles: 2, industryProfiles: 1, projects: 1, roadmaps: 1, opportunities: 0, learningRoadmaps: 0`
- **Document counts after `--dry-run`:** `users: 5, studentProfiles: 2, industryProfiles: 1, projects: 1, roadmaps: 1, opportunities: 0, learningRoadmaps: 0` (**0 writes performed**).

---

## 3. `--apply` Run 1 vs `--apply` Run 2 (Strict Idempotency Evidence)

| Metric / Collection Count | After `--apply` #1 | After `--apply` #2 | Delta |
| --- | ---: | ---: | ---: |
| `users` doc count | 9 | 9 | 0 |
| `studentProfiles` doc count | 4 | 4 | 0 |
| `industryProfiles` doc count | 2 | 2 | 0 |
| `opportunities` doc count | 1 | 1 | 0 |
| `learningRoadmaps` doc count | 1 | 1 | 0 |
| `summary.usersProcessed` | 5 | 5 | 0 |
| `summary.usersMigrated` | 5 | 5 | 0 |
| `summary.seededLegacyUsersFlagged` | 1 | 1 | 0 |
| `summary.adminsFlaggedForReview` | 1 | 1 | 0 |
| `summary.studentProfilesMigrated` | 2 | 2 | 0 |
| `summary.prashikshanInstituteFlagged` | 1 | 1 | 0 |
| `summary.unverifiedLegacySkillsCount` | 1 | 1 | 0 |
| `summary.industryProfilesMigrated` | 1 | 1 | 0 |
| `summary.industryLegacyMetricsArchived` | 1 | 1 | 0 |
| `summary.opportunitiesMigrated` | 1 | 1 | 0 |
| `summary.roadmapsMigrated` | 1 | 1 | 0 |
| `summary.warnings.length` | 1 | 1 | 0 |

### Verified Transformations & Invariants
- **Deterministic UUIDv5 IDs & `schemaVersion: 2`:**
  - `alice.real@iitb.ac.in` -> `a66f6991-432f-502e-9c56-bba85c0d2014` (`schemaVersion: 2`)
  - `seeded.demo@test.com` -> `a89bd45a-3330-5b01-b325-01927963c1ad` (`schemaVersion: 2`, `isSeededLegacy: true`)
  - `Bob.Smith@Corp.com` & `bob.smith@corp.com` -> `71e71c91-9385-576c-a753-d93399ecc6bc` (`schemaVersion: 2`, deterministic lowercase-first merge, explicit case-collision warning logged)
  - `legacy.admin@prashikshan.com` -> `a7298469-2bc5-5e42-b1fe-4d0a9fbc9d28` (`schemaVersion: 2`, `adminAuditStatus: "requires_review"`)
  - `legacy-proj-1` -> `3c229b33-88ad-5781-b2d3-6f88a48c4ac3` (`schemaVersion: 2`, `status: "published"`, `applicantCount: 0`, `deadline: "2024-04-09T08:30:00.000Z"` identical across Run #1 and Run #2, `legacyMetadata: { legacyFakeApplicantsCount: 124 }`)
  - Roadmap -> `a66f6991-432f-502e-9c56-bba85c0d2014__javascript` (`schemaVersion: 2`, `progressPercent: 50`)
- **Authenticity & Legacy Preservation:**
  - `alice.real@iitb.ac.in` user omits `isSeededLegacy`; student profile sets `legacyDefaultCollege: true`, `course: ""`, and `verifiedSkills` with `verificationStatus: "unverified_legacy"` (deduplicated, length `1` across both runs).
  - `seeded.demo@test.com` student profile preserves `college: "NIT Surathkal"` without `legacyDefaultCollege`.
  - `bob.smith@corp.com` industry profile omits top-level `rating` & `internships`, archiving them under `legacyMetadata: { legacyRating: 4.9, legacyInternships: 42 }`.
- **Zero Drift Across Repeat `--apply`:** Excluding `updatedAt`, all migrated target documents in `users`, `studentProfiles`, `industryProfiles`, `opportunities`, and `learningRoadmaps` are byte-for-byte equivalent between `--apply` #1 and `--apply` #2.
