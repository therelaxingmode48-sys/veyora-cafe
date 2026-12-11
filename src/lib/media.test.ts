import { describe, it, expect } from "vitest"; import { parseMedia } from "./media";
describe("parseMedia", () => {
  it("accepts YouTube links", () => { expect(parseMedia("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toEqual({ kind: "youtube", path: "dQw4w9WgXcQ" }); expect(parseMedia("https://youtu.be/dQw4w9WgXcQ")?.kind).toBe("youtube"); });
  it("accepts Spotify links", () => { expect(parseMedia("https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC")).toEqual({ kind: "spotify", path: "track/4uLU6hMCjMI75M1A2tKUQC" }); });
  it("rejects other hosts, bad ids and non-URLs", () => { expect(parseMedia("https://evil.example/watch?v=dQw4w9WgXcQ")).toBeNull(); expect(parseMedia("https://youtube.com/watch?v=short")).toBeNull(); expect(parseMedia("javascript:alert(1)")).toBeNull(); expect(parseMedia("nonsense")).toBeNull(); });
});
