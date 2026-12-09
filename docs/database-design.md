# EcoSort Database Design

EcoSort uses normalized relational models managed through Django migrations:

| Table / Model | App | Purpose |
|---|---|---|
| `auth_user` (`User`) | Django auth | Core identity, hashed password, `is_staff`, `is_active` |
| `accounts_userprofile` (`UserProfile`) | `accounts` | Role (`user` / `admin`), organization, location, bio |
| `waste_categories_wastecategory` (`WasteCategory`) | `waste_categories` | Five canonical waste classes (`Plastic`, `Metal`, `Paper`, `Glass`, `Organic Waste`) |
| `recommendations_disposalrecommendation` (`DisposalRecommendation`) | `recommendations` | Configurable disposal steps, recycling info, safety precautions, composting guide |
| `common_modelversion` (`ModelVersion`) | `common` | Trained ML artifact metadata and evaluation metrics |
| `classification_classificationrecord` (`ClassificationRecord`) | `classification` | User FK (nullable for guest tries), image path, predicted category FK, confidence score, top-3 JSON, processing latency (ms), model version, timestamp |
| `common_adminactivitylog` (`AdminActivityLog`) | `common` | Audit trail of admin actions (user updates, recommendation edits, CSV exports) |
| `common_classificationerrorlog` (`ClassificationErrorLog`) | `common` | Validation or inference errors for administrative diagnostics |

## Indexing & Constraints

- `ClassificationRecord` is indexed on `(user, -created_at)` and `(predicted_category, -created_at)` for fast dashboard aggregations and paginated history queries.
- `WasteCategory.name` and `WasteCategory.slug` are unique.
- `DisposalRecommendation.category` enforces a `OneToOneField` constraint with `WasteCategory`.
