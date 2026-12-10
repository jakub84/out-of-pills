import { describe, expect, it } from "vitest";

import { validateEmail, validatePassword, validatePasswordConfirmation } from "@/lib/auth/validation";

describe("validateEmail", () => {
  it("requires a valid address", () => {
    expect(validateEmail("a@b.co", "en")).toBeUndefined();
    expect(validateEmail("", "en")).toBe("Enter your email address");
    expect(validateEmail("a@b", "en")).toBe("Enter a valid email address");
  });

  it("explains the error in Polish", () => {
    expect(validateEmail("", "pl")).toBe("Wpisz swój adres e-mail");
    expect(validateEmail("a@b", "pl")).toBe("Wpisz poprawny adres e-mail");
  });
});

describe("validatePassword", () => {
  it("requires 8 characters with a letter and a digit", () => {
    expect(validatePassword("abcdefg1", "en")).toBeUndefined();
    expect(validatePassword("", "en")).toBe("Enter a password");
    expect(validatePassword("abcdefgh", "en")).toBe(
      "Use at least 8 characters with at least one letter and one digit",
    );
  });

  it("explains the policy in Polish", () => {
    expect(validatePassword("", "pl")).toBe("Wpisz hasło");
    expect(validatePassword("abc1", "pl")).toBe(
      "Użyj co najmniej 8 znaków, w tym co najmniej jednej litery i jednej cyfry",
    );
  });
});

describe("validatePasswordConfirmation", () => {
  it("requires the same password", () => {
    expect(validatePasswordConfirmation("abcdefg1", "abcdefg1", "en")).toBeUndefined();
    expect(validatePasswordConfirmation("abcdefg1", "", "en")).toBe("Confirm your new password");
    expect(validatePasswordConfirmation("abcdefg1", "abcdefg2", "en")).toBe("Passwords do not match");
  });

  it("explains the error in Polish", () => {
    expect(validatePasswordConfirmation("abcdefg1", "", "pl")).toBe("Potwierdź nowe hasło");
    expect(validatePasswordConfirmation("abcdefg1", "abcdefg2", "pl")).toBe("Hasła nie są takie same");
  });
});
