-- Applied to the live database on 2026-12-15 as the migration "clear_stale_zoom_host_link".
--
-- The app no longer saves Zoom host (start) links. A host link lets whoever holds it start the
-- meeting as host, Zoom stops honouring it about two hours after issuing it, and this table can
-- be read by every student enrolled in the course. The admin "Host Link" button now asks Zoom for
-- a fresh link each time it is clicked.
--
-- This clears the one link that was already stored (a class from July 2026, long expired).
-- The start_url column stays, empty, so the shape of the table does not change.
update public.live_classes set start_url = null where start_url is not null;
