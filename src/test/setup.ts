import "@testing-library/jest-dom/vitest";
import "../i18n"; // English strings for every test, as main.tsx loads them for the app
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
});
