#!/usr/bin/env python3
"""Strict post-Maven quality gate. Run after clean verify, never on stale reports."""
import argparse
from pathlib import Path
import sys
import xml.etree.ElementTree as ET


def check_reports(target: Path) -> int:
    reports = sorted(target.glob('surefire-reports/TEST-*.xml'))
    if not reports:
        raise ValueError('No Surefire XML reports: unit tests not verified')
    reports += sorted(target.glob('failsafe-reports/TEST-*.xml'))
    total = 0
    for path in reports:
        root = ET.parse(path).getroot()
        if root.tag != 'testsuite':
            raise ValueError(f'{path}: unexpected XML structure')
        counts = {key: int(root.attrib[key]) for key in ('tests', 'failures', 'errors', 'skipped')}
        cases = root.findall('testcase')
        if counts['tests'] <= 0 or len(cases) != counts['tests']:
            raise ValueError(f'{path}: empty or incomplete suite')
        if any(counts[key] != 0 for key in ('failures', 'errors', 'skipped')):
            raise ValueError(f'{path}: suite not fully green: {counts}')
        if any(case.find(tag) is not None for case in cases for tag in ('failure', 'error', 'skipped', 'flakyFailure', 'flakyError', 'rerunFailure', 'rerunError')):
            raise ValueError(f'{path}: failed, skipped or retried test case')
        total += counts['tests']
    return total


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('target', type=Path)
    args = parser.parse_args()
    try:
        count = check_reports(args.target)
    except (ValueError, KeyError, OSError, ET.ParseError) as exc:
        print(f'QUALITY FAIL: {exc}', file=sys.stderr)
        return 1
    print(f'QUALITY PASS: {count}/{count} JUnit cases; zero failures, errors, skips or flaky retries.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
