# Contribute to OpenEMS

Start with the [contributing guide](https://github.com/kenzofujimoto/openems-server/blob/main/CONTRIBUTING.md) and [code of conduct](https://github.com/kenzofujimoto/openems-server/blob/main/CODE_OF_CONDUCT.md). Check the [roadmap](https://github.com/kenzofujimoto/openems-server/blob/main/ROADMAP.md) and search existing issues before opening a new one.

## Choose a channel

| Situation | How to report it |
| --- | --- |
| Reproducible bug | Use the [bug form](https://github.com/kenzofujimoto/openems-server/issues/new?template=bug.yml). Include versions, environment, minimal steps, and observed behavior. |
| Suggestion | Open a [feature request](https://github.com/kenzofujimoto/openems-server/issues/new?template=feature.yml). Describe who needs the change, the task, and how to verify the outcome. |
| Outdated instructions | Use the [documentation form](https://github.com/kenzofujimoto/openems-server/issues/new?template=documentation.yml). Include the page, language, step, and proposed correction. |
| Suspected vulnerability | Follow the [security policy](https://github.com/kenzofujimoto/openems-server/blob/main/SECURITY.md) and use the [private reporting channel](https://github.com/kenzofujimoto/openems-server/security/advisories/new). Keep sensitive details out of public issues. |

## Describe a reproducible case

A web filter report might look like this fictional example.

> In an isolated group, I published a Simple rule for `example.net`. The agent acknowledged the new version. A fresh DNS query for `www.example.net` still resolved normally. I expected a blocking response. The control domain remained accessible.

Include the agent mode, server and console versions, and the state after rollback. Remove tokens, invitations, personal paths, real names, and identifiers from screenshots. Use the [local simulator](inicio.md) to demonstrate a visual issue.

## Submit a fix

1. Create a branch for a small, focused change. For behavior changes, first commit a test that reproduces the failure.
2. Make the fix and run the [development checks](desenvolvimento.md). If you change this guide, update both languages.
3. Open a **draft** pull request. Link the issue and describe the tests, limitations, and impact on policy enforcement, agent upgrades, or removal.
4. Before requesting review, check the CI results and document the rollback. If a test required a VM or hardware you lacked, identify the outstanding checks.
