# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: prototype.spec.ts >> light: every screen and case stage has landmarks, contrast, 320px layout and screenshots
- Location: tests/prototype.spec.ts:283:3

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
    - navigation "Global navigation" [ref=e13]:
      - link "Home" [ref=e14] [cursor=pointer]:
        - /url: "#/home"
      - link "Decisions" [ref=e15] [cursor=pointer]:
        - /url: "#/decisions"
      - link "References" [ref=e16] [cursor=pointer]:
        - /url: "#/references"
      - link "Activity" [ref=e17] [cursor=pointer]:
        - /url: "#/activity"
      - link "Settings" [ref=e18] [cursor=pointer]:
        - /url: "#/settings"
    - generic [ref=e19]:
      - text: Prototype role
      - combobox "Prototype role" [ref=e20]:
        - option "Analyst preview" [selected]
        - option "Viewer preview"
  - generic [ref=e21]:
    - complementary "Case and decision stages" [ref=e22]:
      - link "← All decisions" [ref=e23] [cursor=pointer]:
        - /url: "#/decisions"
      - paragraph [ref=e24]: Capacity · case v1
      - strong [ref=e25]: Meridian workshops
      - navigation "Decision stages" [ref=e26]:
        - link "01 Overview" [ref=e27] [cursor=pointer]:
          - /url: "#/decisions/meridian/overview"
          - generic [ref=e28]: "01"
          - text: Overview
        - link "02 Evidence" [ref=e29] [cursor=pointer]:
          - /url: "#/decisions/meridian/evidence"
          - generic [ref=e30]: "02"
          - text: Evidence
        - link "03 Analysis & council" [ref=e31] [cursor=pointer]:
          - /url: "#/decisions/meridian/analysis"
          - generic [ref=e32]: "03"
          - text: Analysis & council
        - link "04 Compare" [ref=e33] [cursor=pointer]:
          - /url: "#/decisions/meridian/compare"
          - generic [ref=e34]: "04"
          - text: Compare
        - link "05 Your choice" [ref=e35] [cursor=pointer]:
          - /url: "#/decisions/meridian/choice"
          - generic [ref=e36]: "05"
          - text: Your choice
        - link "06 Roadmap & outcomes" [ref=e37] [cursor=pointer]:
          - /url: "#/decisions/meridian/roadmap"
          - generic [ref=e38]: "06"
          - text: Roadmap & outcomes
      - paragraph [ref=e39]: Your choice stays yours. A recommendation is a proposal.
    - main [active] [ref=e40]:
      - generic [ref=e41]:
        - generic [ref=e42]:
          - paragraph [ref=e43]: Meridian workshops / Your choice
          - heading "Should Meridian expand its workshop, or test demand with a smaller pilot first?" [level=1] [ref=e44]
        - button "Hide context" [expanded] [ref=e45] [cursor=pointer]
      - status [ref=e46]: Fictional workspace loaded. No API writes.
      - paragraph [ref=e47]: "Synthetic, unassessed fixtures cannot support factual claims. Unknown: Room availability and supplier costs. No action or approval is executed here."
      - generic [ref=e48]:
        - heading "You make the decision." [level=2] [ref=e49]
        - paragraph [ref=e50]:
          - text: The simulated recommendation remains
          - strong [ref=e51]: Run a small pilot
          - text: . You may choose differently.
        - generic [ref=e52]:
          - group "Choose an option explicitly" [ref=e53]:
            - generic [ref=e55] [cursor=pointer]:
              - radio "Run a small pilot" [ref=e56]
              - text: Run a small pilot
            - generic [ref=e57] [cursor=pointer]:
              - radio "Expand the workshop" [ref=e58]
              - text: Expand the workshop
          - generic [ref=e59]:
            - text: Why this choice?
            - textbox "Why this choice?" [ref=e60]
          - paragraph [ref=e61]: Drafts stay in this tab during navigation. Reload resets all work.
          - button "Record prototype choice" [ref=e62] [cursor=pointer]
        - link "Review roadmap risks" [ref=e63] [cursor=pointer]:
          - /url: "#/decisions/meridian/roadmap"
          - text: Review roadmap risks
          - generic [aria-hidden] [ref=e64]: →
    - complementary "Contextual decision details" [ref=e65]:
      - heading "Decision context" [level=2] [ref=e66]
      - paragraph [ref=e67]: Meridian workshops
      - generic [ref=e68]:
        - heading "Exact evidence link" [level=3] [ref=e69]
        - paragraph [ref=e70]: No excerpt linked yet.
      - generic [ref=e71]:
        - heading "Explicit assumption" [level=3] [ref=e72]
        - paragraph [ref=e73]: A small trial may reveal useful demand signals.
      - generic [ref=e74]:
        - heading "Current choice" [level=3] [ref=e75]
        - paragraph [ref=e76]: No explicit choice recorded.
      - paragraph [ref=e77]: Fictional, synthetic and unassessed. A readable record is not factual authority.
  - contentinfo [ref=e78]: Direction A · founder-selected · simulated, illustrative workspace · no production identity or storage
```