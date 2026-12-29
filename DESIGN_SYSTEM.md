# Codeform design system

Codeform is a focused workspace for creating codes, labels, and business documents. A restrained neutral palette and a single indigo accent keep the generated artwork and the user's current task in focus.

## Foundations

| Element | Implementation |
| --- | --- |
| Canvas and navigation | Light #F7F8FA canvas, #F9FAFB navigation, white workspace surfaces |
| Type | DM Sans Variable for interface text, Manrope Variable for headings, 26–32 px page headings, 18 px section headings, 14 px inputs, 13 px labels |
| Brand | #4941CE accent with a pale selected state, dark-mode lilac text and a saturated action fill |
| Semantics | Green decode success, amber warning, red error, text and icons reinforce each status |
| Spacing | 4 px base, 8–12 px control spacing, 16–24 px section spacing, 36 px desktop workspace margin |
| Geometry | 7–10 px control/surface radii, fine neutral borders, subtle elevation for floating surfaces and printed artwork |
| Interaction | 160 ms state transitions, visible focus rings, native dialogs and disclosures, reduced-motion handling |

## Workspace and page patterns

- The horizontal header keeps QR codes, barcodes, projects and the tools directory visible beside command search, appearance, settings and help. On mobile, the menu opens directly below the header.
- The generator shows code content on the left and a live preview with download on the right. Styling and export details remain independently expandable. On narrow screens, content, preview and download appear before optional customization.
- The directory groups tools by workspace purpose, using familiar icons and simple rows. Projects and inventory use searchable lists and tables with contextual actions and meaningful empty states. Templates use the actual editable artwork as their focal point.
- Custom codes use a segmented tool selector. Batch inputs and output reports share a structured two-column layout. Printing and invoicing use the same form and document preview pattern, including sticky previews on wide screens.
- The design studio uses a compact toolbar, element and layer controls, a neutral canvas, and a property inspector. The canvas remains artwork-colored regardless of theme.
- Settings and help use narrow, readable panels. Shared dialogs use consistent fields, heading alignment, action placement and native keyboard behavior.
- Responsive layouts stack where side-by-side controls cease to be usable. Mobile inputs use 16 px text, prominent controls support 44 px touch targets, and dense data tables scroll within their own viewport.

## Accessibility and visual integrity

Maintain descriptive labels, keyboard focus, text alternatives, status announcements, and the skip-to-content entry point. Use color to reinforce meaning alongside text and icons. Preserve scan-safe code artwork, contrast checks, and printed dimensions independently of the product theme.
