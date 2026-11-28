# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: prototype.spec.ts >> light: case stages have landmarks, contrast, 320px layout and screenshots
- Location: tests\prototype.spec.ts:289:5

# Error details

```
Test timeout of 30000ms exceeded.
```

# Page snapshot

```yaml
- generic [ref=e3]:
  - link "Skip to current task" [ref=e4] [cursor=pointer]:
    - /url: "#journey-main"
  - region "Prototype boundary" [ref=e5]:
    - strong [ref=e6]: Interactive prototype
    - generic [ref=e7]: Fictional data · no API writes · work resets on reload
    - link "Open existing application" [ref=e8] [cursor=pointer]:
      - /url: /
  - banner [ref=e9]:
    - link "DIS-OS Home" [ref=e10] [cursor=pointer]:
      - /url: "#/home"
      - generic [ref=e12]: DIS-OS
    - button "Open navigation" [ref=e13] [cursor=pointer]
    - generic [ref=e14]:
      - text: Prototype role
      - combobox "Prototype role" [ref=e15]:
        - option "Analyst preview" [selected]
        - option "Viewer preview"
  - generic [ref=e16]:
    - complementary "Case and decision stages" [ref=e17]:
      - link "← All decisions" [ref=e18] [cursor=pointer]:
        - /url: "#/decisions"
      - paragraph [ref=e19]: Capacity · case v1
      - strong [ref=e20]: Meridian workshops
      - navigation "Decision stages" [ref=e21]:
        - link "01 Overview" [ref=e22] [cursor=pointer]:
          - /url: "#/decisions/meridian/overview"
          - generic [ref=e23]: "01"
          - text: Overview
        - link "02 Evidence" [ref=e24] [cursor=pointer]:
          - /url: "#/decisions/meridian/evidence"
          - generic [ref=e25]: "02"
          - text: Evidence
        - link "03 Analysis & council" [ref=e26] [cursor=pointer]:
          - /url: "#/decisions/meridian/analysis"
          - generic [ref=e27]: "03"
          - text: Analysis & council
        - link "04 Compare" [ref=e28] [cursor=pointer]:
          - /url: "#/decisions/meridian/compare"
          - generic [ref=e29]: "04"
          - text: Compare
        - link "05 Your choice" [ref=e30] [cursor=pointer]:
          - /url: "#/decisions/meridian/choice"
          - generic [ref=e31]: "05"
          - text: Your choice
        - link "06 Roadmap & outcomes" [ref=e32] [cursor=pointer]:
          - /url: "#/decisions/meridian/roadmap"
          - generic [ref=e33]: "06"
          - text: Roadmap & outcomes
      - paragraph [ref=e34]: Your choice stays yours. A recommendation is a proposal.
    - main [active] [ref=e35]:
      - generic [ref=e37]:
        - paragraph [ref=e38]: Meridian workshops / Roadmap & outcomes
        - heading "Should Meridian expand its workshop, or test demand with a smaller pilot first?" [level=1] [ref=e39]
      - button "Open decision context" [ref=e40] [cursor=pointer]
      - status [ref=e41]: Fictional workspace loaded. No API writes.
      - paragraph [ref=e42]: "Synthetic, unassessed fixtures cannot support factual claims. Unknown: Room availability and supplier costs. No action or approval is executed here."
      - generic [ref=e43]:
        - heading "Check the risks before approval." [level=2] [ref=e44]
        - generic [ref=e45]:
          - paragraph [ref=e46]: No explicit choice has been recorded in this prototype.
          - link "Record your choice first" [ref=e47] [cursor=pointer]:
            - /url: "#/decisions/meridian/choice"
            - text: Record your choice first
            - generic [aria-hidden] [ref=e48]: →
        - heading "Outcomes" [level=3] [ref=e49]
        - paragraph [ref=e50]: No observations or forecasts recorded. No outcome is invented for either option.
  - contentinfo [ref=e51]: Direction A · founder-selected · simulated, illustrative workspace · no production identity or storage
```