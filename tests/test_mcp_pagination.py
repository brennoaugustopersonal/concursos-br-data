import json
import subprocess
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


class McpPaginationStreamTest(unittest.TestCase):
    def test_multiple_pages_on_one_stdio_session(self):
        requests = [
            {"jsonrpc": "2.0", "method": "notifications/initialized"},
            {"jsonrpc": "2.0", "id": 1, "method": "tools/call",
             "params": {"name": "filtrar_editais", "arguments": {"limit": 1}}},
            {"jsonrpc": "2.0", "id": 2, "method": "tools/call",
             "params": {"name": "filtrar_editais", "arguments": {"limit": 1, "offset": 1}}},
        ]
        result = subprocess.run(
            ["node", str(ROOT / "mcp" / "server.mjs")],
            input="".join(json.dumps(request) + "\n" for request in requests),
            capture_output=True, text=True, encoding="utf-8", check=True, timeout=10,
        )
        responses = [json.loads(line) for line in result.stdout.splitlines()]
        self.assertEqual([response["id"] for response in responses], [1, 2])
        pages = [json.loads(response["result"]["content"][0]["text"]) for response in responses]
        self.assertEqual(pages[0]["total"], pages[1]["total"])
        self.assertEqual([len(page["editais"]) for page in pages], [1, 1])
        self.assertNotEqual(pages[0]["editais"][0]["id"], pages[1]["editais"][0]["id"])


if __name__ == "__main__":
    unittest.main()
