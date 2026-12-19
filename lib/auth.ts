import { ApiError } from "@/lib/errors";
import { createSessionClient } from "@/lib/supabase/session";

export async function getAuthenticatedUserId(): Promise<string> {
  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  if (error || typeof userId !== "string" || userId.length === 0) {
    throw new ApiError("UNAUTHORIZED");
  }

  return userId;
}
