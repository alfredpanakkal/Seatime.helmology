# Dependency security decision

## Firebase / Firestore / gRPC advisory chain

The lockfile originally resolved `firebase@12.19.0` to
`@firebase/firestore@4.17.2`, which declares `@grpc/grpc-js@~1.9.0`.
That range resolved to `@grpc/grpc-js@1.9.16`.

The original npm audit reported four high-severity package entries:
`firebase`, `@firebase/firestore`, `@firebase/firestore-compat`, and
`@grpc/grpc-js`. These are transitive roll-ups in one dependency chain, not
four independent root advisories.

The gRPC advisories surfaced by npm were GHSA-m9gg-hp2v-232j (High) and
GHSA-f596-whhp-79r4 (Low). GHSA-m9gg-hp2v-232j is fixed in 1.13.6 and
1.14.5; GHSA-f596-whhp-79r4 received its complete 1.13.x fix in 1.13.7
(and its 1.14.x fix in 1.14.6).

The two earlier malformed-request and malformed-compressed-message advisories
(GHSA-5375-pq7m-f5r2 and GHSA-99f4-grh7-6pcq) were already fixed in
`@grpc/grpc-js@1.9.16`; they were not part of the original audit findings.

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


## Upstream Firebase remediation status (checked 6 December 2026)

Firebase merged [firebase/firebase-js-sdk#10412](https://github.com/firebase/firebase-js-sdk/pull/10412)
on 24 November. That change moves Firestore from `@grpc/grpc-js@~1.9.0` to
`~1.14.7`, updates `@grpc/proto-loader` to `^0.8.0`, and adds Firestore code
changes/tests for the changed 1.14.x channel-termination behavior. Firebase
maintainers stated that the release was scheduled for 9 December 2026.

As of 6 December, the latest published Firebase 13.4.0 / Firestore 4.20.0
still declares `@grpc/grpc-js@~1.9.0` and requires Node `>=24.12.0`. This
repository's CI uses Node 22. Upgrading Firebase now would therefore neither
remove the gRPC constraint nor preserve the supported CI runtime.

The current `1.13.7` override is a temporary, narrow security workaround:
1.13.6 fixes GHSA-m9gg-hp2v-232j and 1.13.7 contains the remaining fix for
GHSA-f596-whhp-79r4. The existing `@grpc/proto-loader@0.7.15` satisfies
1.13.7's `^0.7.13` range, and the lockfile includes its additional
`@js-sdsl/ordered-map@4.4.2` dependency.

The override is outside Firestore 4.17.2's declared `~1.9.0` range. This
application uses the browser Firestore entry point (WebChannel); the Node gRPC
transport is not loaded in the browser. The clean install, audit, unit tests,
typecheck and production build pass, but they do not constitute a test of
Firestore's Node gRPC transport with this override. Revisit and remove the
override when Firebase publishes the upstream Firestore fix; do not move to
1.14.7 independently without the accompanying Firestore compatibility fix.
