# Processing source attribution

- Upstream: [aldegad/sprite-gen](https://github.com/aldegad/sprite-gen)
- Copyright: 2026 Alex Kim. Upstream run-length grid estimation credits Andrew Kim's MIT-licensed [perfectpixel-studio](https://github.com/gykim80/perfectpixel-studio); see the pinned upstream `NOTICE`.
- Version: 4.4.0
- Pinned revision: `42a5a497358b1647b2ac6d5b1a80d3dffdcaacf4`
- License: [Apache License 2.0](https://github.com/aldegad/sprite-gen/blob/42a5a497358b1647b2ac6d5b1a80d3dffdcaacf4/LICENSE)
- Use: the external installation supplies connected-component extraction, grid processing, palette processing and atlas composition. No upstream source is vendored or modified in this change.

The project adapter explicitly controls normalization and final packing. It does not claim that the upstream automatic grid detector or healing stage produced the accepted frames unchanged. The original generated artwork is separate from this processing-code license.
