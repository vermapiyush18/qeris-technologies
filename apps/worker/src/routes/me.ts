import { profileUpdateSchema, type MeResponse } from "@company/shared";
import { dataResponse, validationError } from "../http/errors.js";
import { readJsonBody } from "../http/request.js";
import type { RouteDefinition } from "../router.js";
import { nowIso } from "../services/utils.js";

export const meRoutes: RouteDefinition[] = [
  {
    method: "GET",
    path: "/api/v1/me",
    auth: "user",
    handler: ({ user, profile }) => {
      if (!user || !profile) {
        throw new Error("User context missing");
      }
      const body: MeResponse = {
        id: user.id,
        email: user.email,
        displayName: profile.display_name || user.email,
        role: user.role,
        profile: {
          displayName: profile.display_name,
          bio: profile.bio,
          country: profile.country,
        },
      };
      return dataResponse(body);
    },
  },
  {
    method: "PATCH",
    path: "/api/v1/me/profile",
    auth: "user",
    handler: async ({ request, env, user, profile }) => {
      if (!user || !profile) throw new Error("User context missing");
      const raw = await readJsonBody(request, 16 * 1024);
      const result = profileUpdateSchema.safeParse(raw);
      if (!result.success) throw validationError(result.error.issues);
      const input = result.data;
      const nextDisplayName = input.displayName ?? profile.display_name;
      const nextBio = input.bio ?? profile.bio;
      const nextCountry = input.country ?? profile.country;
      await env.DB.prepare(
        `UPDATE user_profiles SET display_name = ?, bio = ?, country = ?, updated_at = ? WHERE user_id = ?`,
      )
        .bind(nextDisplayName, nextBio, nextCountry, nowIso(), user.id)
        .run();
      return dataResponse({
        displayName: nextDisplayName,
        bio: nextBio,
        country: nextCountry,
      });
    },
  },
];
