import { expect, it } from "bun:test";
import { escapeEmailHtml } from "./email-html";
it("does not let upstream model names inject email markup", () => {
  expect(escapeEmailHtml('<img src=x onerror="run()">')).toBe("&lt;img src=x onerror=&quot;run()&quot;&gt;");
});