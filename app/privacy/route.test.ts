import { describe, expect, it } from "vitest";
import { GET, HEAD, privacyLocation } from "./route";

describe("/privacy", () => {
  it("位置落在法律頁的隱私段落", () => {
    expect(privacyLocation("https://carcarplayground.com/privacy")).toBe(
      "https://carcarplayground.com/legal#privacy",
    );
    expect(privacyLocation("http://localhost:3000/privacy?from=footer")).toBe(
      "http://localhost:3000/legal#privacy",
    );
  });

  it("GET 與 HEAD 都 308 轉址，片段留在 Location", () => {
    for (const respond of [GET, HEAD]) {
      const response = respond(new Request("https://carcarplayground.com/privacy"));
      expect(response.status).toBe(308);
      expect(response.headers.get("location")).toBe(
        "https://carcarplayground.com/legal#privacy",
      );
    }
  });
});
