"""Stampa la sezione di CHANGELOG.md di una versione. Uso: python3 scripts/changelog.py 1.2.0"""
import re
import sys
from pathlib import Path

version = sys.argv[1]
text = Path("CHANGELOG.md").read_text(encoding="utf-8")
match = re.search(rf"^## {re.escape(version)}[ \t]*\n(.*?)(?=^## |\Z)", text, re.M | re.S)
notes = match.group(1).strip() if match else ""
if not notes:
    sys.exit(f"CHANGELOG.md: manca la sezione '## {version}'")
sys.stdout.reconfigure(encoding="utf-8")
print(notes)
