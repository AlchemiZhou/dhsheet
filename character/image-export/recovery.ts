import { validateJSONCharacterData } from '@/lib/character-data-validator'
import { readJpegSave } from './jpeg-save'

export const IMAGE_RECOVERY_HASH = '#restore-image'
export const IMAGE_RECOVERY_URL = `https://alchemizhou.github.io/dhsheet/${IMAGE_RECOVERY_HASH}`

export async function readCharacterImage(file: Blob) {
  // Images cross the same validation/migration boundary as JSON and HTML.
  return validateJSONCharacterData(await readJpegSave(file))
}
