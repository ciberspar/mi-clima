import assert from "node:assert/strict";
import { test } from "node:test";
import {
  extraerBearerToken,
  hashAccessToken,
  ubicacionRegistrada
} from "./access-token.mjs";

const token = "a".repeat(64);

test("extracts only well-formed bearer tokens from authorization headers", () => {
  assert.equal(
    extraerBearerToken({
      headers: new Headers({ authorization: `Bearer ${token}` })
    }),
    token
  );
  assert.equal(
    extraerBearerToken({
      headers: new Headers({ authorization: `Bearer ${token.toUpperCase()}` })
    }),
    null
  );
  assert.equal(extraerBearerToken({ headers: new Headers() }), null);
});

test("hashes access tokens deterministically", () => {
  assert.match(hashAccessToken(token), /^[a-f0-9]{64}$/);
  assert.equal(hashAccessToken(token), hashAccessToken(token));
  assert.notEqual(hashAccessToken(token), hashAccessToken("b".repeat(64)));
});

test("allows only registered locations at the storage precision", () => {
  const device = {
    locations: [{ latitude: -31.42124, longitude: -64.18494 }]
  };
  assert.equal(ubicacionRegistrada(device, -31.4212, -64.1849), true);
  assert.equal(ubicacionRegistrada(device, -34.6037, -58.3816), false);
  assert.equal(
    ubicacionRegistrada(
      { latitude: -31.42124, longitude: -64.18494 },
      -31.4212,
      -64.1849
    ),
    true
  );
});
