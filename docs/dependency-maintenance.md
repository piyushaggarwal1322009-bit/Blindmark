# Dependency maintenance

The scheduled `Dependency update check` workflow runs weekly and can also be started manually from GitHub Actions. It reports available updates without changing lockfiles or opening automatic pull requests.

Security findings remain blocking through the main CI workflow. Review reported updates, run the full test suite, and merge upgrades as focused pull requests.
