"""Check each native queue across in-place upgrades and rollbacks."""

from contextlib import closing
import sqlite3
import sys
from pathlib import Path
import xml.etree.ElementTree as ET


def index_records(tables):
    records = {}
    for key, identity in [("locations", "id"), ("events", "id"), ("geofences", "identifier")]:
        rows = tables[key]
        records[key] = {row[identity]: row for row in rows}
        if not rows or not all(records[key]) or len(records[key]) != len(rows):
            raise AssertionError(f"Missing or duplicate {key} in the persisted queue")
    if not any(not row["synced"] for row in records["locations"].values()):
        raise AssertionError("The test needs at least one unsynced location")
    if not any(row["deliveredToJS"] for row in records["events"].values()):
        raise AssertionError("The test needs an acknowledged event")
    print("Recovered", {key: len(rows) for key, rows in records.items()}, flush=True)
    return records


def verify(previous, current):
    for key, rows in previous.items():
        for identifier, row in rows.items():
            if identifier not in current[key]:
                raise AssertionError(f"Lost {key} record {identifier}")
            recovered = current[key][identifier]
            # Draining the queue can acknowledge more records, but cannot undo delivery.
            expected = dict(row)
            if key != "geofences" and recovered["deliveredToJS"]:
                expected["deliveredToJS"] = True
            if recovered != expected:
                fields = {k for k in expected.keys() | recovered.keys() if expected.get(k) != recovered.get(k)}
                raise AssertionError(f"Stored {key} payload changed for {identifier}: {sorted(fields)}")


def android_snapshot(directory):
    prefs = ET.parse(directory / "config.xml")
    if prefs.find("./boolean[@name='configured'][@value='true']") is None:
        raise AssertionError("Tracking options were lost")
    tables = {}
    uri = (directory / "snapshot.db").as_uri() + "?mode=ro"
    with closing(sqlite3.connect(uri, uri=True)) as db:
        db.row_factory = sqlite3.Row
        for name in ("background_locations", "background_events", "geofences"):
            rows = [dict(row) for row in db.execute(f"SELECT * FROM {name}")]
            if name != "geofences":
                for row in rows:
                    row["deliveredToJS"] = row.pop("delivered_to_js")
            tables[name.replace("background_", "")] = rows
    return index_records(tables)


if __name__ == "__main__":
    previous = None
    for step in ("v2", "v3", "rollback"):
        current = android_snapshot(Path(sys.argv[1]).resolve() / step)
        if previous is not None:
            verify(previous, current)
        previous = current
