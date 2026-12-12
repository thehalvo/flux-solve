#!/bin/sh
set -eu
version=$(sed 's|^leanprover/lean4:v||' lean-toolchain)
test "$version" = 4.33.1
directory=$(mktemp -d "$RUNNER_TEMP/fluxlean.XXXXXXXX")
archive="$directory/lean.tar.zst"
curl --fail --location --silent --show-error --retry 3 "https://github.com/leanprover/lean4/releases/download/v$version/lean-$version-linux.tar.zst" --output "$archive"
echo "890afd185370f85666025b883914ab4f4b339136f8c96167b69cfb62aecaf235  $archive" | sha256sum --check
tar --zstd --extract --file "$archive" --directory "$directory" --strip-components=1
echo "FLUX_LEAN=$directory/bin/lean" >> "$GITHUB_ENV"
