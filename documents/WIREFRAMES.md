# Wireframes

*These are text-based layout representations for the frontend implementation.*

## 1. Dashboard Layout
```text
+---------------------------------------------------------+
| [Logo] Retinex         Dashboard | Patients | Queue     | [User Profile] |
+---------------------------------------------------------+
|                                                         |
|  Welcome back, Dr. Smith.                               |
|                                                         |
|  [ Metrics Row ]                                        |
|  +----------------+  +----------------+  +-----------+  |
|  | Pending Reviews|  | Scans Today    |  | High Risk |  |
|  |       12       |  |      45        |  |     3     |  |
|  +----------------+  +----------------+  +-----------+  |
|                                                         |
|  [ Recent Activity Feed ]                               |
|  - Patient Doe, J. scan uploaded 5 mins ago.            |
|  - Patient Roe, R. report finalized 10 mins ago.        |
|                                                         |
|  [ Primary Action Buttons ]                             |
|  ( + Upload New Scan )    ( View Review Queue -> )      |
+---------------------------------------------------------+
```

## 2. Diagnostic Viewer Layout
```text
+---------------------------------------------------------+
| < Back to Queue | Patient: John Doe | ID: #98765        |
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
