import resources from "@/data/cards/builtin-hope-fear.json"
import { zhCnEnumAliases } from "@/equipment/import/aliases"
import type {
  EquipmentTier,
  NormalizedEquipmentArmorTemplate,
  NormalizedEquipmentModifierContributionTemplate,
  NormalizedEquipmentWeaponTemplate,
} from "@/equipment/import/types"

type Resource = (typeof resources.variant)[number]
type Contribution = NormalizedEquipmentModifierContributionTemplate

function field(row: Resource, key: keyof Resource): string {
  const value = row[key]
  if (typeof value !== "string") {
    throw new Error(`Hope and Fear equipment ${row.id}: missing ${key}`)
  }
  return value.trim()
}

function numberField(row: Resource, key: keyof Resource): number {
  const value = field(row, key)
  if (!/^\d+$/.test(value)) {
    throw new Error(`Hope and Fear equipment ${row.id}: invalid ${key}`)
  }
  return Number(value)
}

function tier(row: Resource): EquipmentTier {
  const value = field(row, "位阶")
  if (!/^[1-4]$/.test(value)) {
    throw new Error(`Hope and Fear equipment ${row.id}: invalid tier`)
  }
  return `T${value}` as EquipmentTier
}

function enumValue<T extends string>(row: Resource, key: keyof Resource, aliases: Record<string, T>): T {
  const value = aliases[field(row, key)]
  if (!value) throw new Error(`Hope and Fear equipment ${row.id}: unknown ${key}`)
  return value
}

function description(row: Resource): string {
  // Equipment slots and print fields are plain text, unlike the source cards.
  return field(row, "特性描述").replace(/\*\*/g, "")
}

function modifiers(label: string, values: Partial<Record<Contribution["definition"]["target"], number>>): Contribution[] {
  return Object.entries(values).map(([target, value]) => ({
    id: target,
    definition: { target: target as Contribution["definition"]["target"], kind: "modifier" },
    editable: { label, value },
  }))
}

function weaponModifiers(row: Resource): Contribution[] {
  const label = field(row, "特性名称")
  // Explicit rules from this supplied pack. Only permanent, fixed bonuses
  // become equipment contributions; triggered effects stay in the rule text.
  switch (field(row, "特性原文")) {
    case "Protective":
      return modifiers(label, { armorMax: row.类型 === "副武器" ? numberField(row, "位阶") : 1 })
    case "Padded":
      return modifiers(label, {
        minorThreshold: numberField(row, "位阶") + 1,
        majorThreshold: numberField(row, "位阶") + 1,
      })
    case "Cumbersome":
      return modifiers(label, { "finesse.value": -1 })
    case "Destructive":
    case "Incendiary":
      return modifiers(label, { "agility.value": -1 })
    case "Duty":
      return modifiers(label, { armorMax: 1 })
    default:
      return []
  }
}

function armorModifiers(row: Resource): Contribution[] {
  const label = field(row, "特性名")
  switch (field(row, "特性原名")) {
    case "Bulky": return modifiers(label, { evasion: -1 })
    case "Cumbersome": return modifiers(label, { "finesse.value": -1 })
    case "Wall-Crawling": return modifiers(label, { evasion: 1 })
    case "Vigilant": return modifiers(label, { evasion: 2 })
    default: return []
  }
}

function weapon(row: Resource): NormalizedEquipmentWeaponTemplate {
  const weaponType = row.类型 === "主武器" ? "primary" : "secondary"
  const rawDamage = field(row, "伤害")
  // Shadowblades have "d8[+N] 物理/" in the source damage field and "魔法"
  // in damage type. Preserve both choices, keeping the dice field separate.
  const dualDamage = field(row, "特性原文") === "Otherworldly"
  const damage = dualDamage ? rawDamage.replace(/\s+物理\/$/, "") : rawDamage
  if (!/^d\d+(?:\+\d+)?$/.test(damage)) {
    throw new Error(`Hope and Fear equipment ${row.id}: invalid damage`)
  }
  return {
    id: `builtin.weapon.${weaponType}.hope-fear.${row.id}`,
    name: row.名称,
    tier: tier(row),
    weaponType,
    trait: enumValue(row, "属性", zhCnEnumAliases.trait),
    damageType: dualDamage ? "physicalOrMagic" : enumValue(row, "伤害类型", zhCnEnumAliases.damageType),
    range: enumValue(row, "距离", zhCnEnumAliases.range),
    burden: weaponType === "secondary" ? "offHand" : enumValue(row, "负荷", zhCnEnumAliases.burden),
    damage,
    featureName: field(row, "特性名称"),
    description: description(row),
    modifierContributions: weaponModifiers(row),
  }
}

export const hopeFearPrimaryWeapons = resources.variant.filter(row => row.类型 === "主武器").map(weapon)
export const hopeFearSecondaryWeapons = resources.variant.filter(row => row.类型 === "副武器").map(weapon)
export const hopeFearArmor = resources.variant
  .filter(row => row.类型 === "护甲")
  .map(row => ({
    id: `builtin.armor.hope-fear.${row.id}`,
    name: row.名称,
    tier: tier(row),
    baseThresholds: { minor: numberField(row, "重度阈值"), major: numberField(row, "严重阈值") },
    baseArmorMax: numberField(row, "护甲值"),
    featureName: field(row, "特性名"),
    description: description(row),
    modifierContributions: armorModifiers(row),
  })) satisfies NormalizedEquipmentArmorTemplate[]
