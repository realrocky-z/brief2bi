"""Synthetic metric counterexamples, not an LLM benchmark."""
import sqlite3

cases = {
    "retry": ([(1, "ok"), (2, "fail"), (2, "ok")], 1.0),
    "unpaid": ([(1, "ok"), (2, "fail")], 0.5),
    "replayed_success": ([(1, "ok"), (1, "ok"), (2, "fail")], 0.5),
    "empty": ([], None),
}
queries = {
    "attempt_rate": "SELECT avg(status='ok') FROM attempts",
    "success_only": "SELECT avg(status='ok') FROM attempts WHERE status='ok'",
    "order_rate": """WITH per_order AS (
        SELECT order_id, max(status='ok') AS paid FROM attempts GROUP BY order_id
    ) SELECT avg(paid) FROM per_order""",
}


def main():
    hits = dict.fromkeys(queries, 0)
    for name, (rows, expected) in cases.items():
        db = sqlite3.connect(":memory:")
        db.execute("CREATE TABLE attempts(order_id INTEGER, status TEXT)")
        db.executemany("INSERT INTO attempts VALUES (?,?)", rows)
        for key, sql in queries.items():
            actual = db.execute(sql).fetchone()[0]
            hits[key] += actual == expected
            print(name, key, actual, "expected", expected)
        db.close()
    assert hits == dict(attempt_rate=2, success_only=2, order_rate=4), hits
    print(hits)


if __name__ == "__main__":
    main()
