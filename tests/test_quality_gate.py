import tempfile
from pathlib import Path
import unittest
from scripts.check_junit_reports import check_reports


class StrictJUnitTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.addCleanup(self.tmp.cleanup)

    def write(self, *, tests=1, failures=0, errors=0, skipped=0, body='<testcase name="example"/>', directory='surefire-reports'):
        dest = self.root / directory
        dest.mkdir(exist_ok=True)
        (dest / 'TEST-example.xml').write_text(f'<testsuite tests="{tests}" failures="{failures}" errors="{errors}" skipped="{skipped}">{body}</testsuite>')

    def test_green(self):
        self.write()
        self.assertEqual(check_reports(self.root), 1)

    def test_no_reports(self):
        with self.assertRaises(ValueError): check_reports(self.root)

    def test_skipped(self):
        self.write(skipped=1, body='<testcase name="example"><skipped/></testcase>')
        with self.assertRaises(ValueError): check_reports(self.root)

    def test_failure_and_error(self):
        for flag in ('failures', 'errors'):
            self.write(**{flag: 1})
            with self.assertRaises(ValueError): check_reports(self.root)

    def test_zero_or_incomplete(self):
        for count in (0, 2):
            self.write(tests=count)
            with self.assertRaises(ValueError): check_reports(self.root)

    def test_flaky_and_inconsistent(self):
        for tag in ('flakyFailure', 'skipped', 'error'):
            self.write(body=f'<testcase name="example"><{tag}/></testcase>')
            with self.assertRaises(ValueError): check_reports(self.root)

    def test_failsafe_failure_blocks_release(self):
        self.write()
        self.write(directory='failsafe-reports', failures=1)
        with self.assertRaises(ValueError): check_reports(self.root)
