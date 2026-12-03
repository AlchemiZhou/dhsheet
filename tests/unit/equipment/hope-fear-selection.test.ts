import { expect, it } from "vitest"
import { hopeFearArmor, hopeFearSecondaryWeapons } from "@/data/list/hope-fear-equipment"
import { defaultSheetData } from "@/lib/default-sheet-data"
import { useSheetStore } from "@/lib/sheet-store"
import { migrateSheetData } from "@/lib/sheet-data-migration"
import { referenceValues } from "@/character/print-reference/model"

it("recalculates expanded equipment on selection and replacement, excluding reserve equipment", () => {
  useSheetStore.setState({ sheetData: {
    ...structuredClone(defaultSheetData),
    userModifierContributions: [{
      id: "test:evasion", definition: { target: "evasion", kind: "base" },
      editable: { label: "Base evasion", value: 10 },
    }],
  } })
  const store = () => useSheetStore.getState()
  const data = () => store().sheetData
  const armor = hopeFearArmor.find(row => row.name === "环片甲")!
  const cloak = hopeFearSecondaryWeapons.find(row => row.name === "战斗斗篷")!
  const shield = hopeFearSecondaryWeapons.find(row => row.name === "符文盾")!
  const reserve = hopeFearSecondaryWeapons.find(row => row.name === "传奇战斗斗篷")!
  store().selectArmorSlot({ type: "template", template: { kind: "armor", ...armor } })
  expect(data().evasion).toBe("9")
  expect(data().minorThreshold).toBe(String(armor.baseThresholds.minor + 1))
  store().selectWeapon({ slotType: "secondary" }, { type: "template", template: { kind: "weapon", ...cloak } })
  expect(data().minorThreshold).toBe(String(armor.baseThresholds.minor + 3))
  expect(data().majorThreshold).toBe(String(armor.baseThresholds.major + 3))
  store().selectWeapon({ slotType: "inventory", index: 0 }, { type: "template", template: { kind: "weapon", ...reserve } })
  expect(data().minorThreshold).toBe(String(armor.baseThresholds.minor + 3))
  store().selectWeapon({ slotType: "secondary" }, { type: "template", template: { kind: "weapon", ...shield } })
  expect(data().minorThreshold).toBe(String(armor.baseThresholds.minor + 1))
  expect(data().majorThreshold).toBe(String(armor.baseThresholds.major + 1))
  expect(data().armorMax).toBe(armor.baseArmorMax + 1)
  const saved = JSON.parse(JSON.stringify(data()))
  const restored = migrateSheetData(saved)
  expect(restored.equipment).toEqual(saved.equipment)
  const printed = referenceValues(restored)
  expect(printed["off.name"]).toBe("符文盾")
  expect(printed["reserve1.name"]).toBe("传奇战斗斗篷")
  expect(printed["armor.name"]).toBe("环片甲")
})
