import "../i18n";
import {render, screen} from "@testing-library/react";
import {expect, it, vi} from "vitest";
import BattleReveal from "./BattleReveal";
import type {Battle} from "../types/battle";

const viewer = vi.hoisted(() => ({ role: "admin" }));
vi.mock("../hooks/useUsers", () => ({ useCurrentUser: () => ({ data: { data: { role: viewer.role } } }) }));


it("withholds configuration metadata until the vote, even with populated sides", () => {
  const battle = { status: "ready", model_a: {id:"cfg-a",display_name:"A",
    configuration: {model_id:"test/one",harness:"direct-v1",skill_name:"Translator A",package_hash:"abcdef123456789"}},
    model_b: {id:"cfg-b",display_name:"B",configuration:{model_id:"test/one",harness:"direct-v1",skill_name:null,package_hash:null}},
  } as Battle;
  const {rerender,container} = render(<BattleReveal battle={battle} wording="translation" />);
  expect(container).toBeEmptyDOMElement();
  rerender(<BattleReveal battle={{...battle,status:"voted",result:"a"}} wording="translation" />);
  expect(screen.getByText(/test\/one · Translator A abcdef123456 · direct-v1/)).toBeVisible();
  expect(screen.getByText(/test\/one · Baseline/)).toBeVisible();
});

it("shows an evaluator the model names only, and the next step for preset questions", () => {
  viewer.role = "user";
  const battle = { status: "voted", result: "b", model_a: {id:"cfg-a",display_name:"Model One",
    configuration: {model_id:"test/one",harness:"direct-v1",skill_name:"Translator A",package_hash:"abcdef123456789"}},
    model_b: {id:"cfg-b",display_name:"Model Two",configuration:{model_id:"test/two",harness:"direct-v1",skill_name:null,package_hash:null}},
  } as Battle;
  render(<BattleReveal battle={battle} wording="question_answer" presetQuestions />);
  expect(screen.getByText("Model One")).toBeVisible();
  expect(screen.getByText("Model Two")).toBeVisible();
  expect(screen.queryByText(/test\/one/)).not.toBeInTheDocument();
  expect(screen.queryByText(/direct-v1/)).not.toBeInTheDocument();
  expect(screen.getByText("Press Next question below to go on.")).toBeVisible();
  viewer.role = "admin";
});
