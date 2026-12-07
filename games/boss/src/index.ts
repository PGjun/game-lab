import {
  Apple, Asterisk, Crown, Gamepad2, Hammer, MoveUpRight, RotateCw, Shield, Sword, Swords, Wind, Zap,
} from "lucide";
import { helpIconList, helpSection, type GameModule } from "@party/ui";
import { startBoss } from "./play";
import { t } from "./texts";

export const boss: GameModule = {
  id: "boss",
  name: { ko: "용사와 보스", ja: "ゆうしゃとボス" },
  desc: { ko: "한 명은 보스, 한 명은 용사", ja: "ひとりはボス、ひとりはゆうしゃ" },
  icon: Crown,
  color: "#f2b53a",
  start: startBoss,
  help(el) {
    const tx = t();
    helpSection(el, Gamepad2, tx.controls, [tx.key_move, tx.key_hero, tx.key_boss, tx.touch]);
    helpSection(el, Swords, tx.rules, [tx.rule1, tx.rule2, tx.rule3, tx.rule4, tx.rule5]);
    helpIconList(el, Sword, tx.heroMoves, [
      { icon: Sword, color: "#ffb27d", text: tx.m_swing },
      { icon: RotateCw, color: "#ff8fc7", text: tx.m_spin },
      { icon: Shield, color: "#7cc8ff", text: tx.m_shield },
      { icon: Wind, color: "#86dbad", text: tx.m_roll },
      { icon: Apple, color: "#e85d6a", text: tx.m_apple },
    ]);
    helpIconList(el, Crown, tx.bossMoves, [
      { icon: MoveUpRight, color: "#ff8fc7", text: tx.m_shot },
      { icon: Hammer, color: "#c48b55", text: tx.m_slam },
      { icon: Zap, color: "#f2b53a", text: tx.m_charge },
      { icon: Asterisk, color: "#e85d6a", text: tx.m_burst },
    ]);
  },
};
