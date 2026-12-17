#!/bin/sh
# Pitch 28 R1: compile ios/CardVideoComposer.swift with the harness and run
# it on this Mac (Xcode command-line tools). The iPhone build compiles the
# same file inside the OverloadCardVideo pod.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
out=$(mktemp -d "${TMPDIR:-/tmp}/overload-card-video.XXXXXX")
trap 'rm -rf "$out"' EXIT
say -o "$out/speech.aiff" "GainPeak progress card harness, with a sound track."
swiftc -O "$here/../ios/CardVideoComposer.swift" "$here/main.swift" -o "$out/harness"
# overlay-panel-top-right.png (Pitch 28 R4): the shared renderer's own video
# overlay, Panel at "top right", drawn in Chrome (spec §21.8, RD-73). GainPeak
# 2.0 E9 (RD-E-124) redrew it from CARD_RENDERER_SOURCE with the bundled Geist
# faces and the GainPeak mark, so it reads GainPeak.
"$out/harness" "$out" "$here/framing-fixtures.json" "$here/overlay-panel-top-right.png"
