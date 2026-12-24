# Check a change before submitting it

[Português (Brasil)](security-tooling.pt-BR.md) · [Documentation](README.md)

Use Docker, Git and Python 3.11 or later. The dependency check also requires `cargo-deny`. Review the [scanner runner](../tools/security_scan.py) and [CI configuration](../.github/workflows/security.yml) for pinned images and arguments.

```powershell
python tools/security_scan.py
python tools/security_scan.py --only sast
python tools/security_scan.py --dast
```

The first command runs the static checks, the second selects one check, and the last includes a disposable integration stack. Keep reports in `.venv/security-reports/` outside Git. A failed check returns exit code 1. Use the [private reporting procedure](../SECURITY.md) for sensitive findings.

| Check | Failure conditions |
| --- | --- |
| Secrets | Gitleaks finds an unapproved secret in history |
| Static analysis | Semgrep reports an error. See SARIF for warnings and informational findings |
| Dependencies | pip-audit, OSV-Scanner or cargo-deny finds an advisory, disallowed license or unrecognized source |
| Containers | Hadolint warnings, high or critical misconfiguration or a fixable high or critical image vulnerability. The run also produces a CycloneDX SBOM |
| Workflows | actionlint detects an invalid workflow or zizmor reports a medium or higher finding |
| Disposable stack | An unaccepted ZAP finding of Low or higher or an unhandled server exception |

Additional checks include CodeQL, dependency review, npm audit, OpenSSF Scorecard, test coverage, Clippy, Ruff and ESLint. Check the relevant workflow for its trigger. Use `python -m pip install pre-commit` and `pre-commit install` to enable local hooks.

## Maintenance

Document reviewed exceptions with rationale and expiry in [accepted findings](../security/accepted-findings.json). Expired exceptions require review. Explain any inline suppression. Keep actions pinned by commit, images by digest and Python dependencies by hash. Follow the regeneration instructions in [requirements.in](../requirements.in) and rerun the complete checks after scanner upgrades.
