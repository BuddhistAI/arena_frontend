import {render, screen} from "@testing-library/react";
import {expect, it, vi} from "vitest";
import BattleReveal from "./BattleReveal";
import type {Battle} from "../types/battle";

vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (s:string) => s }) }));

it("withholds configuration metadata until the vote, even with populated sides", () => {
  const battle = { status: "ready", model_a: {id:"cfg-a",display_name:"A",
    configuration: {model_id:"test/one",harness:"direct-v1",skill_name:"Translator A",package_hash:"abcdef123456789"}},
    model_b: {id:"cfg-b",display_name:"B",configuration:{model_id:"test/one",harness:"direct-v1",skill_name:null,package_hash:null}},
  } as Battle;
  const {rerender,container} = render(<BattleReveal battle={battle} arenaChallengeType="translation" />);
  expect(container).toBeEmptyDOMElement();
  rerender(<BattleReveal battle={{...battle,status:"voted",result:"a"}} arenaChallengeType="translation" />);
  expect(screen.getByText(/test\/one · Translator A abcdef123456 · direct-v1/)).toBeVisible();
  expect(screen.getByText(/test\/one · Baseline/)).toBeVisible();
});
