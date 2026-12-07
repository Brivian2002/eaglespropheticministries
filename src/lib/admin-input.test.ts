import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { extractYouTubeIdPublic, parseVideoInput } from "./admin-input";

const id = "AbCdEf12345";

describe("YouTube video input", () => {
  it.each([
    [`https://www.youtube.com/watch?feature=share&v=${id}&t=30s`, id],
    [`https://m.youtube.com/shorts/${id}?si=share`, id],
    [`https://youtu.be/${id}?si=share`, id],
    [`https://www.youtube.com/embed/${id}`, id],
    [`https://youtube.com/live/${id}`, id],
    [`youtube.com/watch?v=${id}`, id],
    [id, id],
  ])("extracts the video ID from %s", (url, expected) => {
    expect(extractYouTubeIdPublic(url)).toBe(expected);
  });

  it.each([
    "https://notyoutube.com/watch?v=AbCdEf12345",
    "https://attacker.example/youtube.com/watch?v=AbCdEf12345",
    "https://youtube.com/playlist?list=AbCdEf12345",
    "javascript://youtube.com/watch?v=AbCdEf12345",
  ])("rejects non-video or non-YouTube URL %s", (url) => {
    expect(extractYouTubeIdPublic(url)).toBeNull();
  });

  it("normalizes an accepted video URL into the stored YouTube ID", () => {
    expect(parseVideoInput({ youtubeUrl: `https://youtu.be/${id}?si=x`, title: "Ministry message" })).toEqual({
      input: {
        youtubeId: id,
        title: "Ministry message",
        description: "",
        category: "message",
        featured: false,
        visible: true,
      },
    });
  });
});
