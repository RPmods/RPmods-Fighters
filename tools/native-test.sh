#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p build
node native/table.cjs > build/table.hpp
g++ -std=c++17 -O2 -Wall -Wextra -Werror -Ibuild native/duel.cpp -o build/sim
node --require ./tests/host.cjs tests/engine.test.js
