# Verify behavior on a second Windows machine

[Português (Brasil)](second-machine-acceptance.pt-BR.md) · [Documentation](README.md)

The [October 2026 protocol](second-machine-acceptance.pt-BR.md) documents an older package. Its [physical browser result](../validation/second-machine-browsers-2026-10-28.json) applies to `18cd811` and the second part was incomplete. The following checklist explains how to separate the browser and VM evidence. For a new release, use the [current Windows pilot procedure](local-windows-pilot.md) and package receipts.

## Browser checks

1. Prepare a dedicated test server and group. Verify the installer, recovery procedure, browser versions and DNS baseline. Use fresh Chrome and Firefox profiles and controlled domains. The October test used synthetic lists, separate from the UT1 catalog.
2. Set Games to **Block**, Streaming to **Monitor** and Shopping to **Allow**, with global monitoring off. Check keyboard selection, visible action labels and list health. Enroll only the intended test endpoint and wait for the matching group, version and digest.
3. Check direct DNS responses and browser behavior. With the historical fixtures, `www.example.net` was blocked, `www.example.org` was monitored and `www.ietf.org` was allowed without a browsing event. Confirm the server receives the expected events. Separate browser runs by more than one minute to account for event deduplication.
4. For the streaming exercise, verify that the fixtures classify `youtube.com`, `ytimg.com` and `googlevideo.com`. Block the category and permit the first two with their subdomains. In the historical run, the page opened before playback worked. A separate exception for the media delivery domain enabled playback. Document page load and playback independently. See the [illustrated exercise](manual/youtube.md).
5. Record versions, times, decisions, ACK and events without complete browsing URLs or credentials. Release controls and verify restoration of DNS, trust roots and other managed state.

## USB and application controls

Use the [disposable VM guide](vm-acceptance-guide.md) for physical USB passthrough and WDAC. Never run the enforcement harness on the host. Use separate clean snapshots and result folders. Keep original reports for failed and successful runs and publish sanitized copies with the exact package hashes.

## Historical comparison

The November revision used different binaries. Review [catalog](../validation/catalog-vm-ec50572-acceptance-review-2026-11-06.json), [physical USB](../validation/usb-vm-5354a16-run26-review-2026-11-08.json), [application controls](../validation/windows-release-checkpoint-2026-11-17.json), [browser trust](../validation/browser-trust-ec50572-final-2026-11-21.json), [session recovery](../validation/windows-session-ec50572-review-2026-11-09.json) and [network locations](../validation/windows-locations-ec50572-review-2026-11-09.json) separately. The [acceptance matrix](../ACCEPTANCE.md) tracks subsequent results.
