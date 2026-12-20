export const APP_VERSION = "5.0.0";

export function checkAndClearSessionOnVersionUpdate() {
  if (typeof window === "undefined") return;

  const storedVersion = localStorage.getItem("app_version");
  const currentVersion = APP_VERSION;

  if (storedVersion && storedVersion !== currentVersion) {
    console.log("App version changed, clearing ALL session data");

    localStorage.clear();

    sessionStorage.clear();

    document.cookie.split(";").forEach((c) => {
      document.cookie = c
        .replace(/^ +/, "")
        .replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/");
    });

    console.log("All data cleared - localStorage, sessionStorage, and cookies");

    // important: store new version to prevent reload loop
    localStorage.setItem("app_version", currentVersion);

    window.location.reload();
  } else if (!storedVersion) {
    localStorage.setItem("app_version", currentVersion);
  }
}
