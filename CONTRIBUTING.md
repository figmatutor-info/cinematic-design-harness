# Contributing

Thanks for helping. This is a public beta; issues with reproductions are the most useful contribution.

- **Bugs and ideas:** use the issue forms. Include the output of `python3 tools/env_check.py` and, if possible, the
  checkpoint ZIP or the HTML.
- **Pull requests:** keep packaging, docs and engine changes in separate PRs. Do not edit `runtime-v1/`,
  `runtime-v2/` or `kits/` by hand: engine changes go through `engine-src/` → `build/freeze.sh` → `tests/release_check.sh`
  (see `docs/guide/UPDATE.ko.md` §5).
- **Before opening a PR:** run `python3 scripts/verify_release.py` (add `--smoke` if Node and Python are available).
- **Licensing:** contributions are accepted under the MIT License. Do not add third-party code, fonts, images or audio
  unless their license allows redistribution; add them to `THIRD_PARTY_NOTICES.md` with the license text.
