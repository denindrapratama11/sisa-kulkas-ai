import unittest
from ai_service.recipes_data import canonical, recommend


class Bahan(unittest.TestCase):
    def test_alias(self):
        self.assertEqual(canonical(" Telur  Ayam "), "telur")

    def test_spasi(self):
        self.assertEqual(canonical("bawang\t putih"), "bawang putih")

    def test_hitung(self):
        rows = recommend(["kol", "kubis"], [{"ingredient_tags": ["kol", "wortel"]}])
        score = rows[0]["match_score"]
        self.assertEqual(score["matched_count"], 1)
        self.assertEqual(score["percentage"], 50)
        self.assertEqual(score["missing_ingredients"], ["wortel"])

    def test_urutan(self):
        rows = recommend(["tahu", "telur"], [
            {"ingredient_tags": ["tahu"]}, {"ingredient_tags": ["tahu", "telur"]}])
        self.assertEqual([r["match_score"]["matched_count"] for r in rows], [2, 1])
