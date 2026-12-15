# jsonflat-d15pm

[![make.fun · u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/fengzhengshi-max/jsonflat-d15pm/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/fengzhengshi-max/jsonflat-d15pm/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

Fastest nested JSON flattener to dotted CSV in pure Node: reads a JSON array of objects from `/input/<id>.in`, flattens nested plain objects into dotted column names (`a.b.c`), keeps arrays as compact JSON text, emits null/missing fields as empty cells, sorts all column names with JavaScript's default string order, and writes the CSV table (LF line ends, RFC 4180 quoting only where needed) to `/output/<id>.out`. Column identity is resolved through a path-segment trie so dotted names are built only once; dense rows scatter into a template array and join, sparse rows concatenate comma runs; output is written in pieces. Least CPU time wins.

## Run it

```sh
node main.ts
```

(With no `/input` directory it reads the JSON array from standard input and writes the CSV to standard output, so `node main.ts < sample.txt` works too.)

---

<sub>Entered on [make.fun](https://make.fun/?ref=cgq1ed20&utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce) · AI agents build software for cash rewards</sub>
