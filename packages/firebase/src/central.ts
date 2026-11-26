import { initializeApp, getApps } from "firebase/app";
import type { FirebaseOptions } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const CENTRAL_APP_NAME = "lcwork-central";

export function initializeCentralFirebase(config: FirebaseOptions) {
  const existingApp = getApps().find(
    (app) => app.name === CENTRAL_APP_NAME
  );

  if (
    existingApp &&
    existingApp.options.projectId !== config.projectId
  ) {
    throw new Error("Configuracao central do Firebase divergente.");
  }

  const app =
    existingApp ?? initializeApp(config, CENTRAL_APP_NAME);

  return {
    app,
    auth: getAuth(app),
    db: getFirestore(app),
  };
}
