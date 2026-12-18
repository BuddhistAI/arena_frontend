import "../../i18n";
import { useState } from "react";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import DictationField from "./DictationField";

class FakeRecognizer {
  static all: FakeRecognizer[] = [];
  lang = "";
  continuous = false;
  interimResults = false;
  onresult: ((event: unknown) => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  start = vi.fn();
  stop = vi.fn(() => this.onend?.());
  abort = vi.fn();
  constructor() {
    FakeRecognizer.all.push(this);
  }
  hear(transcript: string, isFinal = true) {
    act(() => this.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript }], { isFinal })] }));
  }
}

function Fields({ maxLength = 100, disabled = false }) {
  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState("");
  return (
    <>
      <DictationField label="Title" htmlFor="title" onChange={setTitle} maxLength={maxLength} disabled={disabled}>
        <input id="title" value={title} onChange={(event) => setTitle(event.target.value)} />
      </DictationField>
      <DictationField label="Prompt" htmlFor="prompt" onChange={setPrompt} maxLength={maxLength}>
        <textarea id="prompt" value={prompt} onChange={(event) => setPrompt(event.target.value)} />
      </DictationField>
    </>
  );
}
const dictate = (name: string) => userEvent.click(screen.getByRole("button", { name: `Dictate: ${name}` }));

beforeEach(() => {
  FakeRecognizer.all = [];
  vi.stubGlobal("webkitSpeechRecognition", FakeRecognizer);
});
afterEach(() => vi.unstubAllGlobals());

it("adds spoken phrases after typed text and shows the phrase being heard", async () => {
  render(<Fields />);
  await userEvent.type(screen.getByLabelText("Title"), "Heart Sutra");
  await dictate("Title");
  const [recognizer] = FakeRecognizer.all;
  expect(recognizer.lang).toBe(navigator.language);
  expect(screen.getByRole("status")).toHaveTextContent("Listening…");
  recognizer.hear("into", false);
  expect(screen.getByRole("status")).toHaveTextContent("into");
  expect(screen.getByLabelText("Title")).toHaveValue("Heart Sutra");
  recognizer.hear("into English");
  recognizer.hear(" translation");
  expect(screen.getByLabelText("Title")).toHaveValue("Heart Sutra into English translation");
  expect(screen.getByLabelText("Prompt")).toHaveValue("");
});

it("keeps an unfinished phrase when stopped, and respects the field's limit", async () => {
  render(<Fields maxLength={8} />);
  await dictate("Title");
  FakeRecognizer.all[0].hear("two truths", false);
  await userEvent.click(screen.getByRole("button", { name: "Stop dictating: Title" }));
  expect(screen.getByLabelText("Title")).toHaveValue("two trut");
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
});

it("listens to one field at a time", async () => {
  render(<Fields />);
  await dictate("Title");
  await dictate("Prompt");
  const [title, prompt] = FakeRecognizer.all;
  expect(title.stop).toHaveBeenCalledOnce();
  prompt.hear("Translate faithfully.");
  expect(screen.getByLabelText("Prompt")).toHaveValue("Translate faithfully.");
  expect(screen.getByLabelText("Title")).toHaveValue("");
});

it("explains a blocked microphone", async () => {
  render(<Fields />);
  await dictate("Title");
  act(() => {
    FakeRecognizer.all[0].onerror?.({ error: "not-allowed" });
    FakeRecognizer.all[0].onend?.();
  });
  expect(screen.getByRole("alert")).toHaveTextContent("Microphone access is blocked.");
  expect(screen.getByRole("button", { name: "Dictate: Title" })).toBeInTheDocument();
});

it("stops when the field is locked or removed", async () => {
  const { rerender, unmount } = render(<Fields />);
  await dictate("Title");
  rerender(<Fields disabled />);
  expect(FakeRecognizer.all[0].stop).toHaveBeenCalled();
  expect(screen.queryByRole("button", { name: /Title/ })).not.toBeInTheDocument();
  await dictate("Prompt");
  unmount();
  expect(FakeRecognizer.all[1].abort).toHaveBeenCalledOnce();
});

it("stays an ordinary field where the browser has no speech recognition", () => {
  vi.unstubAllGlobals();
  render(<Fields />);
  expect(screen.getByLabelText("Title")).toBeInTheDocument();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});
