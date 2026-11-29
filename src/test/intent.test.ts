import { describe, expect, it } from "vitest";
import { buildIntent, confirmationCommand, ruleIntent, taskLink } from "@/lib/intent";

describe("Everyday assistance", () => {
  it("keeps location sharing as its own action", () => {
    expect(ruleIntent("bete ko location bhejo", "hi-IN").action).toBe("share_location");
  });
  it("does not convert ordinary messages into location sharing", () => {
    const result = ruleIntent("bete ko message bhejo ki main ghar aa gaya", "hi-IN");
    expect(result.action).toBe("send_message");
    expect(result.details).toBe("main ghar aa gaya");
  });
  it("asks for a missing message before preparing it", () => {
    expect(ruleIntent("message my son", "en-IN").needsClarification).toBe(true);
  });
  it("fills a message body on clarification", () => {
    const result = ruleIntent("main ghar aa gaya", "hi-IN", { action: "send_message", recipient: "son" });
    expect(result.details).toBe("main ghar aa gaya");
    expect(result.needsClarification).toBe(false);
  });
  it("supports family calls without requiring message content", () => {
    const result = ruleIntent("beti ko call karo", "hi-IN");
    expect(result.action).toBe("call");
    expect(result.recipient).toBe("daughter");
    expect(result.needsClarification).toBe(false);
  });
  it("supports destinations and safely encodes external links", () => {
    const result = ruleIntent("directions to New Delhi railway station", "en-IN");
    expect(taskLink(result)).toBe("https://www.google.com/maps/dir/?api=1&destination=New%20Delhi%20railway%20station");
  });
  it("supports web searches", () => {
    expect(taskLink(ruleIntent("search for dal recipe", "en-IN"))).toBe("https://www.google.com/search?q=dal%20recipe");
  });
  it("supports general questions rather than rejecting non-location topics", () => {
    expect(ruleIntent("UPI kya hota hai", "hi-IN").action).toBe("answer");
  });
  it("new explicit tasks replace previous location context", () => {
    const result = ruleIntent("beti ko call karo", "hi-IN", { action: "share_location", recipient: "son" });
    expect(result.action).toBe("call");
    expect(result.recipient).toBe("daughter");
  });
  it("accepts explicit spoken consent and cancellation, never an unrelated sentence", () => {
    expect(confirmationCommand("हाँ" )).toBe("yes");
    expect(confirmationCommand("नहीं भेजो")).toBe("no");
    expect(confirmationCommand("what is UPI")).toBeNull();
  });
  it("does not expose external links for incomplete tasks", () => {
    expect(taskLink(buildIntent("directions", null, "en-IN"))).toBeNull();
  });
});