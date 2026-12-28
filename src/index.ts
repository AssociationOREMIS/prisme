import './styles/prisme.css'

// Direct re-exports, not a destructuring of `componentRegistry`: a bundler can drop the
// components an app does not import (`export const { ... } = componentRegistry` kept them all).
export { PrAccordion } from './components/molecules/Accordion'
export { PrAlert } from './components/atoms/Alert'
export { PrAlertDialog } from './components/molecules/AlertDialog'
export { PrAppShell } from './components/layouts/AppShell'
export { PrAvatar } from './components/atoms/Avatar'
export { PrBadge } from './components/atoms/Badge'
export { PrButton, prButtonActions } from './components/atoms/Button'
export { PrCalendar } from './components/molecules/Calendar'
export { PrCard } from './components/atoms/Card'
export { PrCarousel } from './components/molecules/Carousel'
export { PrCheckbox } from './components/atoms/Checkbox'
export { PrCollapsible } from './components/molecules/Collapsible'
export { PrCombobox } from './components/molecules/Combobox'
export { PrCommand } from './components/molecules/Command'
export { PrDataTable } from './components/molecules/DataTable'
export { PrDatePicker } from './components/molecules/DatePicker'
export { PrDialog } from './components/molecules/Dialog'
export { PrDivider } from './components/atoms/Divider'
export { PrDropdownMenu } from './components/molecules/DropdownMenu'
export { PrErrorSummary } from './components/atoms/ErrorSummary'
export { PrFileUpload } from './components/molecules/FileUpload'
export { PrHoverCard } from './components/molecules/HoverCard'
export { PrImageAnnotator, PR_IMAGE_ANNOTATOR_MIN_SIZE } from './components/molecules/ImageAnnotator'
export { PrSignaturePad } from './components/molecules/SignaturePad'
export { PrTimeline } from './components/molecules/Timeline'
export { PrImageViewer, PR_IMAGE_VIEWER_MAX_ZOOM, PR_IMAGE_VIEWER_MIN_ZOOM } from './components/molecules/ImageViewer'
export { PrMediaPlayer, formatMediaTime, PR_MEDIA_PLAYER_RATES, sortMediaMarkers, spokenMediaTime } from './components/molecules/MediaPlayer'
export { PrInput } from './components/atoms/Input'
export { PrLabel } from './components/atoms/Label'
export { PrListItem } from './components/molecules/ListItem'
export { PrNavbar, PrNavbarMenu, PrNavbarUserMenu } from './components/layouts/Navbar'
export { PrNavigationMenu } from './components/molecules/NavigationMenu'
export { PrNumberInput } from './components/atoms/NumberInput'
export { PrPagination } from './components/molecules/Pagination'
export { PrColorPicker } from './components/molecules/ColorPicker'
export { PrPopover } from './components/molecules/Popover'
export { PrProgress } from './components/atoms/Progress'
export { PrRadioGroup } from './components/molecules/RadioGroup'
export { PrCheckboxGroup } from './components/molecules/CheckboxGroup'
export { computeRubric, manualPoints, PrRubric } from './components/molecules/Rubric'
export { PrScrollArea } from './components/molecules/ScrollArea'
export { PrSelect } from './components/molecules/Select'
export { PrSheet } from './components/molecules/Sheet'
export { PrSidebar, PrSidebarItem, PrSidebarSection, PrSidebarSubItem } from './components/molecules/Sidebar'
export { PrSkeleton } from './components/atoms/Skeleton'
export { PrSortableList } from './components/molecules/SortableList'
export { PrSlider } from './components/atoms/Slider'
export { PrSpinner } from './components/atoms/Spinner'
export { PrStepper } from './components/molecules/Stepper'
export { PrSwitch } from './components/atoms/Switch'
export { PrTable } from './components/atoms/Table'
export { PrTabs } from './components/molecules/Tabs'
export { PrTagInput } from './components/atoms/TagInput'
export { PrTextarea } from './components/atoms/Textarea'
export { PrThemeToggle } from './components/molecules/ThemeToggle'
export { PrToast, PrToastProvider, usePrToast } from './components/molecules/Toast'
export type { PrToastOptions } from './components/molecules/Toast'
export { PrToggle } from './components/atoms/Toggle'
export { PrToggleGroup } from './components/molecules/ToggleGroup'
export { PrTooltip } from './components/molecules/Tooltip'
export { PrTypography } from './components/atoms/Typography'
export { PrPageHeader } from './components/layouts/PageHeader'
export { PrDescriptionItem, PrDescriptionList } from './components/molecules/DescriptionList'
export { PrEditableTable } from './components/molecules/EditableTable'

export { PrVisuallyHidden } from './components/atoms/VisuallyHidden'
export { PrSkipLink } from './components/atoms/SkipLink'
export { PrCrawlable } from './components/atoms/Crawlable'
export { PrStatusDot } from './components/atoms/StatusDot'
export { PrCountdown } from './components/atoms/Countdown'
export { PrSaveStatus } from './components/molecules/SaveStatus'
export { PrFab } from './components/molecules/Fab'
export { PrQuickExit } from './components/molecules/QuickExit'
export { PrEmergencyContacts } from './components/molecules/EmergencyContacts'
export { PrChatThread } from './components/molecules/ChatThread'
export { PrChatMessage } from './components/molecules/ChatMessage'
export { PrTypingIndicator } from './components/molecules/TypingIndicator'
export { PrChatComposer } from './components/molecules/ChatComposer'
export { PrStack } from './components/atoms/Stack'
export { PrGrid } from './components/atoms/Grid'
export { PrFeature } from './components/molecules/Feature'
export { PrLinkList } from './components/molecules/LinkList'
export { PrContainer } from './components/layouts/Container'
export { PrHero } from './components/layouts/Hero'
export { PrBand } from './components/layouts/Band'
export { PrPanel } from './components/layouts/Panel'
export { PrFooter } from './components/layouts/Footer'
// Brand icons for social links (Lucide has none), usable as the `icon` of PrButton or PrFooter's socials.
export {
  PrIconDiscord,
  PrIconFacebook,
  PrIconInstagram,
  PrIconLinkedin,
  PrIconTiktok,
  PrIconX,
  PrIconYoutube,
} from './icons/brand'
export type { PrBrandIconProps } from './icons/brand'
export { PrChatWindow } from './components/molecules/ChatWindow'
export { PrLink } from './components/atoms/Link'
export { PrImage } from './components/atoms/Image'
export { PrReveal } from './components/atoms/Reveal'
export { PrSection } from './components/layouts/Section'
export { PrSplit } from './components/layouts/Split'
export { PrWorkspace } from './components/layouts/Workspace'
export { PrEmbed } from './components/molecules/Embed'
export type {
  PrAccordionItem,
  PrAccordionProps,
  PrAlertDialogProps,
  PrAlertProps,
  PrAppShellProps,
  PrAvatarProps,
  PrBadgeProps,
  PrButtonAction,
  PrButtonActionPreset,
  PrButtonProps,
  PrCalendarProps,
  PrCardProps,
  PrCarouselItem,
  PrCarouselProps,
  PrCheckboxProps,
  PrCollapsibleProps,
  PrComboboxOption,
  PrComboboxProps,
  PrCommandItem,
  PrCommandProps,
  PrDataTableColumn,
  PrDataTableProps,
  PrDataTableRowAction,
  PrDataTableSort,
  PrDatePickerProps,
  PrDialogProps,
  PrDividerProps,
  PrDropdownMenuProps,
  PrErrorBag,
  PrErrorSummaryProps,
  PrFileUploadFileSlotProps,
  PrFileUploadProps,
  PrHoverCardProps,
  PrImageAnnotatorProps,
  PrImageAnnotatorRect,
  PrImageAnnotatorTag,
  PrImageAnnotatorZone,
  PrSignatureMode,
  PrSignaturePadProps,
  PrTimelineDetail,
  PrTimelineItem,
  PrTimelineProps,
  PrTimelineTone,
  PrImageViewerImage,
  PrImageViewerProps,
  PrMediaMarker,
  PrMediaPlayerProps,
  PrMediaPlayerSource,
  PrMediaPlayerTrack,
  PrMediaTranscriptSegment,
  PrInputProps,
  PrLabelProps,
  PrListItemProps,
  PrNavbarProps,
  PrNavbarZone,
  PrNavbarUserMenuProps,
  PrNavigationMenuItem,
  PrNavigationMenuProps,
  PrNumberInputProps,
  PrPaginationProps,
  PrColorPickerProps,
  PrPopoverProps,
  PrProgressProps,
  PrRadioGroupProps,
  PrCheckboxGroupProps,
  PrCheckboxOption,
  PrRadioOption,
  PrRubricCriterion,
  PrRubricCriterionResult,
  PrRubricLevel,
  PrRubricPoints,
  PrRubricScoring,
  PrRubricProps,
  PrRubricResult,
  PrRubricStatus,
  PrRubricThresholdUnit,
  PrRubricValue,
  PrRejectedFile,
  PrScrollAreaProps,
  PrSelectOption,
  PrSelectProps,
  PrSheetProps,
  PrSidebarItemProps,
  PrSidebarProps,
  PrSidebarSectionProps,
  PrSidebarSubItemProps,
  PrSortableListChange,
  PrSortableListProps,
  PrSkeletonProps,
  PrSliderProps,
  PrSpinnerProps,
  PrStep,
  PrStepperProps,
  PrSwitchProps,
  PrTab,
  PrTableProps,
  PrTabsProps,
  PrTagInputProps,
  PrTextareaProps,
  PrThemeToggleProps,
  PrToastProps,
  PrToastProviderProps,
  PrToggleGroupItem,
  PrToggleGroupProps,
  PrToggleProps,
  PrTooltipProps,
  PrTypographyProps,
  PrPageHeaderProps,
  PrDescriptionItemProps,
  PrDescriptionListItem,
  PrDescriptionListProps,
  PrEditableTableColumn,
  PrEditableTableOption,
  PrEditableTableProps,
  PrEditableTableRow,
  PrEditableTableValue,
  PrVisuallyHiddenProps,
  PrSkipLinkProps,
  PrStatusDotProps,
  PrCountdownProps,
  PrCountdownTone,
  PrSaveStatusProps,
  PrFabProps,
  PrQuickExitProps,
  PrEmergencyContact,
  PrEmergencyContactsProps,
  PrChatThreadProps,
  PrChatMessageProps,
  PrTypingIndicatorProps,
  PrChatComposerProps,
  PrStackProps,
  PrSpaceStep,
  PrGridProps,
  PrFeatureProps,
  PrLinkListProps,
  PrLinkListItem,
  PrLinkListTag,
  PrContainerProps,
  PrHeroProps,
  PrBandProps,
  PrPanelProps,
  PrFooterProps,
  PrFooterAccessibility,
  PrFooterColumn,
  PrFooterLink,
  PrFooterSocial,
  PrChatWindowProps,
  PrNavbarMenuProps,
  PrLinkProps,
  PrLinkTo,
  PrImageProps,
  PrRevealProps,
  PrSectionProps,
  PrSplitProps,
  PrWorkspaceProps,
  PrEmbedProps,
} from './components/registry'

export { fromLaravelPaginator } from './components/registry'
export type { PrFieldError } from './components/fieldError'
export type { PrFieldSize } from './components/fieldSize'
export type {
  LaravelFlatPaginatorResponse,
  LaravelPaginatorMeta,
  LaravelPaginatorResponse,
  LaravelWrappedPaginatorResponse,
  PrServerTableState,
} from './components/registry'

export { default, Prisme } from './plugin'
export type { PrismeOptions } from './plugin'

export { prMessagesFr } from './i18n/messages'
export { prMessagesEn } from './i18n/en'
export { usePrMessages } from './i18n/context'
export type { PrMessages } from './i18n/messages'
export type { PrMessagesOverride } from './i18n/provide'

export {
  applyPrThemePreference,
  getPrThemeInitScript,
  PR_THEME_STORAGE_KEY,
  setPrTheme,
  togglePrTheme,
  usePrTheme,
} from './composables/usePrTheme'
export type { PrResolvedTheme, PrTheme } from './composables/usePrTheme'

export {
  email,
  fromLaravelErrors,
  max,
  maxLength,
  min,
  minLength,
  pattern,
  required,
  usePrForm,
} from './composables/usePrForm'
export type {
  LaravelValidationErrors,
  PrFieldConfig,
  PrFormError,
  PrFormOptions,
  PrFormReturn,
  PrFormSchema,
  PrValidationRule,
} from './composables/usePrForm'

export { usePrAutosave } from './composables/usePrAutosave'
export type { PrAutosaveOptions, PrAutosaveReturn, PrAutosaveStatus } from './composables/usePrAutosave'

export { usePrUnsavedGuard } from './composables/usePrUnsavedGuard'
export type { PrUnsavedGuardOptions, PrUnsavedGuardReturn } from './composables/usePrUnsavedGuard'

export { mountPrismeIsolated } from './composables/mountPrismeIsolated'
export { getPrLoadFailedScript, getPrSkeletonStyles, prSkeletonBlock, prSkeletonFor } from './skeleton'
export type { PrLoadFailedScriptOptions } from './skeleton'
export type {
  PrIsolatedMountOptions,
  PrIsolatedMountResult,
  PrIsolatedTheme,
} from './composables/mountPrismeIsolated'

export {
  contrastRatio,
  parseColor,
  PR_MIN_LARGE_TEXT_CONTRAST,
  PR_MIN_TEXT_CONTRAST,
  readableOn,
  relativeLuminance,
  toHexColor,
} from './utils/color'
export type { PrRgb } from './utils/color'
export {
  PR_BLACK_WHITE,
  PR_BRAND_COLORS,
  PR_PALETTE_HUES,
  PR_PALETTE_SHADES,
  PR_RECENT_COLORS_MAX,
} from './utils/palette'
export type { PrBrandColorName, PrPaletteColor, PrPaletteHue, PrPaletteShade } from './utils/palette'
