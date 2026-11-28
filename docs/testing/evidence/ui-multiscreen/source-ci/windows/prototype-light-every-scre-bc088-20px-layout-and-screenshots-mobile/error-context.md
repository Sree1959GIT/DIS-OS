# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: prototype.spec.ts >> light: every screen and case stage has landmarks, contrast, 320px layout and screenshots
- Location: tests\prototype.spec.ts:283:3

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
      - text: DIS-OS
      - generic [ref=e11]: Home
    - button "Open navigation" [ref=e12] [cursor=pointer]
    - generic [ref=e13]:
      - text: Prototype role
      - combobox "Prototype role" [ref=e14]:
        - option "Analyst preview" [selected]
        - option "Viewer preview"
  - generic [ref=e15]:
    - complementary "Case and decision stages" [ref=e16]:
      - link "← All decisions" [ref=e17] [cursor=pointer]:
        - /url: "#/decisions"
      - paragraph [ref=e18]: Capacity · case v1
      - strong [ref=e19]: Meridian workshops
      - navigation "Decision stages" [ref=e20]:
        - link "01 Overview" [ref=e21] [cursor=pointer]:
          - /url: "#/decisions/meridian/overview"
          - generic [ref=e22]: "01"
          - text: Overview
        - link "02 Evidence" [ref=e23] [cursor=pointer]:
          - /url: "#/decisions/meridian/evidence"
          - generic [ref=e24]: "02"
          - text: Evidence
        - link "03 Analysis & council" [ref=e25] [cursor=pointer]:
          - /url: "#/decisions/meridian/analysis"
          - generic [ref=e26]: "03"
          - text: Analysis & council
        - link "04 Compare" [ref=e27] [cursor=pointer]:
          - /url: "#/decisions/meridian/compare"
          - generic [ref=e28]: "04"
          - text: Compare
        - link "05 Your choice" [ref=e29] [cursor=pointer]:
          - /url: "#/decisions/meridian/choice"
          - generic [ref=e30]: "05"
          - text: Your choice
        - link "06 Roadmap & outcomes" [ref=e31] [cursor=pointer]:
          - /url: "#/decisions/meridian/roadmap"
          - generic [ref=e32]: "06"
          - text: Roadmap & outcomes
      - paragraph [ref=e33]: Your choice stays yours. A recommendation is a proposal.
    - main [active] [ref=e34]:
      - generic [ref=e36]:
        - paragraph [ref=e37]: Meridian workshops / Roadmap & outcomes
        - heading "Should Meridian expand its workshop, or test demand with a smaller pilot first?" [level=1] [ref=e38]
      - button "Open decision context" [ref=e39] [cursor=pointer]
      - status [ref=e40]: Fictional workspace loaded. No API writes.
      - paragraph [ref=e41]: "Synthetic, unassessed fixtures cannot support factual claims. Unknown: Room availability and supplier costs. No action or approval is executed here."
      - generic [ref=e42]:
        - heading "Check the risks before approval." [level=2] [ref=e43]
        - generic [ref=e44]:
          - paragraph [ref=e45]: No explicit choice has been recorded in this prototype.
          - link "Record your choice first" [ref=e46] [cursor=pointer]:
            - /url: "#/decisions/meridian/choice"
            - text: Record your choice first
            - generic [aria-hidden] [ref=e47]: →
        - heading "Outcomes" [level=3] [ref=e48]
        - paragraph [ref=e49]: No observations or forecasts recorded. No outcome is invented for either option.
  - contentinfo [ref=e50]: Direction A · founder-selected · simulated, illustrative workspace · no production identity or storage
```