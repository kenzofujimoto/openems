# Block YouTube and test exceptions

## Block the homepage on a laptop

Use a domain rule to block access to a specific site. This exercise works with the agent in `hosts` mode and leaves Windows DNS settings unchanged.

1. In **Devices**, confirm that the test group contains only the selected device. Record the active rules and version. In new Chrome and Firefox windows, open [YouTube](https://www.youtube.com/) and [example.org](https://example.org/). Check that both load.
2. Go to **Policies → Web filter → Domains** and check the group. Select **Block website**, enter `youtube.com`, and select **Add to draft**. The [review screen](dominios.md) shows additions and removals.
3. Select **Publish policy**. Confirm only if the change affects the expected devices. Wait for **Applied** on the new version.
4. Close the test windows and repeat the visits in fresh browser profiles. With the HTTPS page configured and the root trusted, the title should read **Acesso bloqueado** (Access blocked) on the Portuguese 1.0.0 page and the page should identify `www.youtube.com`. Check that `example.org` remains accessible.
5. Remove only the rule you created, publish, wait for acknowledgment, and reopen both sites. Compare the rules against your original record. Restoring the policy creates another version.

!!! example "Test result from December 23, 2026"
    On the laptop running agent 1.0.0, both Chrome and Firefox opened YouTube before the test. With the rule active, both showed **Acesso bloqueado** and the control site remained accessible. The block page also returned HTTP 200. Check the page content alongside the HTTP status.

    After rule removal, the agent acknowledged version 8 with the same two blocks as version 6. Both browsers opened the YouTube homepage again.

    This test covered the homepage. A Simple rule matches the base domain and its `www` variant. Apps, videos already loaded, and other subdomains can use different paths.

## Allow an exception while blocking streaming

This second exercise requires **DNS mode**. The [Windows Sandbox category test](categorias.md) verified DNS responses and HTTPS pages. The playback test below was a separate run.

A video page can display the title and thumbnail even when playback fails. Use the `Piloto` group to identify the blocked DNS query and test an exception.

In the [Chrome and Firefox test record](https://github.com/kenzofujimoto/openems-server/blob/main/validation/second-machine-browsers-2026-10-28.json), the page opened but playback advanced only after the media delivery network was allowed. The steps below adapt the [original procedure](https://github.com/kenzofujimoto/openems-server/blob/main/docs/second-machine-acceptance.md) to the console's domain table.

### 1. Verify the classification

Check that your test list includes `youtube.com`, `ytimg.com`, and `googlevideo.com` in the `streaming` category. Lists vary across environments. A different classification may change the outcome.

With the agent in DNS mode and no conflicting rules, choose a public video that plays without signing in. Test it before changing the policy. Under **Web filter → Categories**, block the streaming category, then [publish and wait for the ACK](dominios.md).

### 2. Test the page and playback separately

1. Under **Domains → Advanced rule**, create a **Wildcard → Allow** rule for `youtube.com`. Repeat for `ytimg.com`. Save each domain without an asterisk. Place these exceptions above other rules that match those names.
2. Publish and wait for the device to acknowledge the policy. Close old connections and open the video in a Chrome or Firefox test profile.
3. If the page loads but playback stalls, filter **Events → Website blocked** by device. Look for subdomains of `googlevideo.com` at the time of the test.
4. If you confirm the block and have authorization, add **Wildcard → Allow** for `googlevideo.com`. Publish, wait for the ACK, and repeat the test in both browsers.

**Success criterion** — check that the playback counter advances for at least 10 seconds in each browser. A DNS event alone cannot establish playback. Record the applied version and each result without personal URLs.

!!! warning "Scope of the exception"
    A Wildcard rule allows the base domain and all subdomains for the group. Other content on the same infrastructure may also become accessible. Avoid expanding the exception if the event has a different cause.

## Import the final configuration into a clean group

Use this option instead of adding the three rules manually. Save the sample as `youtube.csv` in UTF-8. Avoid importing rules that already exist.

```csv
domain,type,action
youtube.com,wildcard,allow
ytimg.com,wildcard,allow
googlevideo.com,wildcard,allow
```

Under **Domains → Import CSV**, check the preview, select **Import 3 domains**, and review the order. The import appends rows to the draft. Verify the group and precedence before publishing.

## Restore the profile

Remove only the exceptions introduced during the test, restore the original category action, publish, and wait for the ACK. Repeat the initial access check. If playback still differs, [check the version, other rules, and cache](diagnostico.md).
