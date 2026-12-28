"""Tests for skills/research/scripts/find_in_pages.py: passages and matching on page text (no network)."""
import importlib.util
import os
import re
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('find_in_pages', os.path.join(HERE, '..', 'skills', 'research', 'scripts', 'find_in_pages.py'))
fp = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fp)

PAGE = """<html><head><title>Release 3.39.0</title><style>p{color:red}</style>
<script>var x = "FULL OUTER JOIN in a script";</script></head><body>
<h1>Release notes</h1><ul><li>Add (long overdue) support for <b>RIGHT and FULL OUTER JOIN</b>.</li>
<li>Added the&nbsp;“IS DISTINCT FROM” operator.</li></ul><p>""" + ('filler words ' * 80) + """the limit is 50 certificates per week.</p></body></html>"""


class PassageTests(unittest.TestCase):
    def setUp(self):
        self.parts = fp.passages(PAGE)

    def test_one_passage_per_block_with_case_and_inline_tags_kept_together(self):
        self.assertIn('Add (long overdue) support for RIGHT and FULL OUTER JOIN.', self.parts)

    def test_entities_are_decoded_and_whitespace_collapsed(self):
        self.assertIn('Added the “IS DISTINCT FROM” operator.', self.parts)

    def test_script_and_style_text_is_not_a_passage(self):
        self.assertFalse(any('in a script' in p or 'color:red' in p for p in self.parts))

    def test_match_ignores_case_and_returns_the_whole_short_passage(self):
        got = fp.matches(self.parts, [re.compile('full outer join', re.I)])
        self.assertEqual(got, ['Add (long overdue) support for RIGHT and FULL OUTER JOIN.  [Release notes]'])

    def test_no_match_gives_nothing(self):
        self.assertEqual(fp.matches(self.parts, [re.compile('uuidv7', re.I)]), [])

    def test_long_passage_is_cut_around_the_match_and_marked(self):
        got = fp.matches(self.parts, [re.compile('50 certificates', re.I)], width=120)
        self.assertEqual(len(got), 1)
        self.assertIn('50 certificates per week.', got[0])
        self.assertTrue(got[0].endswith('[Release notes]'))
        self.assertTrue(got[0].startswith('…'))
        self.assertLessEqual(len(got[0]), 122 + len('  [Release notes]'))

    def test_limit_caps_the_passages_per_page(self):
        self.assertEqual(len(fp.matches(self.parts, [re.compile('.', re.I)], limit=2)), 2)

    def test_non_web_address_fails_without_fetching(self):
        self.assertEqual(fp.report('file:///etc/passwd', [re.compile('x')], 12, 400)[1], 'fetch failed (not a web address)')


if __name__ == '__main__':
    unittest.main()
