/// <reference types="Cypress" />

describe("/contributions behaviour", () => {
  "use strict";

  before(() => {
    cy.dbReset();
  });

  afterEach(() => {
    cy.visitPage("/logout");
  });

  it("Should redirect if the user has not logged in", () => {
    cy.visitPage("/contributions");
    cy.url().should("include", "login");
  });

  it("Should be accesible for a logged user", () => {
    cy.userSignIn();
    cy.visitPage("/contributions");
    cy.url().should("include", "contributions");
  });

  it("Should be a table with several inputs", () => {
    cy.userSignIn();
    cy.visitPage("/contributions");
    cy.get("table")
      .find("input")
      .should("have.length", 3);
  });

  it("Should input be modified", () => {
    const value = "12";
    cy.userSignIn();
    cy.visitPage("/contributions");
    cy.get("table")
      .find("input")
      .first()
      .clear()
      .type(value);

    cy.get("button[type='submit']")
      .click();

    cy.get("tbody > tr > td")
      .eq(1)
      .contains(`${value} %`);

    cy.get(".alert-success")
      .should("be.visible");

    cy.url().should("include", "contributions");
  });

  // Security regression tests: verify CWE-94 code injection is NOT possible
  // (previously eval() was used; now parseInt() is used, which cannot execute code)

  it("Should reject JavaScript expression injection in preTax field", () => {
    // An attacker might try to inject JS expressions that eval() would execute.
    // parseInt() returns NaN for non-numeric strings, triggering the validation error.
    cy.userSignIn();
    cy.visitPage("/contributions");

    cy.get("table").find("input").eq(0).clear().type("1+1");
    cy.get("table").find("input").eq(1).clear().type("5");
    cy.get("table").find("input").eq(2).clear().type("5");

    cy.get("button[type='submit']").click();

    // The contribution update should fail with a validation error, not succeed
    cy.get(".alert-danger, .alert-error, [class*='error'], [class*='danger']")
      .should("be.visible");

    // Success alert must NOT appear
    cy.get(".alert-success").should("not.exist");
  });

  it("Should reject JavaScript expression injection in afterTax field", () => {
    cy.userSignIn();
    cy.visitPage("/contributions");

    cy.get("table").find("input").eq(0).clear().type("5");
    cy.get("table").find("input").eq(1).clear().type("2+3");
    cy.get("table").find("input").eq(2).clear().type("5");

    cy.get("button[type='submit']").click();

    cy.get(".alert-danger, .alert-error, [class*='error'], [class*='danger']")
      .should("be.visible");

    cy.get(".alert-success").should("not.exist");
  });

  it("Should reject JavaScript expression injection in roth field", () => {
    cy.userSignIn();
    cy.visitPage("/contributions");

    cy.get("table").find("input").eq(0).clear().type("5");
    cy.get("table").find("input").eq(1).clear().type("5");
    cy.get("table").find("input").eq(2).clear().type("2+3");

    cy.get("button[type='submit']").click();

    cy.get(".alert-danger, .alert-error, [class*='error'], [class*='danger']")
      .should("be.visible");

    cy.get(".alert-success").should("not.exist");
  });

  it("Should reject function call injection attempt", () => {
    // Attempting to inject a function call — eval() would execute it, parseInt() won't
    cy.userSignIn();
    cy.visitPage("/contributions");

    cy.get("table").find("input").eq(0).clear().type("parseInt('10')");
    cy.get("table").find("input").eq(1).clear().type("5");
    cy.get("table").find("input").eq(2).clear().type("5");

    cy.get("button[type='submit']").click();

    cy.get(".alert-danger, .alert-error, [class*='error'], [class*='danger']")
      .should("be.visible");

    cy.get(".alert-success").should("not.exist");
  });

  it("Should reject negative number input", () => {
    cy.userSignIn();
    cy.visitPage("/contributions");

    cy.get("table").find("input").eq(0).clear().type("-1");
    cy.get("table").find("input").eq(1).clear().type("5");
    cy.get("table").find("input").eq(2).clear().type("5");

    cy.get("button[type='submit']").click();

    cy.get(".alert-danger, .alert-error, [class*='error'], [class*='danger']")
      .should("be.visible");

    cy.get(".alert-success").should("not.exist");
  });

  it("Should reject total contributions exceeding 30%", () => {
    cy.userSignIn();
    cy.visitPage("/contributions");

    cy.get("table").find("input").eq(0).clear().type("15");
    cy.get("table").find("input").eq(1).clear().type("10");
    cy.get("table").find("input").eq(2).clear().type("10");

    cy.get("button[type='submit']").click();

    cy.get(".alert-danger, .alert-error, [class*='error'], [class*='danger']")
      .should("be.visible");

    cy.get(".alert-success").should("not.exist");
  });

  it("Should accept valid contribution percentages that total at most 30%", () => {
    cy.userSignIn();
    cy.visitPage("/contributions");

    cy.get("table").find("input").eq(0).clear().type("10");
    cy.get("table").find("input").eq(1).clear().type("10");
    cy.get("table").find("input").eq(2).clear().type("10");

    cy.get("button[type='submit']").click();

    cy.get(".alert-success").should("be.visible");
    cy.url().should("include", "contributions");
  });

  it("Should accept zero as a valid contribution value", () => {
    cy.userSignIn();
    cy.visitPage("/contributions");

    cy.get("table").find("input").eq(0).clear().type("0");
    cy.get("table").find("input").eq(1).clear().type("0");
    cy.get("table").find("input").eq(2).clear().type("0");

    cy.get("button[type='submit']").click();

    cy.get(".alert-success").should("be.visible");
  });

  it("Should reject non-numeric string input", () => {
    cy.userSignIn();
    cy.visitPage("/contributions");

    cy.get("table").find("input").eq(0).clear().type("abc");
    cy.get("table").find("input").eq(1).clear().type("5");
    cy.get("table").find("input").eq(2).clear().type("5");

    cy.get("button[type='submit']").click();

    cy.get(".alert-danger, .alert-error, [class*='error'], [class*='danger']")
      .should("be.visible");

    cy.get(".alert-success").should("not.exist");
  });
});
