import test from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import optionalVerifyJWT from "./optionalVerifyJWT.middleware.js";

process.env.JWT_SECRET_KEY = "optional-jwt-test-secret";

const invokeMiddleware = (token) => {
  const req = {
    headers: token ? { authorization: `Bearer ${token}` } : {},
    cookies: {},
  };
  let nextCalled = false;

  optionalVerifyJWT(req, {}, () => {
    nextCalled = true;
  });

  return { req, nextCalled };
};

test("allows a guest reservation request without a token", () => {
  const { req, nextCalled } = invokeMiddleware(undefined);

  assert.equal(nextCalled, true);
  assert.equal(req.user, undefined);
});

test("attaches the user when a valid token is provided", () => {
  const token = jwt.sign({ userId: "user-123" }, process.env.JWT_SECRET_KEY);
  const { req, nextCalled } = invokeMiddleware(token);

  assert.equal(nextCalled, true);
  assert.equal(req.user.userId, "user-123");
});

test("allows guest booking when a provided token is invalid", () => {
  const { req, nextCalled } = invokeMiddleware("invalid-token");

  assert.equal(nextCalled, true);
  assert.equal(req.user, undefined);
});