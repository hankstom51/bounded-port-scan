# bounded-port-scan

Bounded port scanner for checking a small range on one host. It keeps a fixed number of probes in flight and prints open ports as they are found.

```sh
node --experimental-strip-types src/cli.ts 127.0.0.1 --ports 8000-8100 --concurrency 32
```

Run the tests with:

```sh
npm test
```
