# Dependency security decision

## Firebase / Firestore / gRPC advisory chain

The lockfile originally resolved `firebase@12.19.0` to
`@firebase/firestore@4.17.2`, which declares `@grpc/grpc-js@~1.9.0`.
That range resolved to `@grpc/grpc-js@1.9.16`.

The September 2026 gRPC advisories GHSA-m9gg-hp2v-232j and
GHSA-f596-whhp-79r4 affect versions below 1.13.6. The latter received an
additional fix in 1.13.7. The repository also receives two earlier malformed
message/request advisories through the same transitive dependency.

## Minimal remediation

The root npm override pins the single transitive gRPC package to
`1.13.7`, the patched 1.13.x release. Its published dependency metadata
requires `@grpc/proto-loader@^0.7.13` and
`@js-sdsl/ordered-map@^4.4.2`; the existing lockfile's proto-loader
`0.7.15` satisfies the first range, and the lockfile adds the second
dependency at `4.4.2`.

This override is intentionally outside Firestore 4.17.2's declared
`~1.9.0` range. It is limited to the single gRPC package, retains the
Firebase SDK version, and must remain covered by clean installation,
unit-test, typecheck, production-build and npm-audit checks. The web app uses
Firebase's browser SDK; the gRPC dependency is transitive and its Node
transport is not a direct application import.

## Why Firebase was not downgraded or major-upgraded

- npm's suggested `firebase@9.14.0` downgrade is a major-version downgrade
  and is not an acceptable security fix without application compatibility
  evidence.
- Firebase 13.4.0's Firestore 4.20.0 package still declares
  `@grpc/grpc-js@~1.9.0`, so upgrading Firebase alone does not remove the
  vulnerable dependency constraint.
- The latest Firestore package also declares Node 24.12 or later, while this
  repository's CI currently uses Node 22.

If a future Firebase Firestore release updates its gRPC dependency range to a
patched version, remove this override and its lockfile-only dependency pin.
