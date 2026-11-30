import { createContext, useContext } from 'react'

export const LocalPrintAssets = createContext<ReadonlyMap<string, string>>(new Map())

export function usePrintAsset(source: string, alternate?: string): string {
  const assets = useContext(LocalPrintAssets)
  return assets.get(source) ?? (alternate ? assets.get(alternate) : undefined) ?? source
}
