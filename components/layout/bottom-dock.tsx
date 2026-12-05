"use client"

import { Button } from "@/components/ui/button"
import { SheetHistoryControls } from "@/components/sheet-history-controls"
import { useSheetHistoryStore } from "@/lib/sheet-store"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import {
  BookOpen,
  Code,
  Dice5,
  Download,
  FileJson,
  FileText,
  FileType,
  FolderOpen,
  Github,
  HeartHandshake,
  Info,
  Image as ImageIcon,
  Layers,
  Megaphone,
  MoreHorizontal,
  Package,
  Plus,
  Sparkles,
  Upload,
} from "lucide-react"
import { navigateToPage, cn } from "@/lib/utils"
import { DualPageToggle } from "@/components/ui/dual-page-toggle"
import { MAX_CHARACTERS } from "@/lib/multi-character-storage"
import { SheetAppearanceSettings } from '@/components/sheet-appearance-settings'
import type { LocalExportStatus } from '@/hooks/use-local-export-resources'
import type { PDFPrintMode } from '@/character/print-reference/print-document'

export const DAGGERHEART_SUPPORT_URL = "https://zhongchou.modian.com/item/159038.html"

// 模式类型
type BottomDockMode = 'main' | 'preview'

// 基础 props
interface BottomDockBaseProps {
  isMobile: boolean
}

// 主页面模式 props
interface MainModeProps extends BottomDockBaseProps {
  mode: 'main'
  exportStatus: LocalExportStatus
  onRetryExportResources: () => void
  isCardDrawerOpen: boolean
  characterCount: number

  // 卡牌相关
  onToggleCardDrawer: () => void
  onToggleGuide: () => void
  onToggleNotebook: () => void

  // 导出相关
  onPrintAll: () => void
  onOpenSealDiceExport: () => void
  onQuickExportJSON: () => void
  onQuickExportPDF: (mode?: PDFPrintMode) => void
  onQuickExportHTML: () => void
  onExportImages: () => void
  onRestoreImage: () => void

  // 存档相关
  onOpenCharacterManagement: () => void
  onQuickCreateArchive: () => void
  onQuickImportFromHTML: () => void

  // 站点信息
  hasUnreadAnnouncements: boolean
  onOpenAnnouncements: () => void
}

// 预览模式 props
interface PreviewModeProps extends BottomDockBaseProps {
  mode: 'preview'

  onExportPDF: (mode?: PDFPrintMode) => void
  onExportHTML: () => void
  onExportImages: () => void
  onExportJSON: () => void
  onOpenSealDiceExport: () => void
  onClose: () => void
}

type BottomDockProps = MainModeProps | PreviewModeProps

// 主页面模式内容
function MainModeContent(props: MainModeProps) {
  const { isMobile } = props
  const history = useSheetHistoryStore()

  return (
    <>
      {/* Group A: 卡牌相关 */}
      <div className="dock-actions-group flex items-center gap-2">
        {/* 卡牌抽屉按钮 */}
        <Tooltip open={isMobile ? false : undefined}>
          <TooltipTrigger asChild>
            <Button
              onClick={props.onToggleCardDrawer}
              className={cn(
                "bg-gray-800 hover:bg-gray-700 text-white rounded-full p-0 flex items-center justify-center relative",
                isMobile ? "w-12 h-12" : "w-10 h-10",
                props.isCardDrawerOpen && "ring-2 ring-blue-400 ring-offset-2 ring-offset-gray-900"
              )}
              aria-label="打开卡牌抽屉"
              aria-expanded={props.isCardDrawerOpen}
            >
              <Layers className={cn(isMobile ? "h-5 w-5" : "h-4 w-4")} />
              {isMobile && <span>卡牌</span>}
              {props.isCardDrawerOpen && (
                <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-500"></span>
                </span>
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">
            <p>卡牌抽屉</p>
            <p className="text-xs text-muted-foreground mt-1">
              {props.isCardDrawerOpen ? "点击关闭" : "浏览和选择卡牌"}
            </p>
          </TooltipContent>
        </Tooltip>

        {/* 建卡指引按钮 */}
        <Tooltip open={isMobile ? false : undefined}>
          <TooltipTrigger asChild>
            <Button
              onClick={props.onToggleGuide}
              className={cn(
                "dock-mobile-secondary bg-gray-800 hover:bg-gray-700 text-white gap-1.5 text-sm",
                isMobile ? "px-4 py-2.5" : "px-3 py-1.5"
              )}
            >
              <Sparkles className="h-3.5 w-3.5" />
              建卡指引
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">
            <p>新手建卡指引</p>
            <p className="text-xs text-muted-foreground mt-1">
              跟随步骤快速创建你的第一个角色
            </p>
          </TooltipContent>
        </Tooltip>

        {/* 笔记按钮 */}
        <Tooltip open={isMobile ? false : undefined}>
          <TooltipTrigger asChild>
            <Button
              onClick={props.onToggleNotebook}
              className={cn(
                "bg-gray-800 hover:bg-gray-700 text-white gap-1.5 text-sm",
                isMobile ? "px-4 py-2.5" : "px-3 py-1.5"
              )}
            >
              <BookOpen className="h-3.5 w-3.5" />
              笔记
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">
            <p>笔记本</p>
            <p className="text-xs text-muted-foreground mt-1">
              记录游戏中的笔记、计数器和骰子
            </p>
          </TooltipContent>
        </Tooltip>
      </div>

      <Separator orientation="vertical" className="h-5 bg-slate-500/30" />

      {/* Group B: 文件操作 */}
      <div className="dock-actions-group flex items-center gap-1.5">
        {/* 导出下拉菜单 */}
        <DropdownMenu>
          <Tooltip open={isMobile ? false : undefined}>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>
                <Button className={cn(
                  "sheet-main-action",
                  "bg-gray-800 hover:bg-gray-700 text-white gap-1.5 text-sm",
                  isMobile ? "px-4 py-2.5" : "px-3 py-1.5"
                )}>
                  <Download className="h-3.5 w-3.5" />
                  导出
                </Button>
              </DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent side="top">
              <p>导出角色卡</p>
              <p className="text-xs text-muted-foreground mt-1">
                导出为PDF、HTML、JSON等格式
              </p>
            </TooltipContent>
          </Tooltip>
          <DropdownMenuContent align="end" side="top" className={cn("w-56", isMobile && "text-base")}>
            {props.exportStatus === 'incomplete' ? (
              <DropdownMenuItem onSelect={props.onRetryExportResources}>补齐本机导出资源</DropdownMenuItem>
            ) : (
              <div role="status" className="px-2 py-1.5 text-xs text-muted-foreground">
                {props.exportStatus === 'ready' ? '本机导出已就绪，可断网导出' : '正在准备本机导出资源…'}
              </div>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={props.onExportImages} className={cn(isMobile && "py-3 px-4")}>
              <ImageIcon className="mr-2 h-5 w-5" />
              <span>导出JPG图片{isMobile && <span className="ml-2 text-xs text-muted-foreground">手机推荐</span>}</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={props.onPrintAll} className={cn(isMobile && "py-3 px-4")}>
              <FileText className={cn("mr-2", isMobile ? "h-5 w-5" : "h-4 w-4")} />
              打开导出预览界面
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={props.onOpenSealDiceExport} className={cn(isMobile && "py-3 px-4")}>
              <Dice5 className={cn("mr-2", isMobile ? "h-5 w-5" : "h-4 w-4")} />
              导出到骰子
            </DropdownMenuItem>
            <DropdownMenuItem onClick={props.onQuickExportJSON} className={cn(isMobile && "py-3 px-4")}>
              <FileJson className={cn("mr-2", isMobile ? "h-5 w-5" : "h-4 w-4")} />
              导出JSON
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => props.onQuickExportPDF('color')} className={cn(isMobile && "py-3 px-4")}>
              <FileType className={cn("mr-2", isMobile ? "h-5 w-5" : "h-4 w-4")} />
              导出彩色PDF
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => props.onQuickExportPDF('mono')} className={cn(isMobile && "py-3 px-4")}>
              <FileType className={cn("mr-2", isMobile ? "h-5 w-5" : "h-4 w-4")} />
              导出黑白PDF
            </DropdownMenuItem>
            <DropdownMenuItem onClick={props.onQuickExportHTML} className={cn(isMobile && "py-3 px-4")}>
              <Code className={cn("mr-2", isMobile ? "h-5 w-5" : "h-4 w-4")} />
              导出HTML
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* 存档管理下拉菜单 */}
        <DropdownMenu>
          <Tooltip open={isMobile ? false : undefined}>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>
                <Button className={cn(
                  "bg-gray-800 hover:bg-gray-700 text-white gap-1.5 text-sm",
                  isMobile ? "px-4 py-2.5" : "px-3 py-1.5"
                )}>
                  <FolderOpen className="h-3.5 w-3.5" />
                  存档
                </Button>
              </DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent side="top">
              <p>存档管理</p>
              <p className="text-xs text-muted-foreground mt-1">
                管理多个角色存档
              </p>
            </TooltipContent>
          </Tooltip>
          <DropdownMenuContent align="end" side="top" className={cn("w-56", isMobile && "text-base")}>
            <DropdownMenuItem onClick={props.onOpenCharacterManagement} className={cn(isMobile && "py-3 px-4")}>
              <FolderOpen className={cn("mr-2", isMobile ? "h-5 w-5" : "h-4 w-4")} />
              打开存档管理器
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={props.onRestoreImage} className={cn(isMobile && "py-3 px-4")}>
              <ImageIcon className="mr-2 h-5 w-5" />从JPG图片恢复角色
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={props.onQuickCreateArchive}
              disabled={props.characterCount >= MAX_CHARACTERS}
              className={cn(isMobile && "py-3 px-4")}
            >
              <Plus className={cn("mr-2", isMobile ? "h-5 w-5" : "h-4 w-4")} />
              新建存档
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={props.onQuickImportFromHTML}
              disabled={props.characterCount >= MAX_CHARACTERS}
              className={cn(isMobile && "py-3 px-4")}
            >
              <Upload className={cn("mr-2", isMobile ? "h-5 w-5" : "h-4 w-4")} />
              从HTML导入
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Separator orientation="vertical" className="h-5 bg-slate-500/30" />

      {/* Group C: 辅助功能 */}
      <div className="dock-actions-group flex items-center gap-1.5">
        {/* 扩展管理按钮 */}
        <Tooltip open={isMobile ? false : undefined}>
          <TooltipTrigger asChild>
            <Button
              onClick={() => navigateToPage('/card-manager')}
              className={cn(
                "dock-mobile-secondary bg-gray-800 hover:bg-gray-700 text-white gap-1.5 text-sm",
                isMobile ? "px-4 py-2.5" : "px-3 py-1.5"
              )}
            >
              <Package className="h-3.5 w-3.5" />
              扩展
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">
            <p>扩展管理</p>
            <p className="text-xs text-muted-foreground mt-1">
              管理和导入卡牌包、装备包
            </p>
          </TooltipContent>
        </Tooltip>

        <SheetHistoryControls />
        {/* 更多菜单 */}
        <DropdownMenu>
          <Tooltip open={isMobile ? false : undefined}>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>
                <Button
                  className={cn(
                    "bg-gray-800 hover:bg-gray-700 text-white gap-1.5 text-sm relative",
                    isMobile ? "px-4 py-2.5" : "px-3 py-1.5"
                  )}
                  aria-label="更多"
                >
                  <MoreHorizontal className="h-3.5 w-3.5" />
                  更多
                  {props.hasUnreadAnnouncements && (
                    <span
                      aria-label="有新的更新公告"
                      className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-red-500"
                    />
                  )}
                </Button>
              </DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent side="top">
              <p>更多</p>
              <p className="text-xs text-muted-foreground mt-1">
                查看公告、关于本站和项目链接
              </p>
            </TooltipContent>
          </Tooltip>
          <DropdownMenuContent align="end" side="top" className={cn("w-56", isMobile && "text-base")}>
            {isMobile && <>
              <DropdownMenuItem disabled={!history.past.length} onClick={history.undo} className="py-3 px-4">撤回</DropdownMenuItem>
              <DropdownMenuItem disabled={!history.future.length} onClick={history.redo} className="py-3 px-4">重做</DropdownMenuItem>
              <DropdownMenuItem onClick={props.onToggleGuide} className="py-3 px-4"><Sparkles className="mr-2 h-5 w-5" />建卡指引</DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigateToPage('/card-manager')} className="py-3 px-4"><Package className="mr-2 h-5 w-5" />扩展管理</DropdownMenuItem>
              <DropdownMenuSeparator />
            </>}
            <DropdownMenuItem onClick={props.onOpenAnnouncements} className={cn(isMobile && "py-3 px-4")}>
              <Megaphone className={cn("mr-2", isMobile ? "h-5 w-5" : "h-4 w-4")} />
              <span>更新公告</span>
              {props.hasUnreadAnnouncements && (
                <span className="ml-auto text-xs font-semibold italic text-red-600">NEW!</span>
              )}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <SheetAppearanceSettings />
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigateToPage("/about")} className={cn(isMobile && "py-3 px-4")}>
              <Info className={cn("mr-2", isMobile ? "h-5 w-5" : "h-4 w-4")} />
              关于本站
            </DropdownMenuItem>
            <DropdownMenuItem asChild className={cn(isMobile && "py-3 px-4")}>
              <a
                href="https://github.com/RidRisR/DaggerHeart-CharacterSheet"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Github className={cn("mr-2", isMobile ? "h-5 w-5" : "h-4 w-4")} />
                GitHub 项目 / 下载
              </a>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild className={cn(isMobile && "py-3 px-4")}>
              <a
                href={DAGGERHEART_SUPPORT_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="支持正版：前往摩点众筹页面（新窗口打开）"
              >
                <HeartHandshake className={cn("mr-2", isMobile ? "h-5 w-5" : "h-4 w-4")} />
                <span>匕首心众筹</span>
                <span className="ml-auto text-xs font-semibold italic text-red-600">HOT!</span>
              </a>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* 双页切换按钮 - 仅桌面端显示 */}
        {!isMobile && <DualPageToggle />}
      </div>
    </>
  )
}

// 预览模式内容
function PreviewModeContent(props: PreviewModeProps) {
  const { isMobile } = props

  return (
    <div className="dock-preview-actions flex items-center gap-4">
      <Button onClick={props.onExportImages} aria-label="导出JPG图片" className="min-h-11 bg-gray-800 text-white hover:bg-gray-700">{isMobile ? 'JPG图片' : '导出JPG图片'}</Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button className="bg-gray-800 text-white">打印设置</Button></DropdownMenuTrigger>
        <DropdownMenuContent side="top" className="w-56 print:hidden" onEscapeKeyDown={event => event.stopPropagation()}><SheetAppearanceSettings printOnly /></DropdownMenuContent>
      </DropdownMenu>
      <Button
        onClick={() => props.onExportPDF('color')}
        aria-label="导出彩色PDF"
        className={cn(
          "bg-gray-800 text-white hover:bg-gray-700 focus:outline-none whitespace-nowrap",
          isMobile ? "px-6 py-3 text-base" : "px-4 py-2 text-sm"
        )}
      >
        {isMobile ? '彩色PDF' : '导出彩色PDF'}
      </Button>
      <Button
        onClick={() => props.onExportPDF('mono')}
        aria-label="导出黑白PDF"
        className={cn("bg-gray-800 text-white hover:bg-gray-700 whitespace-nowrap", isMobile ? "px-6 py-3 text-base" : "px-4 py-2 text-sm")}
      >
        {isMobile ? '黑白PDF' : '导出黑白PDF'}
      </Button>
      <Button
        onClick={props.onExportHTML}
        aria-label="导出为HTML"
        className={cn(
          "bg-gray-800 text-white hover:bg-gray-700 focus:outline-none whitespace-nowrap",
          isMobile ? "px-6 py-3 text-base" : "px-4 py-2 text-sm"
        )}
      >
        {isMobile ? 'HTML' : '导出为HTML'}
      </Button>
      <Button
        onClick={props.onExportJSON}
        aria-label="导出为JSON"
        className={cn(
          "bg-gray-800 text-white hover:bg-gray-700 focus:outline-none whitespace-nowrap",
          isMobile ? "px-6 py-3 text-base" : "px-4 py-2 text-sm"
        )}
      >
        {isMobile ? 'JSON' : '导出为JSON'}
      </Button>
      <Button
        onClick={props.onOpenSealDiceExport}
        aria-label="导出到骰子"
        className={cn(
          "bg-gray-800 text-white hover:bg-gray-700 focus:outline-none whitespace-nowrap",
          isMobile ? "px-6 py-3 text-base" : "px-4 py-2 text-sm"
        )}
      >
        {isMobile ? '骰子' : '导出到骰子'}
      </Button>
      <Button
        onClick={props.onClose}
        className={cn(
          "bg-red-600 text-white hover:bg-red-700 focus:outline-none whitespace-nowrap",
          isMobile ? "px-6 py-3 text-base" : "px-4 py-2 text-sm"
        )}
      >
        返回
      </Button>
    </div>
  )
}

export function BottomDock(props: BottomDockProps) {
  const { isMobile, mode } = props

  // 根据模式选择不同的 z-index 和样式
  const isPreviewMode = mode === 'preview'

  return (
    <div className={cn(
      `bottom-dock bottom-dock-${mode} fixed left-0 right-0 print:hidden`,
      isMobile ? "bottom-8" : "bottom-4",
      isPreviewMode ? "z-[60] print-control-buttons" : "z-30"
    )}>
      <div className="dock-wrapper flex justify-center px-4">
        <TooltipProvider>
          <div
            className={cn(
              "dock-shell flex items-center gap-2 px-2.5 py-1.5 rounded-full shadow-md border transition-all duration-200",
              // 预览模式使用更简单的样式
              isPreviewMode && "gap-4"
            )}
            style={{
              background: 'rgba(255, 255, 255, 0.08)',
              backdropFilter: 'blur(16px) saturate(180%)',
              borderColor: 'rgba(255, 255, 255, 0.15)',
              boxShadow: '0 4px 12px -2px rgba(0, 0, 0, 0.1)'
            }}
          >
            {mode === 'main' ? (
              <MainModeContent {...props} />
            ) : (
              <PreviewModeContent {...props} />
            )}
          </div>
        </TooltipProvider>
      </div>
    </div>
  )
}
