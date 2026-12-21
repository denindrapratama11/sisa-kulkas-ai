import json
import unittest
from test_chef import client, ROOT

class Catalog(unittest.TestCase):
    def test_sources_and_fields(self):
        rows=json.loads((ROOT/'backend/recipes.json').read_text(encoding='utf8'))
        ids={r['id'] for r in rows}
        self.assertTrue(set(range(1,19)) <= ids)
        self.assertEqual(len(rows),len({r['slug'] for r in rows}))
        for row in rows:
            self.assertTrue((ROOT/row['photo'].lstrip('/')).is_file())
            self.assertTrue(row['ingredient_tags'])
            self.assertIn('ingredient_groups',row)

    def test_live_recommendation(self):
        result=client.post('/api/recommend',json={'ingredients':['kangkung']}).json()['results']
        self.assertTrue(result)
        score=next(r for r in result if r['id']==1)['match_score']
        self.assertEqual(score['matched_ingredients'],['kangkung'])
        self.assertEqual(score['percentage'],25)
        self.assertEqual(len(score['missing_ingredients']),3)
