import argparse
import unittest

from stack_contract import review_origin


class ReviewOriginTest(unittest.TestCase):
    def test_loopback_and_private_ipv4_origins_are_accepted(self):
        for value in ('http://localhost:4200', 'http://127.0.0.1:4200', 'http://192.168.1.16:4200', 'http://10.1.2.3:4200', 'http://172.31.2.3:4200'):
            with self.subTest(value=value):
                self.assertEqual(review_origin(value), value)

    def test_public_hostnames_addresses_and_non_origin_urls_are_rejected(self):
        for value in ('https://192.168.1.16:4200', 'http://8.8.8.8:4200', 'http://example.com:4200', 'http://192.168.1.16:4200/path', 'http://192.168.1.16'):
            with self.subTest(value=value):
                with self.assertRaises(argparse.ArgumentTypeError):
                    review_origin(value)


if __name__ == '__main__':
    unittest.main()
