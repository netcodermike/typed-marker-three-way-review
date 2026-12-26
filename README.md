# Typed Marker Three-Way Review

Compare each key in a synthetic base marker manifest and two edited versions to identify compatible changes and conflicts.

![Output from the bundled sample run](docs/demo.webp)

## Run

Use Node.js 24 or newer with built-in TypeScript support.

```sh
node app.ts sample.json
```

Each of base, left, and right maps stable marker IDs to a positive line number and a label. An absent ID represents deletion. A single-side edit or an agreed edit is merged, and incompatible changes are listed with all three original values. Resolve those entries separately before using the merged marker table.

Run `python check.py` with Python 3.11 or newer to verify the sample and invalid-input behavior.

## --conflicts-only

Review three versions of line markers and filter the change list to unresolved conflicts while retaining the automatic merge.
