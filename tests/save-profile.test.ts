import { beforeEach, describe, expect, it, vi } from "vitest";

const upsert = vi.fn();
const from = vi.fn(() => ({ upsert }));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: { id: "user-1" } }, error: null }) },
    from,
  }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  },
}));

const { saveProfile } = await import("@/app/actions");

function profileForm(level: string): FormData {
  const data = new FormData();
  data.set("experience_level", level);
  return data;
}

describe("saveProfile", () => {
  beforeEach(() => {
    upsert.mockReset();
    from.mockClear();
  });

  it("upserts the profile row for the signed-in user and then redirects", async () => {
    upsert.mockResolvedValue({ error: null });

    await expect(saveProfile({}, profileForm("beginner"))).rejects.toThrow("NEXT_REDIRECT:/dashboard");
    expect(from).toHaveBeenCalledWith("profiles");
    expect(upsert).toHaveBeenCalledWith({ id: "user-1", experience_level: "beginner" });
  });

  it("returns an error state instead of redirecting when the write fails", async () => {
    upsert.mockResolvedValue({ error: { message: "new row violates row-level security policy" } });

    const result = await saveProfile({}, profileForm("experienced"));
    expect(result).toEqual({
      error: "Could not save your preference: new row violates row-level security policy",
    });
  });
});
