"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { normalizeInstagram, normalizePhone } from "@/lib/contact";
import { MatchingScreen } from "./matching/_components/MatchingScreen";
import styles from "./page.module.css";

type Props = {
  isAuthenticated: boolean;
  loginFailed: boolean;
};

type MeResponse =
  | { registered: true; nickname: string; matched: boolean }
  | { registered: false; suggestedName: string | null };

type FieldErrors = Partial<
  Record<"name" | "phone" | "instagram" | "consent", string>
>;

const snowDots = [
  { left: 44, top: 96 },
  { left: 202, top: 124 },
  { left: 367, top: 81 },
  { left: 354, top: 159 },
  { left: 60, top: 196 },
  { left: 307, top: 210 },
  { left: 144, top: 308 },
  { left: 327, top: 341 },
  { left: 11, top: 386 },
  { left: 386, top: 447 },
];

function subscribeToUserAgent() {
  return () => {};
}

function isInAppUserAgent() {
  return /KAKAOTALK|Instagram|FBAN|FBAV|Line\/|NAVER\(inapp/i.test(
    navigator.userAgent,
  );
}

function getServerInAppUserAgent() {
  return false;
}

function isMeResponse(value: unknown): value is MeResponse {
  if (typeof value !== "object" || value === null || !("registered" in value)) {
    return false;
  }

  if (value.registered === true) {
    return (
      "nickname" in value &&
      typeof value.nickname === "string" &&
      "matched" in value &&
      typeof value.matched === "boolean"
    );
  }

  return (
    value.registered === false &&
    "suggestedName" in value &&
    (typeof value.suggestedName === "string" || value.suggestedName === null)
  );
}

function LoginLanding({ loginFailed }: { loginFailed: boolean }) {
  const isInAppBrowser = useSyncExternalStore(
    subscribeToUserAgent,
    isInAppUserAgent,
    getServerInAppUserAgent,
  );

  return (
    <main className={styles.loginScreen}>
      <div className={styles.snowLayer} aria-hidden="true">
        {snowDots.map((dot, index) => (
          <Image
            key={`${dot.left}-${dot.top}`}
            className={styles.snowDot}
            src="/images/onboarding-snow-small.svg"
            alt=""
            width={5.77138}
            height={5.76645}
            style={{ left: dot.left, top: dot.top }}
            priority={index < 4}
          />
        ))}
      </div>
      <header className={styles.loginHeader}>
        <div className={styles.statusBar} aria-hidden="true">
          <span className={styles.statusTime}>9:41</span>
          <div className={styles.statusIcons}>
            <Image
              src="/images/onboarding-status-cellular.svg"
              alt=""
              width={19.1485}
              height={12.1936}
            />
            <Image
              src="/images/onboarding-status-wifi.svg"
              alt=""
              width={17.0957}
              height={12.2953}
            />
            <span className={styles.battery}>
              <span className={styles.batteryLevel} />
              <Image
                className={styles.batteryCap}
                src="/images/onboarding-status-battery-cap.svg"
                alt=""
                width={1.3245}
                height={4.0646}
              />
            </span>
          </div>
        </div>
        <div className={styles.branding}>
          <p className={styles.wordmark}>Twodvent</p>
          <p className={styles.tagline}>
            크리스마스까지,
            <br />
            매일 하나씩 알아가는 매칭 캘린더
          </p>
        </div>
      </header>

      <section className={styles.loginBody} aria-label="Google 로그인">
        <Image
          className={styles.calendarArt}
          src="/images/onboarding-calendar.png"
          alt=""
          width={231}
          height={231}
          priority
        />
        <div className={`${styles.avatar} ${styles.redAvatar}`}>
          <Image
            src="/images/onboarding-avatar-red.png"
            alt=""
            width={56}
            height={56}
          />
        </div>
        <Image
          className={styles.redAvatarTail}
          src="/images/onboarding-avatar-tail-red.svg"
          alt=""
          width={12.8741}
          height={11.1493}
          aria-hidden="true"
        />
        <div className={`${styles.avatar} ${styles.greenAvatar}`}>
          <Image
            src="/images/onboarding-avatar-green.png"
            alt=""
            width={56}
            height={56}
          />
        </div>
        <Image
          className={styles.greenAvatarTail}
          src="/images/onboarding-avatar-tail-green.svg"
          alt=""
          width={13.9896}
          height={12.1153}
          aria-hidden="true"
        />

        <div className={styles.loginActions}>
          {loginFailed && (
            <p className={styles.loginError} role="alert">
              로그인에 실패했어요. 다시 시도해 주세요.
            </p>
          )}
          {isInAppBrowser ? (
            <p className={styles.browserNotice}>
              구글 로그인은 인앱 브라우저에서 사용할 수 없어요.
              <br />
              Safari 또는 Chrome에서 열어 주세요.
            </p>
          ) : (
            <a className={styles.googleButton} href="/auth/login">
              <Image
                src="/images/onboarding-google.svg"
                alt=""
                width={19.9959}
                height={19.9959}
              />
              <span>Google로 시작하기</span>
            </a>
          )}
          <p className={styles.terms}>
            가입 시 <span>이용약관</span> 및 <span>개인정보 처리방침</span>에
            동의하게 됩니다.
          </p>
        </div>
      </section>
    </main>
  );
}

function ProfileForm({
  initialSuggestedName,
  onRegistrationChange,
}: {
  initialSuggestedName: string | null;
  onRegistrationChange: () => void;
}) {
  const router = useRouter();
  const [name, setName] = useState(initialSuggestedName ?? "");
  const [phone, setPhone] = useState("");
  const [instagram, setInstagram] = useState("");
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [sharingConsent, setSharingConsent] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const nextErrors: FieldErrors = {};
    const trimmedName = name.trim();
    const normalizedPhone = normalizePhone(phone);
    const normalizedInstagram = normalizeInstagram(instagram);

    if (!trimmedName) {
      nextErrors.name = "이름을 입력해 주세요.";
    } else if (trimmedName.length > 50) {
      nextErrors.name = "이름은 50자 이내로 입력해 주세요.";
    }

    if (!normalizedPhone.ok) {
      nextErrors.phone = "휴대폰 번호를 확인해 주세요.";
    }
    if (!normalizedInstagram.ok) {
      nextErrors.instagram = "인스타그램 아이디를 확인해 주세요.";
    }
    if (
      normalizedPhone.ok &&
      normalizedInstagram.ok &&
      !normalizedPhone.value &&
      !normalizedInstagram.value
    ) {
      nextErrors.phone = "전화번호 또는 인스타그램 아이디를 입력해 주세요.";
    }

    if (!privacyConsent || !sharingConsent) {
      nextErrors.consent = "필수 동의 항목을 확인해 주세요.";
    }

    setErrors(nextErrors);
    setSubmitMessage(null);

    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          phone,
          instagram,
          privacyAgreed: privacyConsent,
          disclosureAgreed: sharingConsent,
        }),
      });

      if (response.ok || response.status === 409 || response.status === 401) {
        onRegistrationChange();
        return;
      }

      const error = await response.json();
      setSubmitMessage(error.message ?? "정보를 저장하지 못했어요. 다시 시도해 주세요.");
    } catch {
      setSubmitMessage("정보를 저장하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className={styles.profileScreen}>
      <header className={styles.topNavigation}>
        <div className={styles.safeArea} />
        <div className={styles.navigationBar}>
          <button
            className={styles.backButton}
            type="button"
            aria-label="뒤로가기"
            onClick={() => router.back()}
          >
            <Image
              src="/images/onboarding-back-icon.svg"
              alt=""
              width={24}
              height={24}
            />
          </button>
          <h1 className={styles.navigationTitle}>정보 입력</h1>
        </div>
      </header>

      <form className={styles.profileForm} noValidate onSubmit={handleSubmit}>
        <div className={styles.profileContent}>
          <section className={styles.question}>
            <h2>
              매칭에 성공하면
              <br />
              서로의 정보가 공개돼요
            </h2>
            <p>두 사람 모두 매칭을 선택한 경우에만 공개돼요.</p>
          </section>

          <div className={styles.fields}>
            <div className={styles.field}>
              <label className={styles.fieldLabel} htmlFor="profile-name">
                이름
              </label>
              <input
                className={`${styles.fieldInput} ${errors.name ? styles.fieldInputError : ""}`}
                id="profile-name"
                name="name"
                type="text"
                autoComplete="name"
                maxLength={50}
                placeholder="값"
                value={name}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "profile-name-error" : undefined}
                onChange={(event) => {
                  setName(event.target.value);
                  setErrors((current) => ({ ...current, name: undefined }));
                }}
              />
              {errors.name && (
                <p className={styles.fieldError} id="profile-name-error">
                  {errors.name}
                </p>
              )}
            </div>

            <div className={styles.field}>
              <label className={styles.fieldLabel} htmlFor="profile-phone">
                연락처
              </label>
              <input
                className={`${styles.fieldInput} ${errors.phone ? styles.fieldInputError : ""}`}
                id="profile-phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="값"
                value={phone}
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? "profile-phone-error" : undefined}
                onChange={(event) => {
                  setPhone(event.target.value);
                  setErrors((current) => ({
                    ...current,
                    phone: undefined,
                    instagram: undefined,
                  }));
                }}
              />
              {errors.phone && (
                <p className={styles.fieldError} id="profile-phone-error">
                  {errors.phone}
                </p>
              )}
            </div>

            <div className={styles.field}>
              <label className={styles.fieldLabel} htmlFor="profile-instagram">
                인스타그램 아이디
              </label>
              <input
                className={`${styles.fieldInput} ${errors.instagram ? styles.fieldInputError : ""}`}
                id="profile-instagram"
                name="instagram"
                type="text"
                autoCapitalize="none"
                autoComplete="off"
                placeholder="값"
                value={instagram}
                aria-invalid={Boolean(errors.instagram)}
                aria-describedby={
                  errors.instagram ? "profile-instagram-error" : undefined
                }
                onChange={(event) => {
                  setInstagram(event.target.value);
                  setErrors((current) => ({
                    ...current,
                    phone: undefined,
                    instagram: undefined,
                  }));
                }}
              />
              {errors.instagram && (
                <p className={styles.fieldError} id="profile-instagram-error">
                  {errors.instagram}
                </p>
              )}
            </div>
          </div>

          <fieldset className={styles.agreements}>
            <legend className={styles.visuallyHidden}>필수 동의</legend>
            <label className={styles.agreement}>
              <span
                className={`${styles.checkbox} ${privacyConsent ? styles.checked : ""}`}
              >
                {privacyConsent && (
                  <Image
                    src="/images/onboarding-checkbox-selected.svg"
                    alt=""
                    width={24}
                    height={24}
                  />
                )}
                <input
                  type="checkbox"
                  checked={privacyConsent}
                  aria-label="개인정보 수집·이용 동의"
                  onChange={(event) => {
                    setPrivacyConsent(event.target.checked);
                    setErrors((current) => ({
                      ...current,
                      consent: undefined,
                    }));
                  }}
                />
              </span>
              <span>[필수] 개인정보 수집·이용 동의</span>
            </label>
            <label className={styles.agreement}>
              <span
                className={`${styles.checkbox} ${sharingConsent ? styles.checked : ""}`}
              >
                {sharingConsent && (
                  <Image
                    src="/images/onboarding-checkbox-selected.svg"
                    alt=""
                    width={24}
                    height={24}
                  />
                )}
                <input
                  type="checkbox"
                  checked={sharingConsent}
                  aria-label="매칭 성사 시 상대에게 정보 공개 동의"
                  onChange={(event) => {
                    setSharingConsent(event.target.checked);
                    setErrors((current) => ({
                      ...current,
                      consent: undefined,
                    }));
                  }}
                />
              </span>
              <span>[필수] 매칭 성사 시 상대에게 정보 공개 동의</span>
            </label>
            {errors.consent && (
              <p className={styles.fieldError} role="alert">
                {errors.consent}
              </p>
            )}
          </fieldset>

          {submitMessage && (
            <p className={styles.statusMessage} role="alert">
              {submitMessage}
            </p>
          )}
        </div>

        <div className={styles.actionArea}>
          <button className={styles.startButton} type="submit" disabled={isSubmitting}>
            {isSubmitting ? "저장 중…" : "시작하기"}
          </button>
        </div>
      </form>
    </main>
  );
}

export default function OnboardingScreen({ isAuthenticated, loginFailed }: Props) {
  const router = useRouter();
  const [registration, setRegistration] = useState<MeResponse | "expired" | "error" | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  function refreshRegistration() {
    setRegistration(null);
    setRetryCount((count) => count + 1);
  }

  useEffect(() => {
    if (!isAuthenticated) return;

    const controller = new AbortController();

    async function checkRegistration() {
      try {
        const response = await fetch("/api/me", {
          cache: "no-store",
          signal: controller.signal,
        });

        if (response.status === 401) {
          if (!controller.signal.aborted) setRegistration("expired");
          return;
        }

        if (!response.ok) throw new Error("Unable to load registration status.");

        const data: unknown = await response.json();
        if (!isMeResponse(data)) throw new Error("Unexpected registration status response.");
        if (controller.signal.aborted) return;

        setRegistration(data);
        if (data.registered && data.matched) router.replace("/calendar");
      } catch {
        if (!controller.signal.aborted) setRegistration("error");
      }
    }

    void checkRegistration();
    return () => controller.abort();
  }, [isAuthenticated, retryCount, router]);

  if (!isAuthenticated || registration === "expired") {
    return <LoginLanding loginFailed={loginFailed} />;
  }

  if (registration === "error") {
    return (
      <main className={styles.loadingFallback}>
        <div className={styles.registrationStatus}>
          <p role="alert">가입 정보를 확인하지 못했어요. 다시 시도해 주세요.</p>
          <button type="button" onClick={refreshRegistration}>
            다시 시도
          </button>
          <form method="post" action="/auth/logout">
            <button type="submit">로그아웃</button>
          </form>
        </div>
      </main>
    );
  }

  if (registration?.registered && !registration.matched) {
    return (
      <MatchingScreen nickname={registration.nickname}>
        <button className={styles.matchingAction} type="button" onClick={refreshRegistration}>
          매칭 상태 확인
        </button>
        <form method="post" action="/auth/logout">
          <button className={`${styles.matchingAction} ${styles.matchingLogout}`} type="submit">
            로그아웃
          </button>
        </form>
      </MatchingScreen>
    );
  }

  if (registration && !registration.registered) {
    return (
      <ProfileForm
        initialSuggestedName={registration.suggestedName}
        onRegistrationChange={refreshRegistration}
      />
    );
  }

  return (
    <main className={styles.loadingFallback} role="status">
      가입 정보를 확인하고 있어요.
    </main>
  );
}
