import { Suspense } from "react";
import { getAuthUser } from "@/lib/auth";
import OnboardingScreen from "./onboarding-screen";
import styles from "./page.module.css";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <Suspense
      fallback={
        <main className={styles.loadingFallback} role="status">
          화면을 불러오고 있어요.
        </main>
      }
    >
      <OnboardingContent searchParams={searchParams} />
    </Suspense>
  );
}

async function OnboardingContent({
  searchParams,
}: {
  searchParams: PageProps<"/">["searchParams"];
}) {
  const [user, params] = await Promise.all([getAuthUser(), searchParams]);
  const loginFailed = Array.isArray(params.error)
    ? params.error.includes("login_failed")
    : params.error === "login_failed";

  return (
    <OnboardingScreen
      isAuthenticated={Boolean(user)}
      initialSuggestedName={user?.suggestedName ?? null}
      loginFailed={loginFailed}
    />
  );
}
