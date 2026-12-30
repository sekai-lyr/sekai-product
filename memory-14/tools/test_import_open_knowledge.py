import bz2
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import import_open_knowledge as importer


class ImportKnowledgeTest(unittest.TestCase):
    def test_wiki_cleanup_keeps_destination_and_listing_text(self):
        text = "==游览==\n[[西湖|杭州西湖]]\n{{see|name=断桥|content=湖畔景点}}\n{{pagebanner|photo.jpg}}"
        cleaned = importer.clean_wikitext(text)
        self.assertIn("杭州西湖", cleaned)
        self.assertIn("断桥", cleaned)
        self.assertIn("湖畔景点", cleaned)
        self.assertNotIn("photo.jpg", cleaned)
        self.assertNotIn("{{", cleaned)

    def test_imported_records_are_not_marked_individually_verified(self):
        record = importer.document("one", "标题", ["标题", "标题"], "正文", "https://example.org", "CC-BY-SA-4.0")
        self.assertEqual("community-import", record["reviewStatus"])
        self.assertEqual(["标题"], record["keywords"])
        self.assertEqual("CC-BY-SA-4.0", record["license"])

    def test_page_keywords_cover_headings_and_listing_names(self):
        raw = "==观光==\n{{see|name=大三巴牌坊|content=教堂遗址}}\n==飲食==\n"
        keywords = importer.page_keywords(raw, "澳門")
        self.assertIn("大三巴牌坊", keywords)
        self.assertIn("观光", keywords)
        self.assertIn("澳门", keywords)  # 标题已折成简体

    def test_travel_text_is_folded_to_simplified(self):
        if importer.zhconv is None:
            self.skipTest("zhconv 未安装，跳过简繁折叠用例")
        folded = importer.to_simplified("臺北與澳門的國際機場")
        self.assertEqual("台北与澳门的国际机场", folded)

    def test_travel_skips_redirects_and_retains_revision_attribution(self):
        with tempfile.TemporaryDirectory() as temporary:
            path = Path(temporary) / "travel.bz2"
            text = "西湖文化背景。" * 40
            xml = f'''<mediawiki xmlns="http://www.mediawiki.org/xml/export-0.11/">
              <page><title>杭州</title><ns>0</ns><id>1</id><revision><id>9</id>
              <timestamp>2026-11-01T00:00:00Z</timestamp><text>{text}</text></revision></page>
              <page><title>别名</title><ns>0</ns><id>2</id><redirect title="杭州"/>
              <revision><id>10</id><text>{text}</text></revision></page></mediawiki>'''
            path.write_bytes(bz2.compress(xml.encode()))
            with patch.object(importer, "snapshot", return_value=path):
                documents = importer.travel_documents()
            self.assertEqual(1, len(documents))
            self.assertIn("oldid=9", documents[0]["source"])
            self.assertIn("action=history", documents[0]["content"])
            self.assertIn("CC BY-SA 4.0", documents[0]["content"])


if __name__ == "__main__":
    unittest.main()
