# Android oracle fixtures

The Android sources under `source/` are verbatim copies from Bejonb commit
`2b6c62a` (public edition). Each original path, Git blob and SHA-256 is listed
in `design/upstream/MANIFEST.json`. Update the provenance and the source hash
whenever replacing a fixture. Label any derived JSON fixture and record the
source inputs. Web builds and tests use the in-repository copies.

`model-defaults.test.ts` asserts the canonical StudyItem field set, backup
preference defaults, first-run settings, priority aliases and snapshot/key
constructors. Task 8.2 owns the JSON round-trip rules. It fills omitted fields
from the Android serializer defaults, ignores extra keys, and preserves known
records, tombstones and well-formed orphaned references.
