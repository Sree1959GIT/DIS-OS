# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: evidence-history.spec.ts >> preserves historical links on wording edits and audits an explicit current-version selection
- Location: tests\evidence-history.spec.ts:271:1

# Error details

```
Error: Test timeout of 30000ms exceeded
```

# Page snapshot

```yaml
- generic [ref=f1e3]:
  - link "Skip to workspace" [ref=f1e4] [cursor=pointer]:
    - /url: "#main"
  - complementary "Workspace navigation" [ref=f1e5]:
    - link "DIS-OS" [ref=f1e6] [cursor=pointer]:
      - /url: "#main"
      - generic [aria-hidden] [ref=f1e7]: D
      - text: DIS-OS
    - navigation "Main" [ref=f1e8]:
      - link "Overview" [ref=f1e9] [cursor=pointer]:
        - /url: /
      - link "Decision cases" [ref=f1e10] [cursor=pointer]:
        - /url: /?view=cases
      - link "Decision memory" [ref=f1e11] [cursor=pointer]:
        - /url: "#memory"
      - link "Our principles" [ref=f1e12] [cursor=pointer]:
        - /url: "#principles"
  - generic [ref=f1e13]:
    - banner [ref=f1e14]:
      - generic [ref=f1e15]:
        - text: Workspace /
        - strong [ref=f1e16]: Decision cases
      - generic [ref=f1e17]: ● Local demo
    - main [ref=f1e18]:
      - paragraph [ref=f1e19]: "In-memory storage: work and audit reset when the API restarts. Public demo identity only. Do not enter real or confidential data."
      - generic [ref=f1e20]:
        - generic [ref=f1e21]:
          - paragraph [ref=f1e22]: BUSINESS DECISIONS · SPRINT 4A
          - heading "Decision cases" [level=1] [ref=f1e23]
        - generic [ref=f1e24]:
          - text: Local demo session
          - combobox "Local demo session" [ref=f1e25]:
            - option "Analyst · prepare"
            - option "Steward · review" [selected]
            - option "Viewer · read"
            - option "Auditor · inspect"
      - paragraph [ref=f1e26]: Local demo identities, not production authentication. All entered data is demo-only; restart behavior follows the storage mode above. Do not enter confidential data.
      - generic [ref=f1e27]:
        - region "Case list" [ref=f1e28]:
          - heading "Your cases" [level=2] [ref=f1e29]
          - list [ref=f1e30]:
            - listitem [ref=f1e31]:
              - button "Acceptance fixes clears obsolete beta validation when changing engines and validates Monte Carlo desktop" [ref=f1e32] [cursor=pointer]
            - listitem [ref=f1e33]:
              - button "Acceptance fixes ignores a late 201 response after an engine switch without clearing a newer submission desktop" [ref=f1e34] [cursor=pointer]
            - listitem [ref=f1e35]:
              - button "Acceptance fixes ignores a late 422 response after an engine switch without clearing a newer submission desktop" [ref=f1e36] [cursor=pointer]
            - listitem [ref=f1e37]:
              - button "Acceptance fixes shows corrected attainable support and preserves an earlier result after an input revision desktop" [ref=f1e38] [cursor=pointer]
            - listitem [ref=f1e39]:
              - button "weighted desktop" [ref=f1e40] [cursor=pointer]
            - listitem [ref=f1e41]:
              - button "decision_tree desktop" [ref=f1e42] [cursor=pointer]
            - listitem [ref=f1e43]:
              - button "monte_carlo desktop" [ref=f1e44] [cursor=pointer]
            - listitem [ref=f1e45]:
              - button "bayesian desktop" [ref=f1e46] [cursor=pointer]
            - listitem [ref=f1e47]:
              - button "Retained calculation desktop" [ref=f1e48] [cursor=pointer]
            - listitem [ref=f1e49]:
              - button "Quantitative zoom desktop" [ref=f1e50] [cursor=pointer]
            - listitem [ref=f1e51]:
              - button "Audit first desktop" [ref=f1e52] [cursor=pointer]
            - listitem [ref=f1e53]:
              - button "Audit second desktop" [ref=f1e54] [cursor=pointer]
            - listitem [ref=f1e55]:
              - button "Workshop desktop 1796029924335" [ref=f1e56] [cursor=pointer]
            - listitem [ref=f1e57]:
              - button "Keyboard desktop" [ref=f1e58] [cursor=pointer]
            - listitem [ref=f1e59]:
              - button "Acceptance fixes desktop" [ref=f1e60] [cursor=pointer]
            - listitem [ref=f1e61]:
              - button "Acceptance fixes desktop" [ref=f1e62] [cursor=pointer]
            - listitem [ref=f1e63]:
              - button "Acceptance fixes desktop" [ref=f1e64] [cursor=pointer]
            - listitem [ref=f1e65]:
              - button "Acceptance fixes desktop" [ref=f1e66] [cursor=pointer]
            - listitem [ref=f1e67]:
              - button "Council fictional desktop" [ref=f1e68] [cursor=pointer]
            - listitem [ref=f1e69]:
              - button "Acceptance fixes desktop" [ref=f1e70] [cursor=pointer]
            - listitem [ref=f1e71]:
              - button "Council fictional desktop" [ref=f1e72] [cursor=pointer]
            - listitem [ref=f1e73]:
              - button "Zoom desktop" [ref=f1e74] [cursor=pointer]
            - listitem [ref=f1e75]:
              - button "Council fictional desktop" [ref=f1e76] [cursor=pointer]
            - listitem [ref=f1e77]:
              - button "Historical acceptance desktop" [ref=f1e78] [cursor=pointer]
            - listitem [ref=f1e79]:
              - button "Fictional 20-option case 1796030103364" [ref=f1e80] [cursor=pointer]
            - listitem [ref=f1e81]:
              - button "Fictional 21-option case 1796030108833" [ref=f1e82] [cursor=pointer]
            - listitem [ref=f1e83]:
              - button "Fictional 30-option case 1796030116271" [ref=f1e84] [cursor=pointer]
            - listitem [ref=f1e85]:
              - button "Fictional option validation" [ref=f1e86] [cursor=pointer]
            - listitem [ref=f1e87]:
              - button "Fictional draft scope 1796030127572" [ref=f1e88] [cursor=pointer]
            - listitem [ref=f1e89]:
              - button "Fictional draft scope 1796030132794" [ref=f1e90] [cursor=pointer]
            - listitem [ref=f1e91]:
              - button "Fictional draft scope 1796030144503" [ref=f1e92] [cursor=pointer]
            - listitem [ref=f1e93]:
              - button "Fictional draft scope 1796030146661" [ref=f1e94] [cursor=pointer]
            - listitem [ref=f1e95]:
              - button "Other fictional scope 1796030148643" [ref=f1e96] [cursor=pointer]
            - listitem [ref=f1e97]:
              - button "Stage 4A fictional desktop" [ref=f1e98] [cursor=pointer]
            - listitem [ref=f1e99]:
              - button "Stage 4A fictional desktop" [ref=f1e100] [cursor=pointer]
            - listitem [ref=f1e101]:
              - button "Stage 4A fictional desktop" [ref=f1e102] [cursor=pointer]
            - listitem [ref=f1e103]:
              - button "Fictional4B 1796030174705" [ref=f1e104] [cursor=pointer]
            - listitem [ref=f1e105]:
              - button "Fictional4B 1796030185439" [ref=f1e106] [cursor=pointer]
            - listitem [ref=f1e107]:
              - button "Fictional4B 1796030187898" [ref=f1e108] [cursor=pointer]
            - listitem [ref=f1e109]:
              - button "Fictional4B 1796030203230" [ref=f1e110] [cursor=pointer]
            - listitem [ref=f1e111]:
              - button "Fictional4B 1796030205212" [ref=f1e112] [cursor=pointer]
            - listitem [ref=f1e113]:
              - button "Fictional4B 1796030211514" [ref=f1e114] [cursor=pointer]
            - listitem [ref=f1e115]:
              - button "Fictional4B 1796030212676" [ref=f1e116] [cursor=pointer]
            - listitem [ref=f1e117]:
              - button "Fictional4C 1796030217811" [ref=f1e118] [cursor=pointer]
            - listitem [ref=f1e119]:
              - button "Fictional4C 1796030223277" [ref=f1e120] [cursor=pointer]
            - listitem [ref=f1e121]:
              - button "Fictional4C 1796030228960" [ref=f1e122] [cursor=pointer]
            - listitem [ref=f1e123]:
              - button "Fictional4C 1796030234518" [ref=f1e124] [cursor=pointer]
            - listitem [ref=f1e125]:
              - button "Fictional4C 1796030239456" [ref=f1e126] [cursor=pointer]
            - listitem [ref=f1e127]:
              - button "Fictional4C 1796030246369" [ref=f1e128] [cursor=pointer]
            - listitem [ref=f1e129]:
              - button "Acceptance fixes clears obsolete beta validation when changing engines and validates Monte Carlo mobile" [ref=f1e130] [cursor=pointer]
            - listitem [ref=f1e131]:
              - button "Acceptance fixes ignores a late 201 response after an engine switch without clearing a newer submission mobile" [ref=f1e132] [cursor=pointer]
            - listitem [ref=f1e133]:
              - button "Acceptance fixes ignores a late 422 response after an engine switch without clearing a newer submission mobile" [ref=f1e134] [cursor=pointer]
            - listitem [ref=f1e135]:
              - button "Acceptance fixes shows corrected attainable support and preserves an earlier result after an input revision mobile" [ref=f1e136] [cursor=pointer]
            - listitem [ref=f1e137]:
              - button "weighted mobile" [ref=f1e138] [cursor=pointer]
            - listitem [ref=f1e139]:
              - button "decision_tree mobile" [ref=f1e140] [cursor=pointer]
            - listitem [ref=f1e141]:
              - button "monte_carlo mobile" [ref=f1e142] [cursor=pointer]
            - listitem [ref=f1e143]:
              - button "bayesian mobile" [ref=f1e144] [cursor=pointer]
            - listitem [ref=f1e145]:
              - button "Retained calculation mobile" [ref=f1e146] [cursor=pointer]
            - listitem [ref=f1e147]:
              - button "Quantitative zoom mobile" [ref=f1e148] [cursor=pointer]
            - listitem [ref=f1e149]:
              - button "Audit first mobile" [ref=f1e150] [cursor=pointer]
            - listitem [ref=f1e151]:
              - button "Audit second mobile" [ref=f1e152] [cursor=pointer]
            - listitem [ref=f1e153]:
              - button "Workshop mobile 1796030324486" [ref=f1e154] [cursor=pointer]
            - listitem [ref=f1e155]:
              - button "Keyboard mobile" [ref=f1e156] [cursor=pointer]
            - listitem [ref=f1e157]:
              - button "Acceptance fixes mobile" [ref=f1e158] [cursor=pointer]
            - listitem [ref=f1e159]:
              - button "Acceptance fixes mobile" [ref=f1e160] [cursor=pointer]
            - listitem [ref=f1e161]:
              - button "Acceptance fixes mobile" [ref=f1e162] [cursor=pointer]
            - listitem [ref=f1e163]:
              - button "Acceptance fixes mobile" [ref=f1e164] [cursor=pointer]
            - listitem [ref=f1e165]:
              - button "Council fictional mobile" [ref=f1e166] [cursor=pointer]
            - listitem [ref=f1e167]:
              - button "Acceptance fixes mobile" [ref=f1e168] [cursor=pointer]
            - listitem [ref=f1e169]:
              - button "Council fictional mobile" [ref=f1e170] [cursor=pointer]
            - listitem [ref=f1e171]:
              - button "Zoom mobile" [ref=f1e172] [cursor=pointer]
            - listitem [ref=f1e173]:
              - button "Council fictional mobile" [ref=f1e174] [cursor=pointer]
            - listitem [ref=f1e175]:
              - button "Historical acceptance mobile" [ref=f1e176] [cursor=pointer]
          - group [ref=f1e177]:
            - generic "Create a decision case" [ref=f1e178] [cursor=pointer]
            - option "All permitted demo roles" [selected]
            - option "Analyst, steward and auditor only"
        - region "Current case" [ref=f1e179]:
          - paragraph [ref=f1e180]: CURRENT CASE · VERSION 1
          - heading "Historical acceptance mobile" [level=2] [ref=f1e181]
          - paragraph [ref=f1e182]: Which fictional studio option should we compare?
          - button "Reload case" [ref=f1e183] [cursor=pointer]
          - generic [ref=f1e184]:
            - generic [ref=f1e185]:
              - heading "Options" [level=3] [ref=f1e186]
              - list [ref=f1e187]:
                - listitem [ref=f1e188]: Keep the studio
                - listitem [ref=f1e189]: Use a second studio
            - generic [ref=f1e190]:
              - heading "Constraints" [level=3] [ref=f1e191]
              - list [ref=f1e192]:
                - listitem [ref=f1e193]: Fictional data only
          - group [ref=f1e194]:
            - generic "Edit question, options and constraints" [ref=f1e195] [cursor=pointer]
          - region "Quantitative analysis" [ref=f1e196]:
            - heading "Quantitative analysis" [level=2] [ref=f1e197]
            - paragraph [ref=f1e198]: Compare stated preferences, evaluate payoffs, simulate explicit assumptions or update a documented probability model.
            - group [ref=f1e199]:
              - generic "Calculations and quantitative inputs" [ref=f1e200] [cursor=pointer]
          - region "Specialist council" [ref=f1e201]:
            - heading "Specialist council" [level=2] [ref=f1e202]
            - paragraph [ref=f1e203]: Deterministic simulated specialists · no live model. Fictional data only. Runs and audit follow the storage mode shown above.
            - paragraph [ref=f1e204]: Approve exact inputs and roles before work starts. Risk forms initial dissent before peers; shared inputs and simulator do not establish independence or authority. Standard and Deep demonstrate bounded orchestration and may repeat simulated conclusions; extra rounds do not add independent judgment.
            - button "Retry / refresh council history" [ref=f1e205] [cursor=pointer]
            - generic [ref=f1e206]:
              - heading "Propose a specialist team" [level=3] [ref=f1e207]
              - group "Review depth and routing assumptions" [ref=f1e208]:
                - paragraph [ref=f1e210]: "Correct unknowns before approval. These are user assessments, not inferred facts. Provider time and cost estimates: unknown. Usage allowances below are simulated limits."
                - generic [ref=f1e211]:
                  - text: Review depth
                  - combobox "Review depth" [ref=f1e212]:
                    - option "Quick assessment"
                    - option "Standard review" [selected]
                    - option "Deep review"
                - generic [ref=f1e213]:
                  - text: Actual review rounds
                  - spinbutton "Actual review rounds" [ref=f1e214]: "2"
                - generic [ref=f1e215]:
                  - text: Business subject
                  - textbox "Business subject" [ref=f1e216]: Unknown business subject
                - generic [ref=f1e217]:
                  - text: Decision impact
                  - combobox "Decision impact" [ref=f1e218]:
                    - option "unknown" [selected]
                    - option "low"
                    - option "medium"
                    - option "high"
                - generic [ref=f1e219]:
                  - text: Impact rationale
                  - textbox "Impact rationale" [ref=f1e220]: Impact has not been assessed
                - generic [ref=f1e221]:
                  - text: Reversibility
                  - combobox "Reversibility" [ref=f1e222]:
                    - option "unknown" [selected]
                    - option "reversible"
                    - option "partly reversible"
                    - option "hard to reverse"
                - generic [ref=f1e223]:
                  - text: Uncertainty level
                  - combobox "Uncertainty level" [ref=f1e224]:
                    - option "unknown" [selected]
                    - option "low"
                    - option "medium"
                    - option "high"
                - generic [ref=f1e225]:
                  - text: Review emphasis
                  - combobox "Review emphasis" [ref=f1e226]:
                    - option "balanced" [selected]
                    - option "evidence"
                    - option "quantitative"
                    - option "risk"
                - generic [ref=f1e227]:
                  - text: Review preferences
                  - textbox "Review preferences" [ref=f1e228]: No preference supplied
                - generic [ref=f1e229]:
                  - text: Time and cost constraints
                  - textbox "Time and cost constraints" [ref=f1e230]: Provider duration and cost are unknown
                - generic [ref=f1e231]:
                  - text: Domain SME applicability
                  - combobox "Domain SME applicability" [ref=f1e232]:
                    - option "Unknown — no automatic role inclusion" [selected]
                    - option "Not needed"
                    - option "Requested for this business decision"
                - generic [ref=f1e233]:
                  - text: Adversarial review applicability
                  - combobox "Adversarial review applicability" [ref=f1e234]:
                    - option "Unknown — no automatic role inclusion" [selected]
                    - option "Not needed"
                    - option "Requested for this business decision"
                - generic [ref=f1e235]:
                  - text: Geopolitical review applicability
                  - combobox "Geopolitical review applicability" [ref=f1e236]:
                    - option "Unknown — no automatic role inclusion" [selected]
                    - option "Not needed"
                    - option "Requested for this business decision"
                - paragraph [ref=f1e237]: Optional specialists are simulated software, not qualified professionals. Geopolitical review uses neutral supplied-source business conditions only; interpretations are not source facts or legal applicability. No research, persuasion or external action.
                - generic [ref=f1e238]:
                  - text: Per-attempt timeout allowance (ms)
                  - spinbutton "Per-attempt timeout allowance (ms)" [ref=f1e239]: "1000"
                - generic [ref=f1e240]:
                  - text: Preparation allowance per attempt
                  - spinbutton "Preparation allowance per attempt" [ref=f1e241]: "768"
                - generic [ref=f1e242]:
                  - text: Risk allowance per attempt
                  - spinbutton "Risk allowance per attempt" [ref=f1e243]: "1536"
                - generic [ref=f1e244]:
                  - text: Verifier and Advisor allowance per attempt
                  - spinbutton "Verifier and Advisor allowance per attempt" [ref=f1e245]: "2560"
                - generic [ref=f1e246]:
                  - text: Whole-run deadline (ms)
                  - spinbutton "Whole-run deadline (ms)" [ref=f1e247]: "10000"
                - generic [ref=f1e248]:
                  - text: Whole-run simulated unit cap
                  - spinbutton "Whole-run simulated unit cap" [ref=f1e249]: "32768"
                - generic [ref=f1e250]:
                  - text: Whole-run simulated micro USD cap
                  - spinbutton "Whole-run simulated micro USD cap" [ref=f1e251]: "40000"
                - paragraph [ref=f1e252]: New adaptive proposals reserve zero automatic retries by default. Limits are not multiplied by depth. Infeasible schedules are rejected; changing roles, rounds or limits must be explicit.
              - paragraph [ref=f1e253]: These explicit routing settings override the active demo configuration's default depth. The returned team records its producing configuration and actual schedule for separate approval.
              - generic [ref=f1e254]:
                - text: Evidence excerpts (optional for an assumption)
                - listbox "Evidence excerpts (optional for an assumption) Links retain the version you select. Use Ctrl or Command for multiple excerpts." [ref=f1e255]:
                  - option "Retained studio passage · v4" [ref=f1e256]
                - generic [ref=f1e257]: Links retain the version you select. Use Ctrl or Command for multiple excerpts.
              - generic [ref=f1e258]:
                - text: Saved calculations (optional)
                - listbox "Saved calculations (optional)" [ref=f1e259]
              - generic [ref=f1e260]:
                - text: Proposal / amendment reason
                - textbox "Proposal / amendment reason" [ref=f1e261]
              - button "Propose team" [ref=f1e262] [cursor=pointer]
            - heading "Saved teams" [level=3] [ref=f1e263]
            - paragraph [ref=f1e264]: No approved or proposed teams yet. Choose context and propose a team.
            - list
            - heading "Run history" [level=3] [ref=f1e265]
            - paragraph [ref=f1e266]: No runs yet. Nothing executes without explicit approval.
            - list
          - region "Decision commitments" [ref=f1e267]:
            - heading "Decision commitments · Stage 4A" [level=2] [ref=f1e268]
            - group [ref=f1e269]:
              - generic "Compare options and freeze commitments" [ref=f1e270] [cursor=pointer]
          - region "Confirmed roadmaps and outcome review" [ref=f1e271]:
            - heading "Roadmaps and outcome review · Stage 4B" [level=2] [ref=f1e272]
            - group [ref=f1e273]:
              - generic "Plan the chosen option and review outcomes" [ref=f1e274] [cursor=pointer]
          - region "Evaluation and demo release" [ref=f1e275]:
            - heading "Evaluation and demo release · Stage 4C" [level=2] [ref=f1e276]
            - group [ref=f1e277]:
              - generic "Evaluate snapshots and inspect demo releases" [ref=f1e278] [cursor=pointer]
          - region "Sources and evidence" [ref=f1e279]:
            - heading "Sources & evidence" [level=2] [ref=f1e280]
            - paragraph [ref=f1e281]: Manual entries only. References are recorded as text; no URLs are fetched. Review actions never run automatically.
            - group [ref=f1e282]:
              - generic "Add a manual source" [ref=f1e283] [cursor=pointer]
              - option "Manually supplied reference" [selected]
              - option "Synthetic example"
              - option "All permitted case roles" [selected]
              - option "Analyst, steward and auditor only"
            - group [ref=f1e284]:
              - generic "Capture an evidence excerpt" [ref=f1e285] [cursor=pointer]
              - option "Synthetic retained source · v5" [selected]
            - article [ref=f1e286]:
              - generic [ref=f1e287]:
                - heading "Synthetic retained source" [level=3] [ref=f1e288]
                - generic [ref=f1e289]: source · retired · v5
              - paragraph [ref=f1e290]:
                - strong [ref=f1e291]: Not eligible for factual support
                - text: · current
              - paragraph [ref=f1e292]: "Expiry: not yet due."
              - paragraph [ref=f1e293]: Record is retired; corrections require a new source or excerpt
              - group [ref=f1e294]:
                - generic "Source and review details" [ref=f1e295] [cursor=pointer]
            - article [ref=f1e296]:
              - generic [ref=f1e297]:
                - heading "Retained studio passage" [level=3] [ref=f1e298]
                - generic [ref=f1e299]: excerpt · validated · v4
              - blockquote [ref=f1e300]:
                - text: Revised fictional excerpt visible only in later versions.
                - generic [ref=f1e301]: "Location: Fictional section 1"
              - paragraph [ref=f1e302]:
                - strong [ref=f1e303]: Not eligible for factual support
                - text: · current
              - paragraph [ref=f1e304]: "Expiry: not yet due."
              - paragraph [ref=f1e305]: "To mark canonical: The referenced source version changed; register a new excerpt. Retirement is available; enter a review reason to retire this record"
              - group [ref=f1e306]:
                - generic "Source and review details" [ref=f1e307] [cursor=pointer]
              - form "Review Retained studio passage" [ref=f1e308]:
                - group "Review Retained studio passage" [ref=f1e309]:
                  - generic [ref=f1e311]:
                    - text: Lifecycle action
                    - combobox "Lifecycle action" [ref=f1e312]:
                      - option "Mark retired" [selected]
                  - generic [ref=f1e313]:
                    - text: Review reason
                    - textbox "Review reason" [ref=f1e314]
                  - button "Apply lifecycle action" [ref=f1e315] [cursor=pointer]
          - region "Claims and assumptions" [ref=f1e316]:
            - heading "Claims & assumptions" [level=2] [ref=f1e317]
            - paragraph [ref=f1e318]: This demo cannot establish real factual claims. Save uncertain statements as explicit assumptions, even after a demo review.
            - group [ref=f1e319]:
              - generic "Add a claim or assumption" [ref=f1e320] [cursor=pointer]
              - option "Explicit assumption" [selected]
              - option "Factual claim — requires eligible evidence"
              - option "Retained studio passage · v4"
            - article [ref=f1e321]:
              - heading "Assumption — not an established fact" [level=3] [ref=f1e322]
              - paragraph [ref=f1e323]: Reworded explicitly fictional assumption.
              - paragraph [ref=f1e324]: Version 2 · 1 versioned evidence link(s)
              - list [ref=f1e325]:
                - listitem [ref=f1e326]:
                  - generic [ref=f1e327]: Retained studio passage · linked version 1
                  - button "Inspect Retained studio passage · linked v1" [expanded] [active] [ref=f1e328] [cursor=pointer]
                  - region "Retained studio passage linked v1 inspection" [ref=f1e329]:
                    - heading "Historical excerpt · linked v1" [level=4] [ref=f1e330]
                    - paragraph [ref=f1e331]: "Current excerpt version: 4. Viewing this saved version does not change the saved link or grant factual support."
                    - blockquote [ref=f1e332]: Original fictional excerpt captured at v1.
                    - generic [ref=f1e333]:
                      - generic [ref=f1e334]:
                        - term [ref=f1e335]: Excerpt locator
                        - definition [ref=f1e336]: Fictional section 1
                      - generic [ref=f1e337]:
                        - term [ref=f1e338]: Saved lifecycle / authority
                        - definition [ref=f1e339]: draft / unverified
                      - generic [ref=f1e340]:
                        - term [ref=f1e341]: Captured source ID / version
                        - definition [ref=f1e342]: 9eaa1b54-2ce8-435b-84ce-9094f3fd4cf0 · v4
                      - generic [ref=f1e343]:
                        - term [ref=f1e344]: Captured source title
                        - definition [ref=f1e345]: Synthetic retained source
                      - generic [ref=f1e346]:
                        - term [ref=f1e347]: Captured source reference
                        - definition [ref=f1e348]: synthetic:acceptance/retained-source
                      - generic [ref=f1e349]:
                        - term [ref=f1e350]: Source snapshot
                        - definition [ref=f1e351]: Historical; current source version 5
                      - generic [ref=f1e352]:
                        - term [ref=f1e353]: Source owner
                        - definition [ref=f1e354]: Demo analyst
                      - generic [ref=f1e355]:
                        - term [ref=f1e356]: Provenance / consent
                        - definition [ref=f1e357]: synthetic / synthetic_demo
                    - paragraph [ref=f1e358]: Read-only snapshots are kept only until the API restarts. References are text; no source URL is fetched.
                    - button "Close evidence inspection" [ref=f1e359] [cursor=pointer]
              - group [ref=f1e360]:
                - generic "Revise claim or assumption" [ref=f1e361] [cursor=pointer]
                - option "Explicit assumption" [selected]
                - option "Factual claim — requires eligible evidence"
                - option "Retained studio passage · v1 · historical saved link" [selected]
                - option "Retained studio passage · v4 · current version"
          - region "Case audit history" [ref=f1e362]:
            - heading "Case audit history" [level=2] [ref=f1e363]
            - button "Load case audit" [ref=f1e364] [cursor=pointer]
```

# Test source

```ts
  1   | import {
  2   |   test,
  3   |   expect,
  4   |   chromium,
  5   |   type Page,
  6   |   type Locator,
  7   |   type APIRequestContext,
  8   | } from '@playwright/test';
  9   | import { mkdir, writeFile } from 'node:fs/promises';
  10  | import AxeBuilder from '@axe-core/playwright';
  11  |
  12  | async function tabTo(page: Page, target: Locator) {
  13  |   await page.bringToFront();
  14  |   // Start within the selected case, after the independently growing case list.
  15  |   await page.getByRole('button', { name: 'Reload case', exact: true }).focus();
  16  |   await test.info().attach('keyboard-page-state', {
  17  |     body: JSON.stringify(
  18  |       await page.evaluate(() => ({
  19  |         focused: document.hasFocus(),
  20  |         activeTag: document.activeElement?.tagName,
  21  |         caseButtons: document
  22  |           .querySelector('section[aria-label="Case list"]')
  23  |           ?.querySelectorAll('button').length,
  24  |       })),
  25  |     ),
  26  |     contentType: 'application/json',
  27  |   });
  28  |   for (let i = 0; i < 120; i++) {
  29  |     // Keep input on this page while parallel workers open native-zoom windows.
  30  |     // Traversal still uses real Tab keys and the original 120-key bound.
  31  |     await page.bringToFront();
  32  |     await expect
  33  |       .poll(() => page.evaluate(() => document.hasFocus()))
> 34  |       .toBe(true);
      |        ^ Error: Test timeout of 30000ms exceeded
  35  |     if (await target.evaluate((el) => el === document.activeElement)) return;
  36  |     await page.keyboard.press('Tab');
  37  |   }
  38  |   await expect(target).toBeFocused();
  39  | }
  40  |
  41  | type ZoomAPI = {
  42  |   tabs: {
  43  |     query: (query: object) => Promise<{ id: number; url?: string }[]>;
  44  |     setZoom: (id: number, factor: number) => Promise<void>;
  45  |     getZoom: (id: number) => Promise<number>;
  46  |   };
  47  | };
  48  |
  49  | async function inspectAtNativeZoom(url: string) {
  50  |   const extension = test.info().outputPath('zoom-extension');
  51  |   await mkdir(extension, { recursive: true });
  52  |   await writeFile(
  53  |     `${extension}/manifest.json`,
  54  |     JSON.stringify({
  55  |       manifest_version: 3,
  56  |       name: 'Local acceptance zoom',
  57  |       version: '1.0',
  58  |       permissions: ['tabs'],
  59  |       background: { service_worker: 'worker.js' },
  60  |     }),
  61  |   );
  62  |   await writeFile(
  63  |     `${extension}/worker.js`,
  64  |     'chrome.runtime.onInstalled.addListener(() => {});',
  65  |   );
  66  |   const context = await chromium.launchPersistentContext(
  67  |     test.info().outputPath('zoom-profile'),
  68  |     {
  69  |       headless: true,
  70  |       executablePath: chromium.executablePath(),
  71  |       // Explicitly override inherited iPhone options: native browser zoom uses
  72  |       // a desktop window; the caller separately checks the mobile/narrow page.
  73  |       isMobile: false,
  74  |       hasTouch: false,
  75  |       deviceScaleFactor: 1,
  76  |       viewport: { width: 1280, height: 900 },
  77  |       args: [
  78  |         `--disable-extensions-except=${extension}`,
  79  |         `--load-extension=${extension}`,
  80  |       ],
  81  |     },
  82  |   );
  83  |   try {
  84  |     const worker =
  85  |       context.serviceWorkers()[0] ??
  86  |       (await context.waitForEvent('serviceworker'));
  87  |     const page = context.pages()[0];
  88  |     await page.goto(url);
  89  |     await page.getByLabel('Local demo session').selectOption('viewer');
  90  |     const zoom = await worker.evaluate(async () => {
  91  |       const chrome = (globalThis as unknown as { chrome: ZoomAPI }).chrome;
  92  |       const tab = (await chrome.tabs.query({})).find((t) =>
  93  |         t.url?.startsWith('http://127.0.0.1:'),
  94  |       );
  95  |       if (!tab) throw new Error('Acceptance tab not found');
  96  |       await chrome.tabs.setZoom(tab.id, 2);
  97  |       return chrome.tabs.getZoom(tab.id);
  98  |     });
  99  |     expect(zoom).toBe(2);
  100 |     await expect.poll(() => page.evaluate(() => innerWidth)).toBe(640);
  101 |     const inspect = page.getByRole('button', {
  102 |       name: 'Inspect Retained studio passage · linked v1',
  103 |       exact: true,
  104 |     });
  105 |     await tabTo(page, inspect);
  106 |     await page.keyboard.press('Enter');
  107 |     const history = page.getByRole('region', {
  108 |       name: 'Retained studio passage linked v1 inspection',
  109 |       exact: true,
  110 |     });
  111 |     await expect(history).toBeFocused();
  112 |     await expect(history).toContainText(
  113 |       'Original fictional excerpt captured at v1.',
  114 |     );
  115 |     await expect(history).toContainText('Historical; current source version 5');
  116 |     const metrics = await page.evaluate(() => ({
  117 |       innerWidth,
  118 |       innerHeight,
  119 |       dpr: devicePixelRatio,
  120 |       scrollWidth: document.documentElement.scrollWidth,
  121 |     }));
  122 |     expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth);
  123 |     expect(metrics.dpr).toBe(2);
  124 |     expect(
  125 |       await history.evaluate((el) => getComputedStyle(el).outlineWidth),
  126 |     ).toBe('3px');
  127 |     const cdp = await context.newCDPSession(page);
  128 |     const screenshot = await cdp.send('Page.captureScreenshot', {
  129 |       format: 'png',
  130 |       captureBeyondViewport: false,
  131 |       fromSurface: true,
  132 |     });
  133 |     await writeFile(
  134 |       `test-results/history-native-200-${test.info().project.name}.png`,
```
