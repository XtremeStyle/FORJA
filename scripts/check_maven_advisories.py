#!/usr/bin/env python3
"""Check resolved Maven runtime coordinates against OSV."""
import argparse
import json
from pathlib import Path
import re
import sys
from urllib.request import Request, urlopen

COORDINATE = re.compile(
    r"^\s+([^\s:]+):([^\s:]+):jar:(?:[^\s:]+:)?([^\s:]+):(?:compile|runtime)\b",
    re.MULTILINE,
)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dependency_list", type=Path, help="Maven dependency:list output with includeScope=runtime")
    args = parser.parse_args()
    packages = sorted(set(COORDINATE.findall(args.dependency_list.read_text(encoding="utf-8"))))
    if not packages:
        raise RuntimeError("No runtime coordinates found")
    queries = [
        {"package": {"name": f"{group}:{artifact}", "ecosystem": "Maven"}, "version": version}
        for group, artifact, version in packages
    ]
    request = Request("https://api.osv.dev/v1/querybatch",
                      json.dumps({"queries": queries}).encode(),
                      {"Content-Type": "application/json"})
    with urlopen(request, timeout=30) as response:
        results = json.load(response)["results"]
    if len(results) != len(queries):
        raise RuntimeError("Incomplete OSV response")

    findings = 0
    for query, result in zip(queries, results, strict=True):
        advisories = result.get("vulns", [])
        if advisories:
            findings += len(advisories)
            print(f"{query['package']['name']} {query['version']}: " + ", ".join(item["id"] for item in advisories))
    print(f"OSV checked {len(queries)} Maven runtime packages. Advisory matches: {findings}.")
    return int(findings > 0)


if __name__ == "__main__":
    sys.exit(main())
