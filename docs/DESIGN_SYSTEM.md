# Design system

BeChat uses a rose and lilac palette, a speech-bubble heart mark, calm surfaces, and warm fictional photography. Brand colors are `#A65E86` and `#C5B1E3`; the light canvas is `#FFF5F6`, soft pink is `#F5D7DF`, and text is `#211923`. Interactive text uses a deeper rose on light surfaces. The dark theme uses plum surfaces and lighter accents. Semantic color, spacing, radius, and control tokens live in [tokens.css](../src/styles/tokens.css).

DM Sans Variable supports English. Vazirmatn Variable supports Persian. Both fonts are bundled with their licenses. Use natural Persian copy, logical CSS, and isolated bidirectional text for nicknames and mixed content. UI strings and fictional message text are localized. User-entered text keeps its original characters and determines its own direction. Date presentation uses `Intl`. Date inputs follow the browser’s native picker. [DM Sans license](../public/licenses/dm-sans.txt) · [Vazirmatn license](../public/licenses/vazirmatn.txt)

Shared primitives include avatars, labeled icon buttons, page headings, forms, and native dialogs. Interactive icons have accessible names and focus indicators. Navigation uses a fixed bottom area on iPhone-sized viewports, a left or right CSS-logical sidebar on desktop, and a relationship and media panel on wider chat layouts. The composer remains outside thread scrolling. Safe areas and visual viewport measurements support standalone and keyboard layouts.

Light, dark, and system selections apply to all sections. Spacing can be comfortable or compact. Either the OS or app reduced-motion preference disables the heartbeat animation and reduces CSS transitions. Custom themes, wallpapers, and bubble colors remain future options.
