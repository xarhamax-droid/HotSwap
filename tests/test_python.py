import hashlib
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from python import hotswap as hs


class Conversion(unittest.TestCase):
    def test_resolve_and_save(self):
        data = b"verified"
        file = dict(filename="new.jar", url="https://cdn.modrinth.com/new.jar",
                    hashes={"sha512": hashlib.sha512(data).hexdigest()})
        release = dict(game_versions=["1.21"], loaders=["fabric"], version_type="release",
                       date_published="2025-01-01", files=[file])
        versions = [dict(release, loaders=["forge"]), dict(release, version_type="beta",
                    files=[dict(file, filename="beta.jar")]), release]
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            source = folder / "old.jar"
            source.write_bytes(b"source")
            responses = [{"project_id": "id"}, {"project_type": "mod"}, versions]
            with patch.object(hs, "api", side_effect=responses):
                self.assertEqual(hs.resolve(source, "mods", "1.21", "fabric"), file)
            with self.assertRaises(ValueError):
                hs.choose(versions, "1.20", "fabric", ".jar")
            with patch.object(hs, "fetch", return_value=b"bad"):
                with self.assertRaises(ValueError):
                    hs.save(file, folder)
            self.assertFalse((folder / "new.jar").exists())
            with patch.object(hs, "fetch", return_value=data):
                hs.save(file, folder)
                with self.assertRaises(FileExistsError):
                    hs.save(file, folder)
            self.assertEqual(source.read_bytes(), b"source")
            self.assertEqual((folder / "new.jar").read_bytes(), data)
