# CodeQL security scanning

## Repository limitation

This repository is private. GitHub Code Security is not enabled, so GitHub rejects
SARIF uploads from the CodeQL Action. Private repositories require GitHub Code
Security to use the Code Scanning alert interface.

## Current verified alternative

The CodeQL workflow continues to run on pull requests, pushes to `main`, and its
weekly schedule. It does not disable analysis:

1. CodeQL initializes and builds the TypeScript project.
2. CodeQL performs the security analysis and writes SARIF to `sarif-results/`.
3. The workflow archives the SARIF output as a downloadable Actions artifact for
   30 days.

The artifact preserves the analysis results for manual review, but it is not
equivalent to GitHub Code Scanning alerts, pull-request annotations, or alert
tracking. Reviewers must download the artifact and inspect its findings.

## Restoring GitHub Code Scanning

If GitHub Code Security becomes available and is enabled for this private
repository, change `upload: never` to `upload: always` in
`.github/workflows/codeql.yml`. The SARIF artifact can remain as an additional
audit record. Do not remove the CodeQL analysis job.
