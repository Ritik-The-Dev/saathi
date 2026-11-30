import { describe, expect, it } from "vitest";
import { DEVICE_GOALS, GOALS, buildIntent, namedLanguage, parseAmount, ruleIntent, type Goal } from "@/lib/intent";
import { SCREENS } from "@/lib/phone";
import { SCRIPTS, guideVars, interpolate, planScript, scriptFor, stepText } from "@/lib/guide";

describe("Whole-phone intent detection", () => {
  it("recognises a phone language change instead of a message", () => {
    const result = ruleIntent("mera phone ki bhasha hindi kar do", "hi-IN");
    expect(result.goal).toBe("change_language");
    expect(result.action).toBe("device_task");
    expect(result.app).toBe("settings");
    expect(result.details).toBe("हिन्दी");
  });

  it("recognises an English language change and the named language", () => {
    const result = ruleIntent("change the phone language to Tamil", "en-IN");
    expect(result.goal).toBe("change_language");
    expect(result.details).toBe("தமிழ்");
    expect(namedLanguage("change the phone language to Tamil")).toBe("தமிழ்");
  });

  it("recognises bigger text in Settings", () => {
    const result = ruleIntent("akshar bada kar do", "hi-IN");
    expect(result.goal).toBe("change_font_size");
    expect(result.details).toBe("large");
  });

  it("recognises a UPI payment and the rupee amount", () => {
    const result = ruleIntent("dukaan par 250 rupaye bhejne hain", "hi-IN");
    expect(result.goal).toBe("pay_upi");
    expect(result.app).toBe("paytm");
    expect(result.amount).toBe(250);
  });

  it("parses amounts written with a rupee sign, commas or words", () => {
    expect(parseAmount("pay ₹1,200 to the shop")).toBe(1200);
    expect(parseAmount("500 rupaye bhejo")).toBe(500);
    expect(parseAmount("no amount here")).toBeNull();
  });

  it("keeps questions about UPI as answers, not payments", () => {
    expect(ruleIntent("UPI kya hota hai", "hi-IN").goal).toBe("answer");
    expect(ruleIntent("what is a QR code", "en-IN").goal).toBe("answer");
  });

  it("recognises photos and music", () => {
    expect(ruleIntent("meri tasveer dikhao", "hi-IN").goal).toBe("view_photos");
    expect(ruleIntent("koi gana chalao", "hi-IN").goal).toBe("play_music");
    expect(ruleIntent("play some music", "en-IN").goal).toBe("play_music");
  });

  it("leaves WhatsApp and calls on their own goals", () => {
    expect(ruleIntent("bete ko location bhejo", "hi-IN").goal).toBe("share_location");
    expect(ruleIntent("beti ko call karo", "hi-IN").goal).toBe("call");
  });

  it("builds an offline walkthrough for phone jobs with no dedicated app screen", () => {
    const alarm = ruleIntent("alarm set karo subah 6 baje", "hi-IN");
    expect(alarm.goal).toBe("device_guide");
    expect(alarm.plan?.steps.length).toBeGreaterThan(2);
    expect(alarm.plan?.steps[0]?.instruction).toContain("घड़ी");

    const wifi = ruleIntent("wifi chalu karo", "hi-IN");
    expect(wifi.goal).toBe("device_guide");
    expect(wifi.plan?.appName).toContain("Settings");
  });

  it("answers questions about those jobs instead of starting a tour", () => {
    expect(ruleIntent("wifi kya hota hai", "hi-IN").goal).toBe("answer");
    expect(ruleIntent("alarm kya hai", "hi-IN").goal).toBe("answer");
  });
});

describe("Guide scripts", () => {
  const everyDeviceGoal = DEVICE_GOALS.filter((goal) => goal !== "device_guide");

  it("has a built-in walkthrough for every device goal", () => {
    for (const goal of everyDeviceGoal) {
      const script = scriptFor(buildIntent(goal, "son", "hi-IN", "ok", "detail"));
      expect(script, `missing script for ${goal}`).not.toBeNull();
    }
  });

  it("only uses screens the practice phone knows how to draw", () => {
    for (const goal of everyDeviceGoal) {
      const script = SCRIPTS[goal];
      expect(script).toBeDefined();
      for (const step of script?.steps ?? []) {
        expect(SCREENS).toContain(step.screen);
        expect(step.hi.length).toBeGreaterThan(0);
        expect(step.en.length).toBeGreaterThan(0);
      }
    }
  });

  it("ends every walkthrough with a completion step", () => {
    for (const goal of everyDeviceGoal) {
      const steps = SCRIPTS[goal]?.steps ?? [];
      expect(steps.at(-1)?.kind).toBe("done");
    }
  });

  it("asks for confirmation before sending a payment, and warns about the PIN after it", () => {
    const steps = SCRIPTS.pay_upi?.steps ?? [];
    const confirm = steps.findIndex((step) => step.kind === "confirm");
    const pin = steps.findIndex((step) => step.screen === "paytm-pin");
    expect(confirm).toBeGreaterThan(-1);
    expect(pin).toBeGreaterThan(confirm);
    expect(steps[pin]?.kind).toBe("warning");
    expect(steps[pin]?.hi).toContain("पिन");
  });

  it("confirms location sharing before the last step", () => {
    const steps = SCRIPTS.share_location?.steps ?? [];
    expect(steps.findIndex((step) => step.kind === "confirm")).toBe(steps.length - 2);
  });

  it("fills spoken cues with the contact, amount and language", () => {
    const intent = buildIntent("pay_upi", null, "hi-IN", "ok", null, { amount: 640 });
    const vars = guideVars(intent, true);
    const cue = stepText(SCRIPTS.pay_upi!.steps[3]!, true, vars);
    expect(cue).toContain("640");
    expect(interpolate("{{contact}} ko bhejo", guideVars(buildIntent("send_message", "daughter", "hi-IN", "ok", "hi"), true))).toContain("Priya");
  });

  it("turns an AI plan into a tappable walkthrough", () => {
    const script = planScript({
      appName: "घड़ी",
      goalLabel: "अलार्म सेट करना",
      steps: [
        { title: "अलार्म", instruction: "घड़ी ऐप खोलिए।" },
        { title: "जोड़ें", instruction: "प्लस बटन दबाइए।" },
      ],
    });
    expect(script.steps).toHaveLength(2);
    expect(script.steps.every((step) => step.screen === "generic")).toBe(true);
    expect(script.steps.at(-1)?.kind).toBe("done");
  });

  it("returns no script for a device_guide without a plan", () => {
    expect(scriptFor(buildIntent("device_guide", null, "hi-IN", "ok"))).toBeNull();
  });

  it("never builds a script for plain answers", () => {
    const answers: Goal[] = GOALS.filter((goal) => goal === "answer" || goal === "unknown");
    for (const goal of answers) expect(scriptFor(buildIntent(goal, null, "en-IN", "hello"))).toBeNull();
  });
});
