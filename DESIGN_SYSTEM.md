# Codeform design system

Codeform is a focused workspace for creating codes, labels, and business documents. A restrained neutral palette and a single indigo accent keep the generated artwork and the user's current task in focus.

## Foundations

| Element | Implementation |
| --- | --- |
| Canvas and navigation | Light #F6F7F9 canvas, #F9FAFC navigation, white workspace surfaces |
| Type | DM Sans Variable for interface text, Manrope Variable for headings, 24–36 px page headings, 17–18 px section headings, 14–16 px inputs, 13 px labels |
| Brand | #4941CE accent with a pale selected state, dark-mode lilac text and a saturated action fill |
| Semantics | Green decode success, amber warning, red error, text and icons reinforce each status |
| Spacing | 4 px base, 8–12 px control spacing, 16–24 px section spacing, 36 px desktop workspace margin |
| Geometry | 8–14 px control/surface radii, fine neutral borders, subtle elevation for floating surfaces and printed artwork |
| Interaction | 160 ms state transitions, visible focus rings, native dialogs and disclosures, reduced-motion handling |

## Workspace and page patterns

- The horizontal header keeps QR codes, barcodes, projects and the tools directory visible beside search and appearance. Settings and Help share a menu. On mobile, the main links move to a second row.
- The generator shows code content on the left and a live preview with download on the right. Frequently used content types, barcode symbologies and colors have direct controls; visual pattern swatches illustrate the selected module style. Barcode previews retain the native artwork proportions. The preview includes its download and expandable file settings, and secondary appearance controls remain independently expandable. On narrow screens, content, preview and download appear before styling.
- The directory gives each group of tools its own card. Projects and inventory use searchable lists and tables with contextual actions, real counts, loading feedback, and meaningful empty states. Inventory metrics sit above the product list, and records become labeled rows on mobile. Templates use the actual editable artwork as their focal point.
- Custom codes, batch generation, printing and invoicing place inputs and results in separate cards. Output cards stay in view on tall desktop layouts, and the cards stack on narrow screens.
- Design Studio keeps the canvas between the element and layer controls and the inspector on wide screens. The sections stack on phones. Snap to grid shows the editing grid on the canvas while artwork keeps its original colors in either theme.
- Settings has interactive light, dark and system appearance previews plus local storage guidance. Help uses readable expandable questions and quick links to relevant tools. Native dialogs use a sticky title with optional context, an independent body, and clearly grouped actions.
- Responsive layouts stack where side-by-side controls cease to be usable. Mobile inputs use 16 px text, prominent controls support 44 px touch targets, and dense data tables scroll within their own viewport.

## Accessibility and visual integrity

Maintain descriptive labels, keyboard focus, text alternatives, status announcements, and the skip-to-content entry point. Use color to reinforce meaning alongside text and icons. Preserve scan-safe code artwork, contrast checks, and printed dimensions independently of the product theme.


## Interaction states

Use the shared empty state with a relevant icon, concise title, and useful action when available. Loading, validation, warnings and success messages use semantic text and icons with consistent surfaces. Search results retain their tool descriptions, and native focus behavior is preserved. Desktop navigation remains visible during scrolling, with preview offsets aligned beneath it. Form controls use readable labels and at least 44 px height where practical. Invoice line items expose their computed amount while entries are edited; project rows, stock history and studio layers communicate their selected or current state.
