# Wireframes

*These are text-based layout representations for the frontend implementation.*

## 1. Dashboard Layout
```text
+---------------------------------------------------------+
| [Logo] Retinex         Dashboard | Queue                | [User Profile] |
+---------------------------------------------------------+
|                                                         |
|  Welcome back, Priya Nair.                               |
|                                                         |
|  [ Upload Scan ]                                        |
|  Patient: [ dropdown ]   Eyes: [ OD ] [ OS ]  ( Upload ) |
|                                                         |
|  [ Metrics Row ]                                        |
|  +----------------+  +----------------+  +-----------+  |
|  | Pending Reviews|  | Scans Today    |  | High Risk |  |
|  |       12       |  |      45        |  |     3     |  |
|  +----------------+  +----------------+  +-----------+  |
|                                                         |
|  [ Recent Activity Feed ]                               |
|  - Kamla Devi's scan uploaded 5 mins ago.                |
|  - Om Prakash's report finalized 10 mins ago.            |
|                                                         |
|  [ Primary Action Button ]                              |
|  ( View Review Queue -> )                               |
+---------------------------------------------------------+
```

## 2. Diagnostic Viewer Layout
```text
+---------------------------------------------------------+
| < Back to Queue | Patient: Om Prakash | MRN: #98765      |
+---------------------------------------------------------+
|                                      |                  |
|  [ Original Image Viewer ]           | [ AI Results ]   |
|                                      |                  |
|          +---------------+           | Severity: MILD   |
|          |               |           | Confidence: 87%  |
|          |   [ Retina    |           |                  |
|          |     Image ]   |           | [Toggle Heatmap] |
|          |               |           |                  |
|          +---------------+           | [AI Info Modal]  |
|                                      |                  |
|  Controls: (Zoom +) (Zoom -) (Reset) |                  |
|                                      |                  |
+--------------------------------------+------------------+
| [ Clinical Notes & Finalization ]                       |
|                                                         |
| Final Diagnosis: [ Dropdown: Mild NPDR v ]              |
| Notes: [ Text area...                                 ] |
|                                                         |
| ( Sign & Finalize )  ( Generate Report )                |
+---------------------------------------------------------+
```
