import { beforeEach, describe, expect, it } from "vitest"
import resources from "@/data/cards/builtin-hope-fear.json"
import { allWeapons } from "../all-weapons"
import { armorItems } from "../armor"
import { hopeFearArmor, hopeFearPrimaryWeapons, hopeFearSecondaryWeapons } from "../hope-fear-equipment"
import { createDefaultEquipmentServices } from "@/equipment/services/default-equipment-services"
import { createInMemoryEquipmentPackStorageAdapter } from "@/equipment/packs/local-storage-adapter"
import { createWeaponSlotFromBuiltinTemplate } from "@/automation/equipment/template-to-slot"
import { defaultSheetData } from "@/lib/default-sheet-data"
import { referenceValues } from "@/character/print-reference/model"

const weapons = [...hopeFearPrimaryWeapons, ...hopeFearSecondaryWeapons]
const templates = [...weapons, ...hopeFearArmor]

describe("bundled Hope and Fear equipment", () => {
  beforeEach(() => localStorage.clear())

  it("includes every supplied weapon and armor exactly once without replacing core equipment", () => {
    expect(hopeFearPrimaryWeapons).toHaveLength(88)
    expect(hopeFearSecondaryWeapons).toHaveLength(36)
    expect(hopeFearArmor).toHaveLength(35)
    const source = resources.variant.filter(row => ["主武器", "副武器", "护甲"].includes(row.类型))
    expect(templates.map(row => row.id.split(".").at(-1)).sort()).toEqual(source.map(row => row.id).sort())
    expect(allWeapons).toEqual(expect.arrayContaining(weapons))
    expect(armorItems).toEqual(expect.arrayContaining(hopeFearArmor))
    expect(allWeapons[0].id).toBe("builtin.weapon.primary.001")
    expect(armorItems[0].id).toBe("builtin.armor.padded")
    const ids = [...allWeapons, ...armorItems].map(row => row.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const row of source) {
      const template = templates.find(template => template.id.endsWith(row.id))!
      expect(template.name).toBe(row.名称)
      expect(template.tier).toBe(`T${row.位阶}`)
      expect(template.description).toBe(row.特性描述?.trim().replace(/\*\*/g, ""))
    }
  })

  it("makes all four tiers and special attack types selectable through the default runtime", async () => {
    const services = createDefaultEquipmentServices({ storage: "memory" })
    expect((await services.applicationService.initialize()).success).toBe(true)
    const reader = services.runtimeCacheService.getRuntimeReader()
    for (const template of templates) {
      expect(reader.getSelectableTemplateById(template.id)).toMatchObject(template)
    }
    for (const tier of ["T1", "T2", "T3", "T4"] as const) {
      for (const kind of ["weapon", "armor"] as const) {
        const result = reader.querySelectableTemplates({ tiers: [tier], kind })
        expect(result.some(row => row.id.includes(".hope-fear."))).toBe(true)
        expect(result.every(row => row.tier === tier && row.kind === kind)).toBe(true)
      }
    }
    expect(reader.querySelectableTemplates({ traits: ["spellcast"] })).toHaveLength(4)
    expect(reader.querySelectableTemplates({ damageTypes: ["physicalOrMagic"] })).toHaveLength(4)
    expect(reader.querySelectableTemplates({ searchText: "战斗斗篷", weaponTypes: ["secondary"] })).toHaveLength(4)
    expect(hopeFearSecondaryWeapons.every(row => row.burden === "offHand")).toBe(true)
  })

  it("keeps the new enum values valid through pack import, persisted storage and reload", async () => {
    const adapter = createInMemoryEquipmentPackStorageAdapter()
    const services = createDefaultEquipmentServices({ storage: "adapter", adapter })
    await services.applicationService.initialize()
    const pack = {
      format: "daggerheart.equipment-pack.v1",
      name: "Expansion equipment validation", version: "1.0.0", author: "test", description: "",
      equipment: {
        weapons: weapons.map(row => ({ ...row, id: `test.${row.id}` })),
        armor: hopeFearArmor.map(row => ({ ...row, id: `test.${row.id}` })),
      },
    }
    const imported = await services.applicationService.importFromSource({
      origin: { kind: "object" },
      async read() { return { kind: "parsedObject", value: pack } },
    }, { mode: "commit" })
    expect(imported.diagnostics.filter(row => row.severity === "error")).toEqual([])
    expect(imported.success).toBe(true)
    const reloaded = createDefaultEquipmentServices({ storage: "adapter", adapter })
    expect((await reloaded.applicationService.initialize()).success).toBe(true)
    for (const row of templates) {
      const restored = reloaded.runtimeCacheService.getRuntimeReader().getSelectableTemplateById(`test.${row.id}`)
      // Pack normalization omits empty optional strings.
      expect({ ...restored, featureName: restored?.featureName ?? "", description: restored?.description ?? "" })
        .toMatchObject({ ...row, id: `test.${row.id}` })
    }
  })

  it("prints spellcast weapons and both Shadowblade damage choices in the correct fields", () => {
    const spellcast = weapons.find(row => row.trait === "spellcast")!
    const dual = weapons.filter(row => row.damageType === "physicalOrMagic")
    expect(dual.map(row => row.damage)).toEqual(["d8", "d8+3", "d8+6", "d8+9"])
    for (const weapon of [spellcast, ...dual]) {
      const sheet = structuredClone(defaultSheetData)
      sheet.equipment.weaponSlots.primary = createWeaponSlotFromBuiltinTemplate(weapon, id => `test:${id}`)
      const printed = referenceValues(sheet)
      expect(printed["main.damage"]).toBe(`${weapon.damage} ${weapon === spellcast ? "魔法" : "物理或魔法"}`)
      expect(printed["main.use"]).toContain(weapon === spellcast ? "施法属性" : "风度")
      expect(printed["main.feature"]).not.toContain("**")
    }
  })

  it("encodes permanent numerical effects without applying conditional or variable effects as constants", () => {
    const effect = (name: string) => Object.fromEntries(templates.find(row => row.name === name)!
      .modifierContributions.map(row => [row.definition.target, row.editable.value]))
    expect(effect("环片甲")).toEqual({ evasion: -1 })
    expect(effect("鳞甲")).toEqual({ "finesse.value": -1 })
    expect(effect("天空守望者鳞甲")).toEqual({ evasion: 2 })
    expect(effect("附魔橡木棍")).toEqual({ armorMax: 1 })
    expect(effect("断龙爪")).toEqual({ "agility.value": -1 })
    expect(effect("战斗斗篷")).toEqual({ minorThreshold: 2, majorThreshold: 2 })
    expect(effect("传奇战斗斗篷")).toEqual({ minorThreshold: 5, majorThreshold: 5 })
    expect(effect("传奇符文盾")).toEqual({ armorMax: 4 })
    for (const name of ["法师长袍", "格兰明斯特华服", "手斧", "共振挽具", "符文锻造外骨骼"]) {
      expect(effect(name)).toEqual({})
      expect(templates.find(row => row.name === name)!.description).toBeTruthy()
    }
  })
})
