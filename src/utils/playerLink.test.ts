import assert from "node:assert/strict";
import test from "node:test";
import { cleanAddress } from "./playerLink.ts";

test("a public address is tidied up, and nonsense is refused", () => {
  const address = "https://pc.tail1.ts.net:8443";
  assert.equal(cleanAddress(" pc.tail1.ts.net:8443/ "), address);
  assert.equal(cleanAddress(`${address}/abc/`), address);
  assert.equal(cleanAddress("http://192.168.1.5:80"), "http://192.168.1.5");
  for (const wrong of ["", "hello", "my party", "javascript:alert(1)"]) {
    assert.equal(cleanAddress(wrong), null, wrong);
  }
});
