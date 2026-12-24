"""Krishi Saathi intent API. Python 3.10+, dependency free."""
import json
import math
import os
import re
import secrets
import unicodedata
from collections import Counter
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

EXAMPLES = json.loads(Path(__file__).with_name("intents.json").read_text(encoding="utf8"))
TOKEN = os.environ.get("KRISHI_TOKEN") or secrets.token_urlsafe(12)


def features(text):
    result = set()
    for word in re.findall(r"[a-z0-9\u0900-\u097f]+", unicodedata.normalize("NFC", text.lower())):
        if word in {"माझा","माझी","माझ्या","किती","मला","आहे","आहेत","काय","the","my","is","are","what","how","much","maza","kiti"}:
            continue
        result.add("=" + word)
        word = "^" + word + "$"
        result.update(word[i:i+3] for i in range(len(word)-2))
    return result


SAMPLES = [(label, features(x)) for label, rows in EXAMPLES.items() for x in rows]
DF = Counter(term for _, row in SAMPLES for term in row)
WEIGHTS = {term: (1 + math.log((1+len(SAMPLES))/(1+freq)))**2 for term, freq in DF.items()}


def classify(text):
    if re.search(r"disease|pesticide|medicine|diagnos|रोग|औषध|फवारणी|विष|कीटक",text,re.I):
        return "unknown"
    query = features(text)
    def mass(terms):
        return sum(WEIGHTS.get(t, 16) for t in terms)
    size = mass(query)
    if not size:
        return "unknown"
    scores = {}
    for label, row in SAMPLES:
        score = mass(row & query) / math.sqrt(size * mass(row))
        scores[label] = max(score, scores.get(label, 0))
    first, second = sorted(scores, key=scores.get, reverse=True)[:2]
    if scores[first] < .42 or scores[first] - scores[second] < .06:
        return "unknown"
    return first


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def respond(self, status, obj):
        data = json.dumps(obj).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path == "/health":
            return self.respond(200, {"status":"ok","model":"tfidf-1nn-v1"})
        self.respond(404, {})

    def do_POST(self):
        if self.path != "/v1/ask":
            return self.respond(404, {})
        if not secrets.compare_digest(self.headers.get("Authorization","").encode(), ("Bearer "+TOKEN).encode()):
            return self.respond(401, {})
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 8192:
                raise ValueError()
            q = json.loads(self.rfile.read(size))["question"]
            if not isinstance(q,str) or not 0 < len(q.strip()) <= 400:
                raise ValueError()
        except (ValueError, KeyError, TypeError, RecursionError):
            return self.respond(400, {})
        self.respond(200, {"intent":classify(q), "model":"tfidf-1nn-v1"})


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1",8765), Handler)
    print("Krishi Saathi | http://127.0.0.1:8765/health",flush=True)
    if not os.environ.get("KRISHI_TOKEN"):
        print("Session code:", TOKEN,flush=True)
    server.serve_forever()
