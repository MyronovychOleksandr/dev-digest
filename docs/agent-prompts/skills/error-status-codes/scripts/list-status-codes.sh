#!/usr/bin/env sh
# Example of an executable file inside a skill archive. DevDigest lists it as
# ignored on import: it is never read or run.
grep -rnE "status\((4|5)[0-9]{2}\)" src
