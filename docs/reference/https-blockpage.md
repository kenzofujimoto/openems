# Local HTTPS block page

[Português (Brasil)](https-blockpage.pt-BR.md) · [Documentation](../README.md)

The agent can display a local explanation for a blocked domain. It listens on loopback and serves the page directly. It never forwards the request to the destination. The original design targeted explicitly blocked domains. The [web action contract](../web-filter-actions-contract.md) describes how current policies make decisions.

## Trust boundaries

- The required listener must be ready before a dependent configuration takes effect. Limit certificate issuance, connections and reads.
- Check the requested TLS server name against the current policy, including on a certificate cache hit. Reject missing names, invalid names, IP literals and allowed names. Require the HTTP Host to match the TLS name. Recheck authorization after policy changes.
- Each installation owns its certificate authority. On Windows the private key stays on the machine under machine DPAPI and restricted access. Only the public certificate can be exported.
- A corrupt state file, incompatible certificate or protection failure requires investigation. Avoid silently replacing the CA or storing a plaintext key.
- Trust installation requires an explicit administrative choice. Cleanup must identify and remove only the installation's own certificate. Preserve enough state to retry after a failure.

## Check behavior

Unit tests use temporary files, ephemeral ports, isolated trust stores and a test root. Check real TLS chain validation, rejection of mismatched names, changes to the active policy, CA persistence and listener shutdown.

For real Windows trust-store changes use the [disposable lab procedure](../vm-acceptance-guide.md). Verify the specific browser, a permitted control site and exact restoration of both trust stores. A TLS probe alone cannot demonstrate browser acceptance. [Example test](../manual/youtube.md).
