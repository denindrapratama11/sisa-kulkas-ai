import json
import unittest
from test_chef import client, ROOT
from main import merge_detections
from types import SimpleNamespace
from unittest.mock import Mock

class Catalog(unittest.TestCase):
    def test_scanner_requires_spatial_agreement(self):
        def result(*items):
            boxes = Mock()
            boxes.cls.tolist.return_value = [0] * len(items)
            boxes.conf.tolist.return_value = [s for s, _ in items]
            boxes.xyxyn.tolist.return_value = [b for _, b in items]
            return SimpleNamespace(names=['wortel'], boxes=boxes)

        left, right = [0,0,.3,.4], [.6,.5,1,1]
        first = result((.55,left))
        second = result((.48,right))
        self.assertFalse(merge_detections([first,second]))
        self.assertFalse(merge_detections([result((.5,left),(.5,left))]))
        paired = result((.55,left),(.51,[.61,.5,1,1]))
        self.assertEqual(merge_detections([paired,second])['wortel']['confidence'],.51)
        self.assertIn('wortel',merge_detections([result((.60,left))]))

    def test_sources_and_fields(self):
        rows=json.loads((ROOT/'backend/recipes.json').read_text(encoding='utf8'))
        ids={r['id'] for r in rows}
        self.assertEqual(len(rows),len(ids))
        self.assertTrue({16,28,40,72} <= ids)
        self.assertEqual(len(rows),len({r['slug'] for r in rows}))
        for row in rows:
            self.assertTrue((ROOT/row['photo'].lstrip('/')).is_file())
            self.assertTrue(row['ingredient_tags'])
            self.assertIn('ingredient_groups',row)

    def test_live_recommendation(self):
        result=client.post('/api/recommend',json={'ingredients':['kangkung']}).json()['results']
        self.assertTrue(result)
        score=next(r for r in result if r['id']==72)['match_score']
        self.assertEqual(score['matched_ingredients'],['kangkung'])
        self.assertEqual(score['percentage'],50)
        self.assertEqual(len(score['missing_ingredients']),1)

    def test_combinations_first(self):
        for items,best in [(['tempe','telur','tahu'],2),(['telur','tahu','wortel'],3),
                           (['ayam','tempe','tahu'],3),(['telur','telur ayam'],1)]:
            result=client.post('/api/recommend',json={'ingredients':items}).json()['results']
            hits=[r['match_score']['matched_count'] for r in result]
            self.assertEqual(hits[0],best)
            self.assertEqual(hits,sorted(hits,reverse=True))
            self.assertTrue(all(hits))
