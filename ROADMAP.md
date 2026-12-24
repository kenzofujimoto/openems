# OpenEMS roadmap

This is a working plan. The [changelog](CHANGELOG.md) distinguishes released builds from work on main. Check [platform acceptance](ACCEPTANCE.md) before relying on a feature.

## Current priorities

- **Administration.** Verify the bilingual console, searchable inventory and offline branding with mixed groups of updated agents and v1.0.0 devices before packaging the next MSI.
- **Documentation.** Keep English and Brazilian Portuguese task guides aligned with the console. Add real test cases with redacted or simulated data.
- **Distribution.** Verify MSI upgrade and rollback on clean Windows systems and evaluate distribution signing. Publish the precise tested artifact and its hashes.

## Next investigations

- **Reviewed automation.** Extend the [ticket workflow](docs/automation.md) with group-scoped permissions, durable request deduplication and an auditable approval channel. Explore read-only MCP tools and self-hosted workflows before adding autonomous writes.
- **Platform support.** Complete Linux lab acceptance and assess macOS system extensions. Keep platform-specific limitations visible in the guides.
- **Operations.** Exercise upgrades across disconnected devices and improve policy status diagnostics.

Suggest a use case in [Discussions](https://github.com/kenzofujimoto/openems-server/discussions) or [request a feature](https://github.com/kenzofujimoto/openems-server/issues/new?template=feature.yml).
