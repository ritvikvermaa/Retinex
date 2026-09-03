# Design System Guidelines

## Core Principles
- **Clinical & Clean**: Interfaces must minimize distraction. High contrast and clean white space are prioritized.
- **Trustworthy**: Use a color palette that evokes calm, professionalism, and medical authority.
- **Accessible**: Comply with WCAG 2.1 AA standards. High readability for text.

## Color Palette
- **Primary Brand**: Deep Navy Blue (`#0F3D6E`) - Used for headers, primary buttons, and active states.
- **Secondary**: Medical Green (`#2C8C74`) - Used for success states and "Healthy/No DR" indicators.
- **Warning**: Amber (`#E68A00`) - Used for "Mild/Moderate DR" indications.
- **Danger/Alert**: Crimson (`#C92A2A`) - Used for "Severe/Proliferative DR" indications and system errors.
- **Backgrounds**: 
  - Main background: Off-White (`#F8F9FA`)
  - Cards/Containers: Pure White (`#FFFFFF`)

## Typography
- **Font Family**: Inter (Primary, Sans-serif) for high legibility on digital screens.
- **Headings**: H1 (32px, Bold), H2 (24px, Semi-bold), H3 (18px, Medium).
- **Body Text**: 14px and 16px (Regular) with 1.5 line-height.

## Components
- **Buttons**: Rounded corners (4px radius). Primary buttons have solid Navy background; secondary buttons are outlined.
- **Cards**: Minimal drop shadow (`0 2px 8px rgba(0,0,0,0.05)`) with a 1px soft gray border.
- **Data Tables**: Striped rows for readability, sticky headers for long patient lists.
- **Severity Badges**: Pill-shaped indicators for DR status, dynamically colored based on the AI result (Green/Amber/Red).
