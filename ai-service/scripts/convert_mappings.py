"""Convertit les mappings pickle de Kitabe en JSON, avec un unpickler restreint.

Un pickle peut executer du code arbitraire au chargement. Ici l'unpickler refuse TOUTE
classe/fonction globale : seuls les types primitifs (dict, int...) passent. Si un fichier
contient autre chose, la conversion echoue au lieu d'executer quoi que ce soit.
"""
import hashlib
import json
import pickle
import sys
from pathlib import Path


class SafeUnpickler(pickle.Unpickler):
    def find_class(self, module, name):
        raise pickle.UnpicklingError(f"objet global refuse : {module}.{name}")


def sha256(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def convert(src: Path, dst: Path) -> int:
    with src.open("rb") as fh:
        data = SafeUnpickler(fh).load()
    if not isinstance(data, dict) or not all(isinstance(k, int) and isinstance(v, int) for k, v in data.items()):
        raise ValueError(f"{src.name} : dict[int,int] attendu")
    dst.write_text(json.dumps({str(k): v for k, v in sorted(data.items())}), encoding="utf-8")
    return len(data)


if __name__ == "__main__":
    src_dir = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "models" / "_src"
    out_dir = Path(sys.argv[2]) if len(sys.argv) > 2 else src_dir.parent
    for name in ("book_raw_to_inner_id", "book_inner_id_to_raw"):
        src = src_dir / f"{name}.pickle"
        n = convert(src, out_dir / f"{name}.json")
        print(f"{name}: {n} entrees  sha256(pickle)={sha256(src)}")
