# Changelog

All notable changes to this project will be documented in this file.

## [0.0.1.0] - 2026-04-02

### Added
- **My Settings tab** in the Settings page — users can now override the global approval gate for their own jobs, with a toggle that shows whether they're using the global default or a personal override, and a reset button to return to the global setting.
- **Delete content items** from the Content Library — uploaded files now show a delete button that opens a confirmation dialog before permanently removing the item. Only uploaded files with extractable file IDs are deletable; scraped or synced content is not affected.

### Changed
- Content item title row now groups the external link and delete action together in a button cluster, keeping the layout clean.
- Settings page tabs now include "My Settings" as the first tab for quick personal configuration access.

### Fixed
- UUID regex for file ID extraction now enforces lowercase, preventing potential 404s against case-sensitive storage backends.
- Delete dialog now shows an error toast when deletion fails, rather than silently staying open.
- Removed non-functional `indeterminate` prop from MUI Switch (Switch doesn't support it; label text correctly conveys the null/default state).
- Fixed typo in `extractContentType` path check (`/release_notess/` → `/release_notes/`).
